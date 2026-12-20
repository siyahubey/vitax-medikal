"use strict";
/* Vitax Medikal – seri numaralı cihazlar ve hastalara konsinye / emanet tanımlama */

const ASSIGN_KINDS = { konsinye: "Konsinye", emanet: "Emanet", satis: "Satış" };
const DEVICE_STATUS = { depoda: "Depoda", serviste: "Serviste", arizali: "Arızalı", hurda: "Hurda" };

const getDevice = (id) => S.devices.find((d) => d.id === id);
const getAssignment = (id) => S.device_assignments.find((a) => a.id === id);
const deviceName = (d) => (d ? `${d.brand} ${d.model}` : "Silinmiş cihaz");
const deviceLabel = (d) => (d ? `${deviceName(d)} · ${d.serial_no}` : "Silinmiş cihaz");
const activeAssignment = (deviceId) => S.device_assignments.find((a) => a.device_id === deviceId && !a.end_date);
const assignmentsOfCustomer = (cid) =>
  S.device_assignments.filter((a) => a.customer_id === cid).sort((a, b) => (b.start_date || "").localeCompare(a.start_date || ""));
const assignmentsOfDevice = (did) =>
  S.device_assignments.filter((a) => a.device_id === did).sort((a, b) => (b.start_date || "").localeCompare(a.start_date || ""));

function deviceState(d) {
  const a = activeAssignment(d.id);
  if (a) {
    if (a.kind === "satis") return { key: "satildi", label: "Satıldı", cls: "dark", a };
    return { key: "hastada", label: `Hastada · ${ASSIGN_KINDS[a.kind]}`, cls: "ok", a };
  }
  const cls = { depoda: "", serviste: "soon", arizali: "late", hurda: "dark" }[d.status] ?? "";
  return { key: d.status || "depoda", label: DEVICE_STATUS[d.status] || "Depoda", cls };
}
const deviceBadge = (d) => {
  const st = deviceState(d);
  return `<span class="badge ${st.cls}">${esc(st.label)}</span>`;
};

// ------------------------------------------------------------------ Hasta sayfası parçaları
function patientDeviceSummary(c) {
  const act = assignmentsOfCustomer(c.id).filter((a) => !a.end_date);
  if (!act.length) return getP(c.device_id) ? esc(getP(c.device_id).name) : "–";
  return act
    .map((a) => {
      const d = getDevice(a.device_id);
      return `<a href="#/cihaz/${a.device_id}">${esc(deviceName(d))}</a> <span class="muted small">${esc(d?.serial_no || "")} · ${ASSIGN_KINDS[a.kind]}</span>`;
    })
    .join("<br>");
}

function assignmentRows(list, showPatient) {
  return list
    .map((a) => {
      const d = getDevice(a.device_id);
      const c = getC(a.customer_id);
      const who = showPatient
        ? `<a class="row-title" href="#/hasta/${a.customer_id}">${esc(c?.full_name || "Silinmiş hasta")}</a>`
        : `<a class="row-title" href="#/cihaz/${a.device_id}">${esc(deviceName(d))}</a>`;
      const sub = showPatient ? "" : `<span class="num">${esc(d?.serial_no || "")}</span> · `;
      return `<div class="row">
        <div class="row-main">${who}
          <div class="row-sub">${sub}${ASSIGN_KINDS[a.kind]}${a.note ? " · " + esc(a.note) : ""}</div></div>
        <div class="small">${fmtDate(a.start_date)} – ${a.end_date ? fmtDate(a.end_date) : `<b>${a.kind === "satis" ? "satıldı" : "hâlâ hastada"}</b>`}</div>
        <div class="row-actions">
          ${!a.end_date && a.kind !== "satis" ? `<button class="btn btn-sm" data-action="return-device" data-id="${a.id}">İade al</button>` : ""}
          <button class="btn btn-sm btn-ghost icon-btn" data-action="edit-assignment" data-id="${a.id}" aria-label="Kaydı düzenle">${icon("edit")}</button>
        </div>
      </div>`;
    })
    .join("");
}

function patientDevicesSection(c) {
  const list = assignmentsOfCustomer(c.id);
  return `<section class="panel">
    <div class="panel-head"><h2>Cihazlar</h2>
      ${c.status !== "pasif" ? `<button class="btn btn-sm" data-action="assign-device" data-customer="${c.id}">${icon("plus")} Cihaz tanımla</button>` : ""}</div>
    <div class="rows" style="margin-top:8px">${list.length ? assignmentRows(list, false) : `<div class="empty">Bu hastaya tanımlı cihaz yok.</div>`}</div>
  </section>`;
}

// ------------------------------------------------------------------ Cihazlar sayfası
let devQuery = "";
let devFilter = "tumu";

function viewDevices() {
  const counts = { tumu: S.devices.length };
  S.devices.forEach((d) => {
    const k = deviceState(d).key;
    counts[k] = (counts[k] || 0) + 1;
  });
  const chips = [["tumu", "Tümü"], ["depoda", "Depoda"], ["hastada", "Hastada"], ["serviste", "Serviste"], ["arizali", "Arızalı"], ["satildi", "Satıldı"]].filter(
    ([k]) => k === "tumu" || k === "depoda" || k === "hastada" || counts[k]
  );
  return `
  <div class="page-head">
    <div><h1>Cihazlar</h1><p>${counts.depoda || 0} depoda, ${counts.hastada || 0} hastada</p></div>
    <div class="page-actions">
      <button class="btn" data-action="excel" data-what="devices">${icon("download")} Excel</button>
      <button class="btn btn-primary" data-action="new-device">${icon("plus")} Yeni cihaz</button>
    </div>
  </div>
  <section class="panel">
    <div class="toolbar">
      <label class="search">${icon("search")}<input type="search" id="devSearch" placeholder="Marka, model, seri no veya hasta ara" value="${esc(devQuery)}" aria-label="Cihaz ara"></label>
      <div class="seg">${chips.map(([k, l]) => `<button class="chip${devFilter === k ? " on" : ""}" data-action="dfilter" data-f="${k}">${l} <b>${counts[k] || 0}</b></button>`).join("")}</div>
    </div>
    <div class="rows" id="devRows">${deviceRows()}</div>
  </section>`;
}
function deviceRows() {
  const q = devQuery.trim().toLocaleLowerCase("tr");
  let list = S.devices.map((d) => ({ d, st: deviceState(d) }));
  if (devFilter !== "tumu") list = list.filter((x) => x.st.key === devFilter);
  if (q)
    list = list.filter(({ d, st }) =>
      [d.brand, d.model, d.serial_no, d.notes, st.a ? getC(st.a.customer_id)?.full_name : ""].join(" ").toLocaleLowerCase("tr").includes(q)
    );
  list.sort((x, y) => trSort(deviceName(x.d), deviceName(y.d)) || trSort(x.d.serial_no, y.d.serial_no));
  if (!list.length)
    return S.devices.length
      ? `<div class="empty"><b>Sonuç yok</b>Aramayı veya filtreyi değiştirin.</div>`
      : `<div class="empty"><b>Henüz cihaz yok</b>Cihazlarınızı marka, model ve seri numarasıyla ekleyin; sonra hastalara konsinye veya emanet olarak verin.<br><button class="btn btn-primary" data-action="new-device">Cihaz ekle</button></div>`;
  return list
    .map(({ d, st }) => {
      const c = st.a ? getC(st.a.customer_id) : null;
      return `<div class="row clickable" data-href="#/cihaz/${d.id}">
        <div class="row-main"><a class="row-title" href="#/cihaz/${d.id}">${esc(deviceName(d))}</a>
          <div class="row-sub">Seri no <span class="num">${esc(d.serial_no)}</span></div></div>
        <div>${deviceBadge(d)}${c ? `<div class="row-sub" style="margin-top:4px">${esc(c.full_name)} · ${fmtDate(st.a.start_date)}</div>` : ""}</div>
        <div class="row-actions">
          ${st.a ? (st.a.kind !== "satis" ? `<button class="btn btn-sm" data-action="return-device" data-id="${st.a.id}">İade al</button>` : "") : d.status === "depoda" || !d.status ? `<button class="btn btn-sm" data-action="assign-device" data-device="${d.id}">Hastaya ver</button>` : ""}
        </div>
      </div>`;
    })
    .join("");
}
afterRender.cihazlar = () => {
  $("#devSearch").addEventListener("input", (e) => {
    devQuery = e.target.value;
    $("#devRows").innerHTML = deviceRows();
  });
};

function viewDevice(id) {
  const d = getDevice(id);
  if (!d) return `<div class="panel empty"><b>Cihaz bulunamadı</b>Silinmiş olabilir.<br><a class="btn" href="#/cihazlar">Cihazlara dön</a></div>`;
  const st = deviceState(d);
  const hist = assignmentsOfDevice(d.id);
  const info = [
    ["Marka", esc(d.brand)],
    ["Model", esc(d.model)],
    ["Seri no", `<span class="num">${esc(d.serial_no)}</span>`],
    ["Durum", deviceBadge(d)],
    ["Şu an", st.a ? `<a href="#/hasta/${st.a.customer_id}">${esc(getC(st.a.customer_id)?.full_name || "")}</a> · ${fmtDate(st.a.start_date)} tarihinden beri` : "Depoda / hastada değil"],
    ["Alış tarihi", fmtDate(d.purchase_date)],
    ...(d.notes ? [["Notlar", esc(d.notes).replace(/\n/g, "<br>")]] : []),
  ];
  return `
  <div class="page-head">
    <div>
      <a href="#/cihazlar" class="btn btn-ghost btn-sm" style="margin-left:-10px">${icon("back")} Cihazlar</a>
      <div class="detail-title" style="margin-top:6px"><h1>${esc(deviceName(d))}</h1>${deviceBadge(d)}</div>
    </div>
    <div class="page-actions">
      ${st.a ? (st.a.kind !== "satis" ? `<button class="btn btn-primary" data-action="return-device" data-id="${st.a.id}">İade al</button>` : "") : `<button class="btn btn-primary" data-action="assign-device" data-device="${d.id}">Hastaya ver</button>`}
      <button class="btn" data-action="new-document" data-device="${d.id}" ${st.a ? `data-customer="${st.a.customer_id}"` : ""}>${icon("camera")} Tutanak ekle</button>
      <button class="btn" data-action="edit-device" data-id="${d.id}">${icon("edit")} Düzenle</button>
    </div>
  </div>
  <div class="detail">
    <section class="panel panel-pad"><dl class="info-list">${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></section>
    <div class="stack">
      <section class="panel">
        <div class="panel-head"><h2>Hasta geçmişi</h2></div>
        <div class="rows" style="margin-top:8px">${hist.length ? assignmentRows(hist, true) : `<div class="empty">Bu cihaz henüz bir hastaya verilmedi.</div>`}</div>
      </section>
      ${deviceDocumentsSection(d)}
    </div>
  </div>`;
}
EXTRA_VIEWS.cihazlar = viewDevices;
EXTRA_VIEWS.cihaz = viewDevice;

// ------------------------------------------------------------------ Formlar
function deviceForm(id) {
  const d = id ? getDevice(id) : { status: "depoda" };
  const busy = id && activeAssignment(id);
  const uniq = (k) => [...new Set(S.devices.map((x) => x[k]).filter(Boolean))].sort(trSort);
  const f = openModal(
    id ? "Cihazı düzenle" : "Yeni cihaz",
    `<div class="form-grid">
      <div class="grid-2">
        <label class="field"><span>Marka *</span><input name="brand" required list="dev-brands" value="${esc(d.brand)}" autocomplete="off"></label>
        <label class="field"><span>Model *</span><input name="model" required list="dev-models" value="${esc(d.model)}" autocomplete="off"></label>
      </div>
      <datalist id="dev-brands">${uniq("brand").map((x) => `<option>${esc(x)}</option>`).join("")}</datalist>
      <datalist id="dev-models">${uniq("model").map((x) => `<option>${esc(x)}</option>`).join("")}</datalist>
      <div class="grid-2">
        <label class="field"><span>Seri numarası *</span><input name="serial_no" required value="${esc(d.serial_no)}" autocomplete="off" autocapitalize="characters"></label>
        <label class="field"><span>Alış tarihi</span><input name="purchase_date" type="date" value="${esc(d.purchase_date || "")}"></label>
      </div>
      ${busy
        ? `<p class="hint" style="margin:0">Cihaz şu an hastada. Durumu iade alırken değiştirebilirsiniz.</p>`
        : `<label class="field"><span>Durum</span><select name="status">${Object.entries(DEVICE_STATUS).map(([k, v]) => opt(k, v, d.status || "depoda")).join("")}</select></label>`}
      <label class="field"><span>Notlar</span><textarea name="notes" rows="2" style="min-height:70px">${esc(d.notes)}</textarea></label>
    </div>`,
    `${id ? `<button type="button" class="btn btn-danger left" data-del>Sil</button>` : ""}
     <button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">${id ? "Kaydet" : "Cihazı ekle"}</button>`,
    async (fd) => {
      const row = {
        brand: fd.get("brand").trim(),
        model: fd.get("model").trim(),
        serial_no: fd.get("serial_no").trim(),
        purchase_date: fd.get("purchase_date") || null,
        notes: fd.get("notes").trim(),
      };
      if (!busy) row.status = fd.get("status");
      try {
        const saved = await saveRow("devices", row, id);
        toast(id ? "Cihaz güncellendi." : "Cihaz eklendi.");
        if (!id) location.hash = `#/cihaz/${saved.id}`;
        render();
      } catch (err) {
        if (/duplicate|unique/i.test(err.message)) throw new Error("Bu seri numarası zaten kayıtlı.");
        throw err;
      }
    }
  );
  const serial = f.elements.serial_no;
  serial.addEventListener("input", () => {
    const v = serial.value.trim().toLocaleLowerCase("tr");
    const other = S.devices.find((x) => x.id !== id && x.serial_no.toLocaleLowerCase("tr") === v);
    serial.setCustomValidity(other ? `Bu seri numarası zaten kayıtlı: ${deviceName(other)}` : "");
  });
  const del = $("[data-del]", f);
  if (del)
    del.onclick = async () => {
      const n = assignmentsOfDevice(id).length;
      if (
        await confirmBox(
          "Cihazı sil",
          `${esc(deviceLabel(d))} ${n ? `ve ${n} hasta hareketi ` : ""}kalıcı olarak silinecek. Hurdaya ayrılan cihazlar için silmek yerine durumu <b>Hurda</b> yapmanız önerilir.`,
          "Cihazı sil",
          true
        )
      ) {
        await deleteRow("devices", id);
        toast("Cihaz silindi.");
        location.hash = "#/cihazlar";
      }
    };
}

function assignForm({ deviceId, customerId } = {}) {
  const free = S.devices
    .filter((d) => !activeAssignment(d.id) && (d.status || "depoda") === "depoda")
    .sort((a, b) => trSort(deviceLabel(a), deviceLabel(b)));
  if (!deviceId && !free.length) {
    toast(S.devices.length ? "Depoda boşta cihaz yok." : "Önce Cihazlar sayfasından cihaz ekleyin.", true);
    if (!S.devices.length) location.hash = "#/cihazlar";
    return;
  }
  const patients = S.customers.filter((c) => c.status !== "pasif" || c.id === customerId).sort(byName);
  const devOpts = deviceId ? [getDevice(deviceId)] : free;
  openModal(
    "Cihazı hastaya ver",
    `<div class="form-grid">
      <label class="field"><span>Cihaz *</span><select name="device_id" required ${deviceId ? "disabled" : ""}>
        <option value="">Seçin…</option>${devOpts.map((d) => opt(d.id, deviceLabel(d), deviceId)).join("")}</select></label>
      ${deviceId ? `<input type="hidden" name="device_id" value="${esc(deviceId)}">` : ""}
      <label class="field"><span>Hasta *</span><select name="customer_id" required ${customerId ? "disabled" : ""}>
        <option value="">Seçin…</option>${patients.map((c) => opt(c.id, c.full_name, customerId)).join("")}</select></label>
      ${customerId ? `<input type="hidden" name="customer_id" value="${esc(customerId)}">` : ""}
      <div class="grid-2">
        <label class="field"><span>Veriliş şekli</span><select name="kind">${Object.entries(ASSIGN_KINDS).map(([k, v]) => opt(k, v, "konsinye")).join("")}</select></label>
        <label class="field"><span>Teslim tarihi</span><input name="start_date" type="date" required value="${today()}"></label>
      </div>
      <label class="field"><span>Not</span><input name="note" placeholder="İsteğe bağlı"></label>
      <label class="check"><input type="checkbox" name="doc" checked> Kaydettikten sonra teslim tutanağının fotoğrafını çek</label>
    </div>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Cihazı ver</button>`,
    async (fd) => {
      const did = fd.get("device_id");
      if (activeAssignment(did)) throw new Error("Bu cihaz zaten bir hastada. Önce iade alın.");
      const row = { device_id: did, customer_id: fd.get("customer_id"), kind: fd.get("kind"), start_date: fd.get("start_date"), end_date: null, note: fd.get("note").trim() };
      await saveRow("device_assignments", row);
      toast(`Cihaz ${ASSIGN_KINDS[row.kind].toLocaleLowerCase("tr")} olarak verildi.`);
      render();
      if (fd.get("doc"))
        return () => documentForm({ customerId: row.customer_id, deviceId: did, type: row.kind === "satis" ? "Teslim tutanağı" : row.kind === "emanet" ? "Emanet senedi" : "Konsinye sözleşmesi" });
    }
  );
}

function returnForm(assignmentId) {
  const a = getAssignment(assignmentId);
  if (!a) return;
  const d = getDevice(a.device_id);
  const c = getC(a.customer_id);
  openModal(
    "Cihazı iade al",
    `<div class="form-grid">
      <p class="muted" style="margin:0"><b>${esc(deviceLabel(d))}</b><br>${esc(c?.full_name || "")} · ${fmtDate(a.start_date)} tarihinden beri ${ASSIGN_KINDS[a.kind].toLocaleLowerCase("tr")}</p>
      <div class="grid-2">
        <label class="field"><span>İade tarihi</span><input name="end_date" type="date" required value="${today()}"></label>
        <label class="field"><span>Cihaz şimdi</span><select name="status">${opt("depoda", "Depoda (sağlam)", "depoda")}${opt("serviste", "Serviste")}${opt("arizali", "Arızalı")}</select></label>
      </div>
      <label class="field"><span>Not</span><input name="note" placeholder="İsteğe bağlı"></label>
      <label class="check"><input type="checkbox" name="doc"> Kaydettikten sonra iade tutanağının fotoğrafını çek</label>
    </div>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">İade al</button>`,
    async (fd) => {
      if (fd.get("end_date") < a.start_date) throw new Error("İade tarihi teslim tarihinden önce olamaz.");
      const note = fd.get("note").trim();
      await saveRow("device_assignments", { end_date: fd.get("end_date"), note: note ? [a.note, note].filter(Boolean).join(" · ") : a.note }, a.id);
      if (d) await saveRow("devices", { status: fd.get("status") }, d.id);
      toast("Cihaz iade alındı.");
      render();
      if (fd.get("doc")) return () => documentForm({ customerId: a.customer_id, deviceId: a.device_id, type: "İade tutanağı" });
    }
  );
}

function assignmentEditForm(assignmentId) {
  const a = getAssignment(assignmentId);
  if (!a) return;
  const f = openModal(
    "Cihaz hareketini düzenle",
    `<div class="form-grid">
      <p class="muted" style="margin:0">${esc(deviceLabel(getDevice(a.device_id)))} · ${esc(getC(a.customer_id)?.full_name || "")}</p>
      <div class="grid-3">
        <label class="field"><span>Veriliş şekli</span><select name="kind">${Object.entries(ASSIGN_KINDS).map(([k, v]) => opt(k, v, a.kind)).join("")}</select></label>
        <label class="field"><span>Teslim tarihi</span><input name="start_date" type="date" required value="${esc(a.start_date)}"></label>
        <label class="field"><span>İade tarihi</span><input name="end_date" type="date" value="${esc(a.end_date || "")}"></label>
      </div>
      <label class="field"><span>Not</span><input name="note" value="${esc(a.note)}"></label>
    </div>`,
    `<button type="button" class="btn btn-danger left" data-del>Sil</button>
     <button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Kaydet</button>`,
    async (fd) => {
      const end = fd.get("end_date") || null;
      if (!end && S.device_assignments.some((x) => x.id !== a.id && x.device_id === a.device_id && !x.end_date))
        throw new Error("Bu cihaz başka bir hastada görünüyor; iade tarihi boş bırakılamaz.");
      await saveRow("device_assignments", { kind: fd.get("kind"), start_date: fd.get("start_date"), end_date: end, note: fd.get("note").trim() }, a.id);
      toast("Kayıt güncellendi.");
      render();
    }
  );
  $("[data-del]", f).onclick = async () => {
    if (await confirmBox("Hareketi sil", "Bu cihaz teslim/iade kaydı silinecek. Cihazın kendisi silinmez.", "Kaydı sil", true)) {
      await deleteRow("device_assignments", a.id);
      toast("Kayıt silindi.");
      render();
    }
  };
}

Object.assign(EXTRA_ACTIONS, {
  "new-device": () => deviceForm(),
  "edit-device": (el) => deviceForm(el.dataset.id),
  "assign-device": (el) => assignForm({ deviceId: el.dataset.device, customerId: el.dataset.customer }),
  "return-device": (el) => returnForm(el.dataset.id),
  "edit-assignment": (el) => assignmentEditForm(el.dataset.id),
  dfilter: (el) => {
    devFilter = el.dataset.f;
    render();
  },
});
