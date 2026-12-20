"use strict";
/* Vitax Medikal – Excel ve PDF olarak dışa aktarma */

// ------------------------------------------------------------------ Tablo verileri
function patientRows(list = S.customers) {
  return list
    .slice()
    .sort(byName)
    .map((c) => {
      const i = dueInfo(c);
      const devs = assignmentsOfCustomer(c.id)
        .filter((a) => !a.end_date)
        .map((a) => `${deviceLabel(getDevice(a.device_id))} (${ASSIGN_KINDS[a.kind]})`)
        .join(", ");
      return {
        "Ad soyad": c.full_name,
        "TC kimlik no": c.tc_no || "",
        Telefon: c.phone || "",
        Adres: c.address || "",
        Durum: statusText(c),
        "Durum tarihi": fmtDateNum(c.status === "pasif" ? c.passive_date : c.status === "yogun_bakim" ? c.icu_date : ""),
        "Yakını": c.relative_name || "",
        "Yakını TC": c.relative_tc_no || "",
        "Yakını telefon": c.relative_phone || "",
        "Yakınlığı": c.relative_relation || "",
        "Periyodik ürün": getP(c.product_id)?.name || "",
        "Sonraki yenileme": fmtDateNum(i.due),
        "Cihazları": devs,
        "Toplam alışveriş (₺)": salesOf(c.id).reduce((a, s) => a + num(s.total), 0),
        "Kayıt tarihi": fmtDateNum((c.created_at || "").slice(0, 10)),
        Notlar: c.notes || "",
      };
    });
}
function saleRows(list) {
  return list
    .slice()
    .sort((a, b) => b.sale_date.localeCompare(a.sale_date))
    .map((s) => ({
      Tarih: fmtDateNum(s.sale_date),
      Hasta: getC(s.customer_id)?.full_name || "",
      "Ürün": s.product_name || "",
      Adet: num(s.quantity),
      "Birim fiyat (₺)": num(s.unit_price),
      "Toplam (₺)": num(s.total),
      "Ödeme": s.paid ? "Ödendi" : "Ödenmedi",
      "Ödeme yöntemi": s.payment_method || "",
      "Sonraki yenileme": fmtDateNum(s.next_due),
      Not: s.note || "",
    }));
}
function deviceRowsForExport() {
  return S.devices
    .slice()
    .sort((a, b) => trSort(deviceLabel(a), deviceLabel(b)))
    .map((d) => {
      const st = deviceState(d);
      return {
        Marka: d.brand,
        Model: d.model,
        "Seri no": d.serial_no,
        Durum: st.label,
        "Bulunduğu hasta": st.a ? getC(st.a.customer_id)?.full_name || "" : "",
        "Teslim tarihi": st.a ? fmtDateNum(st.a.start_date) : "",
        "Alış tarihi": fmtDateNum(d.purchase_date),
        Notlar: d.notes || "",
      };
    });
}
function movementRows() {
  return S.device_assignments
    .slice()
    .sort((a, b) => (b.start_date || "").localeCompare(a.start_date || ""))
    .map((a) => {
      const d = getDevice(a.device_id);
      return {
        Cihaz: d ? deviceName(d) : "",
        "Seri no": d?.serial_no || "",
        Hasta: getC(a.customer_id)?.full_name || "",
        "Veriliş şekli": ASSIGN_KINDS[a.kind] || a.kind,
        "Teslim tarihi": fmtDateNum(a.start_date),
        "İade tarihi": fmtDateNum(a.end_date),
        Not: a.note || "",
      };
    });
}
function documentRowsForExport() {
  return sortDocs(S.documents.slice()).map((d) => {
    const dev = getDevice(d.device_id);
    return {
      Tarih: fmtDateNum(d.doc_date),
      "Başlık": d.title,
      "Tür": d.doc_type || "",
      Hasta: getC(d.customer_id)?.full_name || "",
      Cihaz: dev ? deviceLabel(dev) : "",
      Sayfa: d.pages || "",
      Not: d.notes || "",
    };
  });
}
function productRows() {
  const types = { cihaz: "Cihaz", beslenme: "Beslenme", diger: "Sarf / diğer" };
  return S.products.map((p) => ({
    "Ürün": p.name,
    "Tür": types[p.type] || p.type,
    "Fiyat (₺)": num(p.price),
    "1 adet kaç gün yeter": p.period_days || "",
    Durum: p.active ? "Satışta" : "Satışta değil",
  }));
}

// ------------------------------------------------------------------ Excel
async function exportExcel(what) {
  try {
    toast("Excel dosyası hazırlanıyor…");
    await loadLib("xlsx");
    const sheets = {
      all: [
        ["Hastalar", patientRows()],
        ["Satışlar", saleRows(S.sales)],
        ["Cihazlar", deviceRowsForExport()],
        ["Cihaz hareketleri", movementRows()],
        ["Tutanaklar", documentRowsForExport()],
        ["Ürünler", productRows()],
      ],
      customers: [["Hastalar", patientRows()]],
      sales: [["Satışlar", saleRows(filteredSales())]],
      allsales: [["Satışlar", saleRows(S.sales)]],
      devices: [
        ["Cihazlar", deviceRowsForExport()],
        ["Cihaz hareketleri", movementRows()],
      ],
    }[what] || [];
    const names = { all: "tum-veriler", customers: "hastalar", sales: "satislar", allsales: "satislar", devices: "cihazlar" };
    const wb = XLSX.utils.book_new();
    for (const [name, rows] of sheets) {
      const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Bilgi: "Kayıt yok" }]);
      const cols = Object.keys(rows[0] || { Bilgi: "" });
      ws["!cols"] = cols.map((k) => ({
        wch: Math.min(50, Math.max(k.length + 2, ...rows.slice(0, 200).map((r) => String(r[k] ?? "").length + 1))),
      }));
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
    XLSX.writeFile(wb, `vitax-${names[what] || "veriler"}-${today()}.xlsx`);
    toast("Excel dosyası indirildi.");
  } catch (err) {
    toast(err.message, true);
  }
}

// ------------------------------------------------------------------ PDF (yazdır → PDF olarak kaydet)
function htmlTable(rows, cols) {
  if (!rows.length) return `<p class="p-empty">Kayıt yok.</p>`;
  cols = cols || Object.keys(rows[0]);
  const isNum = (k) => /\(₺\)|Adet/.test(k);
  const cell = (k, v) => (isNum(k) && typeof v === "number" ? (k.includes("₺") ? money(v) : qtyFmt(v)) : esc(v));
  return `<table><thead><tr>${cols.map((k) => `<th${isNum(k) ? ' class="r"' : ""}>${esc(k)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${cols.map((k) => `<td${isNum(k) ? ' class="r"' : ""}>${cell(k, r[k] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function printHTML(title, body) {
  let area = $("#printArea");
  if (!area) {
    area = document.createElement("div");
    area.id = "printArea";
    document.body.appendChild(area);
  }
  const now = new Date();
  area.innerHTML = `<header class="p-head"><div class="brand"><span class="brand-mark"></span><span><b>${esc(setting("company_name", "Vitax Medikal"))}</b></span></div>
    <div class="p-meta">${esc(title)}<br>${now.getDate()} ${MONTHS[now.getMonth()]} ${now.getFullYear()}</div></header>${body}`;
  document.body.classList.add("printing");
  const done = () => {
    document.body.classList.remove("printing");
    area.innerHTML = "";
  };
  window.addEventListener("afterprint", done, { once: true });
  toast("Açılan pencerede yazıcı olarak “PDF olarak kaydet”i seçin.");
  setTimeout(() => window.print(), 300);
}

function exportAllPdf() {
  const patientCols = ["Ad soyad", "TC kimlik no", "Telefon", "Durum", "Periyodik ürün", "Sonraki yenileme", "Cihazları", "Yakını", "Yakını telefon"];
  const total = S.sales.reduce((a, s) => a + num(s.total), 0);
  printHTML(
    "Tüm veriler",
    `<h2>Özet</h2>
    <p>${activeCustomers().length} aktif, ${icuCustomers().length} yoğun bakımda, ${S.customers.filter((c) => c.status === "pasif").length} pasif hasta ·
      ${S.devices.length} cihaz · ${S.sales.length} satış (${money(total)}) · ${S.documents.length} tutanak</p>
    <h2>Hastalar</h2>${htmlTable(patientRows(), patientCols)}
    <h2 class="p-break">Cihazlar</h2>${htmlTable(deviceRowsForExport())}
    <h2>Cihaz hareketleri</h2>${htmlTable(movementRows())}
    <h2 class="p-break">Satışlar</h2>${htmlTable(saleRows(S.sales), ["Tarih", "Hasta", "Ürün", "Adet", "Toplam (₺)", "Ödeme", "Sonraki yenileme"])}
    <h2>Tutanaklar</h2>${htmlTable(documentRowsForExport(), ["Tarih", "Başlık", "Tür", "Hasta", "Cihaz"])}
    <h2>Ürünler</h2>${htmlTable(productRows())}`
  );
}

function exportPatientPdf(id) {
  const c = getC(id);
  if (!c) return;
  const row = patientRows([c])[0];
  const info = Object.entries(row).filter(([k, v]) => v !== "" && k !== "Cihazları");
  const sales = saleRows(salesOf(c.id));
  const moves = movementRows().filter((m) => m.Hasta === c.full_name);
  const docs = documentRowsForExport().filter((d) => d.Hasta === c.full_name);
  printHTML(
    "Hasta kartı",
    `<h1>${esc(c.full_name)}</h1>
    <dl class="p-info">${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${typeof v === "number" ? money(v) : esc(v)}</dd></div>`).join("")}</dl>
    <h2>Cihazlar</h2>${htmlTable(moves, ["Cihaz", "Seri no", "Veriliş şekli", "Teslim tarihi", "İade tarihi", "Not"])}
    <h2>Satış geçmişi</h2>${htmlTable(sales, ["Tarih", "Ürün", "Adet", "Toplam (₺)", "Ödeme", "Sonraki yenileme", "Not"])}
    <h2>Tutanaklar</h2>${htmlTable(docs, ["Tarih", "Başlık", "Tür", "Cihaz"])}`
  );
}

Object.assign(EXTRA_ACTIONS, {
  excel: (el) => exportExcel(el.dataset.what),
  "pdf-all": () => exportAllPdf(),
  "print-patient": (el) => exportPatientPdf(el.dataset.id),
});
