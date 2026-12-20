"use strict";
/* Vitax Medikal – tutanaklar: evrak fotoğraflarından PDF oluşturma ve saklama */

const DOC_TYPES = [
  "Teslim tutanağı",
  "İade tutanağı",
  "Konsinye sözleşmesi",
  "Emanet senedi",
  "Rapor / reçete",
  "Kimlik fotokopisi",
  "Fatura",
  "Diğer",
];
const getDoc = (id) => S.documents.find((d) => d.id === id);

// Harici kütüphaneleri yalnızca gerektiğinde yükle
const LIBS = {
  jspdf: "https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js",
  xlsx: "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js",
  jszip: "https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js",
};
const libPromises = {};
function loadLib(name) {
  if (!libPromises[name])
    libPromises[name] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = LIBS[name];
      s.onload = resolve;
      s.onerror = () => {
        delete libPromises[name];
        reject(new Error("Gerekli bileşen yüklenemedi. İnternet bağlantınızı kontrol edin."));
      };
      document.head.appendChild(s);
    });
  return libPromises[name];
}

const fileSize = (n) => (!n ? "" : n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
const safeName = (s) =>
  String(s || "tutanak")
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
const docFileName = (d) => `${d.doc_date || ""} ${safeName(d.title)}.pdf`.trim();

// ------------------------------------------------------------------ Fotoğraf → PDF
async function imageToJpeg(file, maxSide = 1800, quality = 0.72) {
  let bmp;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bmp = await new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = () => rej(new Error(`${file.name} okunamadı. Fotoğraf dosyası mı?`));
      img.src = URL.createObjectURL(file);
    });
  }
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bmp, 0, 0, w, h);
  return { dataUrl: canvas.toDataURL("image/jpeg", quality), w, h };
}

async function pagesToPdf(pages) {
  await loadLib("jspdf");
  const { jsPDF } = window.jspdf;
  let pdf;
  pages.forEach((pg, i) => {
    const orient = pg.w > pg.h ? "l" : "p";
    if (i === 0) pdf = new jsPDF({ orientation: orient, unit: "mm", format: "a4", compress: true });
    else pdf.addPage("a4", orient);
    const W = pdf.internal.pageSize.getWidth();
    const H = pdf.internal.pageSize.getHeight();
    const m = 6;
    const r = Math.min((W - 2 * m) / pg.w, (H - 2 * m) / pg.h);
    const w = pg.w * r;
    const h = pg.h * r;
    pdf.addImage(pg.dataUrl, "JPEG", (W - w) / 2, (H - h) / 2, w, h, undefined, "FAST");
  });
  return pdf.output("blob");
}

// ------------------------------------------------------------------ Form
function documentForm({ customerId = "", deviceId = "", type = "" } = {}) {
  const patients = S.customers.slice().sort(byName);
  const devices = S.devices.slice().sort((a, b) => trSort(deviceLabel(a), deviceLabel(b)));
  const pages = []; // { dataUrl, w, h }
  let pdfFile = null;

  const f = openModal(
    "Tutanak ekle",
    `<div class="form-grid">
      <div class="doc-capture">
        <div class="doc-buttons">
          <button type="button" class="btn btn-primary" data-cam>${icon("camera")} Fotoğraf çek</button>
          <button type="button" class="btn" data-pick>${icon("upload")} Galeriden / dosyadan ekle</button>
        </div>
        <input type="file" accept="image/*" capture="environment" hidden data-cam-input>
        <input type="file" accept="image/*,application/pdf" multiple hidden data-pick-input>
        <div class="thumbs" data-thumbs></div>
        <p class="hint" data-pages-hint style="margin:0">Evrakın her sayfası için bir fotoğraf çekin. Fotoğraflar sırasıyla tek bir PDF dosyasında birleşir.</p>
      </div>
      <div class="grid-2">
        <label class="field"><span>Evrak türü</span><select name="doc_type">${DOC_TYPES.map((t) => opt(t, t, type || DOC_TYPES[0])).join("")}</select></label>
        <label class="field"><span>Tarih</span><input name="doc_date" type="date" required value="${today()}"></label>
      </div>
      <label class="field"><span>Başlık</span><input name="title" placeholder="Boş bırakılırsa evrak türü ve hasta adı yazılır"></label>
      <div class="grid-2">
        <label class="field"><span>Hasta</span><select name="customer_id"><option value="">Seçilmedi</option>${patients.map((c) => opt(c.id, c.full_name, customerId)).join("")}</select></label>
        <label class="field"><span>Cihaz</span><select name="device_id"><option value="">Seçilmedi</option>${devices.map((d) => opt(d.id, deviceLabel(d), deviceId)).join("")}</select></label>
      </div>
      <label class="field"><span>Not</span><input name="notes" placeholder="İsteğe bağlı"></label>
    </div>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary" data-save>PDF olarak kaydet</button>`,
    async (fd, form, btn) => {
      if (!pages.length && !pdfFile) throw new Error("Önce evrakın fotoğrafını çekin veya bir dosya seçin.");
      const label = btn.innerHTML;
      btn.textContent = pdfFile ? "Yükleniyor…" : "PDF hazırlanıyor…";
      try {
        const blob = pdfFile || (await pagesToPdf(pages));
        if (blob.size > 50 * 1048576) throw new Error("Dosya 50 MB'tan büyük. Daha az sayfa ekleyin.");
        btn.textContent = "Yükleniyor…";
        const id = uid();
        const date = fd.get("doc_date");
        const path = `${date.slice(0, 4)}/${id}.pdf`;
        const c = getC(fd.get("customer_id"));
        const title = fd.get("title").trim() || [fd.get("doc_type"), c?.full_name].filter(Boolean).join(" – ");
        await DB.uploadFile(path, blob);
        try {
          await saveRow("documents", {
            id,
            title,
            doc_type: fd.get("doc_type"),
            doc_date: date,
            customer_id: fd.get("customer_id") || null,
            device_id: fd.get("device_id") || null,
            file_path: path,
            file_size: blob.size,
            pages: pdfFile ? null : pages.length,
            notes: fd.get("notes").trim(),
          });
        } catch (err) {
          await DB.removeFile(path).catch(() => {});
          throw err;
        }
        toast("Tutanak kaydedildi.");
        render();
      } finally {
        btn.innerHTML = label;
      }
    }
  );

  const thumbs = $("[data-thumbs]", f);
  const hint = $("[data-pages-hint]", f);
  const camInput = $("[data-cam-input]", f);
  const pickInput = $("[data-pick-input]", f);
  const draw = () => {
    if (pdfFile) {
      thumbs.innerHTML = `<div class="thumb thumb-pdf">${icon("doc")}<span>${esc(pdfFile.name)}<br><small>${fileSize(pdfFile.size)}</small></span>
        <button type="button" class="thumb-x" data-rm="pdf" aria-label="Dosyayı kaldır">${icon("x")}</button></div>`;
      hint.textContent = "PDF dosyası olduğu gibi saklanacak.";
      $("[data-cam]", f).disabled = true;
      return;
    }
    $("[data-cam]", f).disabled = false;
    thumbs.innerHTML = pages
      .map(
        (p, i) => `<div class="thumb"><img src="${p.dataUrl}" alt="Sayfa ${i + 1}"><span class="thumb-n">${i + 1}</span>
          <button type="button" class="thumb-x" data-rm="${i}" aria-label="Sayfa ${i + 1}'i kaldır">${icon("x")}</button></div>`
      )
      .join("");
    hint.textContent = pages.length
      ? `${pages.length} sayfa. Başka sayfa varsa yine Fotoğraf çek'e basın.`
      : "Evrakın her sayfası için bir fotoğraf çekin. Fotoğraflar sırasıyla tek bir PDF dosyasında birleşir.";
  };
  const addFiles = async (files) => {
    for (const file of files) {
      if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
        if (pages.length) {
          toast("Fotoğraflarla PDF aynı tutanakta birleştirilemez. PDF'i ayrı bir tutanak olarak ekleyin.", true);
          continue;
        }
        pdfFile = file;
        break;
      }
      if (pdfFile) continue;
      try {
        hint.textContent = "Fotoğraf işleniyor…";
        pages.push(await imageToJpeg(file));
      } catch (err) {
        toast(err.message, true);
      }
    }
    draw();
  };
  $("[data-cam]", f).onclick = () => camInput.click();
  $("[data-pick]", f).onclick = () => pickInput.click();
  camInput.onchange = () => {
    addFiles([...camInput.files]);
    camInput.value = "";
  };
  pickInput.onchange = () => {
    addFiles([...pickInput.files]);
    pickInput.value = "";
  };
  thumbs.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (!b) return;
    if (b.dataset.rm === "pdf") pdfFile = null;
    else pages.splice(Number(b.dataset.rm), 1);
    draw();
  });
  draw();
}

function documentEditForm(id) {
  const d = getDoc(id);
  if (!d) return;
  const patients = S.customers.slice().sort(byName);
  const devices = S.devices.slice().sort((a, b) => trSort(deviceLabel(a), deviceLabel(b)));
  const f = openModal(
    "Tutanağı düzenle",
    `<div class="form-grid">
      <label class="field"><span>Başlık *</span><input name="title" required value="${esc(d.title)}"></label>
      <div class="grid-2">
        <label class="field"><span>Evrak türü</span><select name="doc_type">${DOC_TYPES.map((t) => opt(t, t, d.doc_type)).join("")}</select></label>
        <label class="field"><span>Tarih</span><input name="doc_date" type="date" required value="${esc(d.doc_date)}"></label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Hasta</span><select name="customer_id"><option value="">Seçilmedi</option>${patients.map((c) => opt(c.id, c.full_name, d.customer_id)).join("")}</select></label>
        <label class="field"><span>Cihaz</span><select name="device_id"><option value="">Seçilmedi</option>${devices.map((x) => opt(x.id, deviceLabel(x), d.device_id)).join("")}</select></label>
      </div>
      <label class="field"><span>Not</span><input name="notes" value="${esc(d.notes)}"></label>
      <p class="hint" style="margin:0">PDF dosyası değiştirilemez. Yanlış çekildiyse bu tutanağı silip yenisini ekleyin.</p>
    </div>`,
    `<button type="button" class="btn btn-danger left" data-del>Sil</button>
     <button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Kaydet</button>`,
    async (fd) => {
      await saveRow(
        "documents",
        {
          title: fd.get("title").trim(),
          doc_type: fd.get("doc_type"),
          doc_date: fd.get("doc_date"),
          customer_id: fd.get("customer_id") || null,
          device_id: fd.get("device_id") || null,
          notes: fd.get("notes").trim(),
        },
        id
      );
      toast("Tutanak güncellendi.");
      render();
    }
  );
  $("[data-del]", f).onclick = async () => {
    if (await confirmBox("Tutanağı sil", `<b>${esc(d.title)}</b> ve PDF dosyası kalıcı olarak silinecek.`, "Tutanağı sil", true)) {
      if (d.file_path) await DB.removeFile(d.file_path).catch(() => {});
      await deleteRow("documents", id);
      toast("Tutanak silindi.");
      render();
    }
  };
}

async function openDocument(id, asDownload) {
  const d = getDoc(id);
  if (!d?.file_path) return toast("Bu tutanağın dosyası yok.", true);
  try {
    if (asDownload) {
      toast("İndiriliyor…");
      const blob = await DB.downloadFile(d.file_path);
      download(docFileName(d), blob, "application/pdf");
      return;
    }
    // Açılır pencere engeline takılmamak için sekmeyi hemen aç, adresi sonra ver
    const w = window.open("", "_blank");
    const url = await DB.fileUrl(d.file_path);
    if (w) w.location.href = url;
    else location.href = url;
  } catch (err) {
    toast(err.message, true);
  }
}

async function downloadAllDocuments() {
  const docs = S.documents.filter((d) => d.file_path);
  if (!docs.length) return toast("İndirilecek tutanak yok.");
  try {
    await loadLib("jszip");
    const zip = new JSZip();
    const used = new Set();
    for (let k = 0; k < docs.length; k++) {
      const d = docs[k];
      toast(`Tutanaklar hazırlanıyor… ${k + 1} / ${docs.length}`);
      let name = docFileName(d);
      for (let n = 2; used.has(name); n++) name = docFileName(d).replace(/\.pdf$/, ` (${n}).pdf`);
      used.add(name);
      const c = getC(d.customer_id);
      zip.file((c ? safeName(c.full_name) + "/" : "Hastasız/") + name, await DB.downloadFile(d.file_path));
    }
    const blob = await zip.generateAsync({ type: "blob" });
    download(`vitax-tutanaklar-${today()}.zip`, blob, "application/zip");
    toast("Tüm tutanaklar indirildi.");
  } catch (err) {
    toast(err.message, true);
  }
}

// ------------------------------------------------------------------ Listeler
function documentRows(list, { hidePatient = false, hideDevice = false } = {}) {
  return list
    .map((d) => {
      const c = getC(d.customer_id);
      const dev = getDevice(d.device_id);
      const sub = [
        esc(d.doc_type || ""),
        fmtDate(d.doc_date),
        !hidePatient && c ? `<a href="#/hasta/${c.id}">${esc(c.full_name)}</a>` : "",
        !hideDevice && dev ? `<a href="#/cihaz/${dev.id}">${esc(deviceName(dev))} ${esc(dev.serial_no)}</a>` : "",
        d.pages ? `${d.pages} sayfa` : "",
        fileSize(d.file_size),
      ]
        .filter(Boolean)
        .join(" · ");
      return `<div class="row">
        <div class="row-main"><button class="row-title linklike" data-action="open-doc" data-id="${d.id}">${icon("doc")} ${esc(d.title)}</button>
          <div class="row-sub wrap">${sub}${d.notes ? `<br>${esc(d.notes)}` : ""}</div></div>
        <div></div>
        <div class="row-actions">
          <button class="btn btn-sm" data-action="open-doc" data-id="${d.id}">Aç</button>
          <button class="btn btn-sm" data-action="download-doc" data-id="${d.id}">${icon("download")}<span class="hide-m">İndir</span></button>
          <button class="btn btn-sm btn-ghost icon-btn" data-action="edit-doc" data-id="${d.id}" aria-label="Tutanağı düzenle">${icon("edit")}</button>
        </div>
      </div>`;
    })
    .join("");
}
const sortDocs = (list) => list.sort((a, b) => (b.doc_date || "").localeCompare(a.doc_date || "") || (b.created_at || "").localeCompare(a.created_at || ""));

function patientDocumentsSection(c) {
  const list = sortDocs(S.documents.filter((d) => d.customer_id === c.id));
  return `<section class="panel">
    <div class="panel-head"><h2>Tutanaklar</h2><button class="btn btn-sm" data-action="new-document" data-customer="${c.id}">${icon("camera")} Tutanak ekle</button></div>
    <div class="rows" style="margin-top:8px">${list.length ? documentRows(list, { hidePatient: true }) : `<div class="empty">Bu hastaya ait tutanak yok.</div>`}</div>
  </section>`;
}
function deviceDocumentsSection(dev) {
  const list = sortDocs(S.documents.filter((d) => d.device_id === dev.id));
  return `<section class="panel">
    <div class="panel-head"><h2>Tutanaklar</h2></div>
    <div class="rows" style="margin-top:8px">${list.length ? documentRows(list, { hideDevice: true }) : `<div class="empty">Bu cihaza ait tutanak yok.</div>`}</div>
  </section>`;
}

let docQuery = "";
let docType = "";
function viewDocuments() {
  return `
  <div class="page-head">
    <div><h1>Tutanaklar</h1><p>${S.documents.length} evrak · PDF olarak saklanır</p></div>
    <div class="page-actions">
      ${S.documents.length ? `<button class="btn hide-m" data-action="zip-docs">${icon("download")} Hepsini indir</button>` : ""}
      <button class="btn btn-primary" data-action="new-document">${icon("camera")} Tutanak ekle</button>
    </div>
  </div>
  <section class="panel">
    <div class="toolbar">
      <label class="search">${icon("search")}<input type="search" id="docSearch" placeholder="Başlık, hasta, seri no ara" value="${esc(docQuery)}" aria-label="Tutanak ara"></label>
      <select id="docType" style="width:auto" aria-label="Evrak türü"><option value="">Tüm türler</option>${DOC_TYPES.map((t) => opt(t, t, docType)).join("")}</select>
    </div>
    <div class="rows" id="docRows">${docRowsFiltered()}</div>
  </section>`;
}
function docRowsFiltered() {
  const q = docQuery.trim().toLocaleLowerCase("tr");
  let list = S.documents.slice();
  if (docType) list = list.filter((d) => d.doc_type === docType);
  if (q)
    list = list.filter((d) => {
      const dev = getDevice(d.device_id);
      return [d.title, d.notes, d.doc_type, getC(d.customer_id)?.full_name, dev?.serial_no, dev && deviceName(dev)]
        .join(" ")
        .toLocaleLowerCase("tr")
        .includes(q);
    });
  sortDocs(list);
  if (!list.length)
    return S.documents.length
      ? `<div class="empty"><b>Sonuç yok</b>Aramayı veya türü değiştirin.</div>`
      : `<div class="empty"><b>Henüz tutanak yok</b>Teslim tutanağı, sözleşme, rapor gibi evrakların fotoğrafını çekin; panel bunları PDF olarak saklar.<br><button class="btn btn-primary" data-action="new-document">${icon("camera")} Tutanak ekle</button></div>`;
  return documentRows(list);
}
afterRender.tutanaklar = () => {
  $("#docSearch").addEventListener("input", (e) => {
    docQuery = e.target.value;
    $("#docRows").innerHTML = docRowsFiltered();
  });
  $("#docType").addEventListener("change", (e) => {
    docType = e.target.value;
    $("#docRows").innerHTML = docRowsFiltered();
  });
};
EXTRA_VIEWS.tutanaklar = viewDocuments;

Object.assign(EXTRA_ACTIONS, {
  "new-document": (el) => documentForm({ customerId: el.dataset.customer, deviceId: el.dataset.device }),
  "edit-doc": (el) => documentEditForm(el.dataset.id),
  "open-doc": (el) => openDocument(el.dataset.id, false),
  "download-doc": (el) => openDocument(el.dataset.id, true),
  "zip-docs": () => downloadAllDocuments(),
});
