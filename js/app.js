"use strict";
/* Vitax Medikal – hasta ve yenileme takip paneli */

// ===================================================================== Yardımcılar
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => crypto.randomUUID();
const num = (v) => {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const trSort = (a, b) => a.localeCompare(b, "tr");

const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => iso(new Date());
const parse = (s) => {
  const [y, m, d] = String(s).slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (s, n) => {
  const d = parse(s);
  d.setDate(d.getDate() + Number(n));
  return iso(d);
};
const diff = (a, b) => Math.round((parse(a) - parse(b)) / 864e5);
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const MONTHS_S = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const DAYS_S = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
const fmtDate = (s) => {
  if (!s) return "–";
  const d = parse(s);
  return `${d.getDate()} ${MONTHS_S[d.getMonth()]} ${d.getFullYear()}`;
};
const fmtDateNum = (s) => {
  if (!s) return "";
  const d = parse(s);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
};
const moneyFmt = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 });
const money = (n) => moneyFmt.format(num(n));
const qtyFmt = (n) => String(num(n)).replace(".", ",");

const ICON_PATHS = {
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.4 3.5 5.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chart: '<path d="M4 20V11M10 20V4M16 20v-7M21.5 20h-19"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  receipt: '<path d="M6 2.5h12v19l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  wa: '<path d="M3.5 20.5l1.4-4.3A8.5 8.5 0 1 1 8 19.3z"/><path d="M9.2 8.2c.2 3.2 3.4 6.4 6.6 6.6l.9-1.6-2-1-1 .9c-1.2-.5-2.3-1.6-2.8-2.8l.9-1-1-2z"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M4 3h16"/>',
  pin: '<path d="M12 21s-7-6.3-7-11.5a7 7 0 0 1 14 0C19 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  device: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M9 7h6M9 10.5h6"/><circle cx="12" cy="16" r="1.8"/>',
  doc: '<path d="M6 2.5h8l4 4v15H6z"/><path d="M14 2.5v4h4M9 12h6M9 16h6"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><path d="M7 14h10v7H7z"/>',
  install: '<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7v7M9 11l3 3 3-3"/>',
};
const icon = (n) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[n] || ""}</svg>`;

// ===================================================================== Durum
const S = { products: [], customers: [], sales: [], templates: [], settings: {}, devices: [], device_assignments: [], documents: [] };
let salesByCustomer = new Map();

function reindex() {
  salesByCustomer = new Map();
  for (const s of S.sales) {
    if (!salesByCustomer.has(s.customer_id)) salesByCustomer.set(s.customer_id, []);
    salesByCustomer.get(s.customer_id).push(s);
  }
  for (const list of salesByCustomer.values())
    list.sort((a, b) => (b.sale_date || "").localeCompare(a.sale_date || "") || (b.created_at || "").localeCompare(a.created_at || ""));
}
const salesOf = (cid) => salesByCustomer.get(cid) || [];
const getC = (id) => S.customers.find((c) => c.id === id);
const getP = (id) => S.products.find((p) => p.id === id);
const getSale = (id) => S.sales.find((s) => s.id === id);
const setting = (k, d) => (S.settings[k] ?? d);
const remindDays = () => clamp(Math.round(num(setting("remind_days", 3))), 0, 60);
const activeCustomers = () => S.customers.filter((c) => c.status === "aktif" || !c.status);
const icuCustomers = () => S.customers.filter((c) => c.status === "yogun_bakim");
const byName = (a, b) => trSort(a.full_name || "", b.full_name || "");

async function loadAll() {
  const [products, customers, sales, templates, settings, devices, device_assignments, documents] = await Promise.all(
    ["products", "customers", "sales", "templates", "settings", "devices", "device_assignments", "documents"].map((t) => DB.all(t))
  );
  Object.assign(S, { products, customers, sales, templates, devices, device_assignments, documents });
  S.settings = Object.fromEntries(settings.map((r) => [r.key, r.value]));
  reindex();
}

async function saveRow(table, row, id) {
  const r = id ? await DB.update(table, id, row) : await DB.insert(table, { id: uid(), ...row });
  const i = S[table].findIndex((x) => x.id === r.id);
  if (i >= 0) S[table][i] = r;
  else S[table].push(r);
  if (table === "sales") reindex();
  return r;
}
async function deleteRow(table, id) {
  await DB.remove(table, id);
  S[table] = S[table].filter((x) => x.id !== id);
  if (table === "customers") {
    S.sales = S.sales.filter((s) => s.customer_id !== id);
    S.device_assignments = S.device_assignments.filter((a) => a.customer_id !== id);
    S.documents.forEach((d) => d.customer_id === id && (d.customer_id = null));
  }
  if (table === "devices") {
    S.device_assignments = S.device_assignments.filter((a) => a.device_id !== id);
    S.documents.forEach((d) => d.device_id === id && (d.device_id = null));
  }
  reindex();
}

// Hastanın bir sonraki yenileme bilgisi: en son "yenileme tarihi" olan satış
function dueInfo(c) {
  const s = salesOf(c.id).find((x) => x.next_due);
  if (!s) return { sale: null, due: null, days: null, state: "none", pct: 0 };
  const days = diff(s.next_due, today());
  const period = Math.max(1, diff(s.next_due, s.sale_date));
  const pct = clamp(((period - days) / period) * 100, 0, 100);
  const state = days < 0 ? "late" : days === 0 ? "today" : days <= remindDays() ? "soon" : "ok";
  return { sale: s, due: s.next_due, days, state, pct, period };
}
function whenText(i) {
  if (!i.due) return "Yenileme tarihi yok";
  if (i.days < 0) return `${-i.days} gün gecikti`;
  if (i.days === 0) return "Bugün";
  if (i.days === 1) return "Yarın";
  return `${i.days} gün kaldı`;
}
function refillHTML(i, big = false) {
  return `<div class="refill ${i.state}${big ? " big" : ""}">
    <div class="refill-top"><span class="when">${esc(whenText(i))}</span><span class="date">${i.due ? fmtDate(i.due) : ""}</span></div>
    <div class="refill-bar" role="img" aria-label="Yenileme süresinin %${Math.round(i.pct)} kadarı doldu"><i style="width:${i.pct.toFixed(1)}%"></i></div>
  </div>`;
}
function customerProductName(c, i) {
  return i?.sale?.product_name || getP(c.product_id)?.name || "";
}
const PASSIVE_REASONS = { vefat: "Vefat", birakti: "Cihazı bıraktı", diger: "Diğer" };
const STATUS_LABELS = { aktif: "Aktif", yogun_bakim: "Yoğun bakımda", pasif: "Pasif" };
function statusBadge(c) {
  if (c.status === "yogun_bakim") return `<span class="badge icu">Yoğun bakımda</span>`;
  if (c.status !== "pasif") return "";
  return `<span class="badge dark">Pasif · ${esc(PASSIVE_REASONS[c.passive_reason] || "Diğer")}</span>`;
}
function statusText(c) {
  if (c.status === "pasif") return `Pasif (${PASSIVE_REASONS[c.passive_reason] || "Diğer"})`;
  return STATUS_LABELS[c.status] || "Aktif";
}

// ===================================================================== Arayüz araçları
let toastTimer;
function toast(msg, err = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast show" + (err ? " err" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = "toast"), err ? 4500 : 2600);
}

let modalCloseHook = null;
function openModal(title, body, foot, onSubmit) {
  const m = $("#modal");
  modalCloseHook = null;
  if (m.open) m.close();
  m.innerHTML = `<form class="modal-form" novalidate>
    <div class="modal-head"><h2>${esc(title)}</h2>
      <button type="button" class="btn btn-ghost icon-btn" data-close aria-label="Kapat">${icon("x")}</button></div>
    <div class="modal-body">${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ""}
  </form>`;
  const f = m.querySelector("form");
  m.querySelectorAll("[data-close]").forEach((b) => (b.onclick = closeModal));
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    if (!onSubmit) return closeModal();
    const btn = e.submitter;
    try {
      if (btn) btn.disabled = true;
      const r = await onSubmit(new FormData(f), f, btn);
      if (r !== false) {
        closeModal();
        if (typeof r === "function") r();
      }
    } catch (err) {
      console.error(err);
      toast(err.message || "İşlem tamamlanamadı.", true);
    } finally {
      if (btn) btn.disabled = false;
    }
  });
  m.showModal();
  const first = f.querySelector(".modal-body input:not([type=hidden]):not([readonly]), .modal-body select, .modal-body textarea");
  if (first && window.matchMedia("(min-width: 861px)").matches) first.focus();
  return f;
}
function closeModal() {
  const m = $("#modal");
  const hook = modalCloseHook;
  modalCloseHook = null;
  if (m.open) m.close();
  hook?.();
}
function confirmBox(title, text, okLabel = "Onayla", danger = false) {
  return new Promise((resolve) => {
    let done = false;
    openModal(
      title,
      `<p style="margin:0">${text}</p>`,
      `<button type="button" class="btn" data-close>Vazgeç</button>
       <button class="btn btn-primary" ${danger ? 'style="background:var(--late);border-color:var(--late)"' : ""}>${esc(okLabel)}</button>`,
      async () => {
        done = true;
        resolve(true);
      }
    );
    modalCloseHook = () => !done && resolve(false);
  });
}

const opt = (v, label, sel) => `<option value="${esc(v)}"${String(v) === String(sel ?? "") ? " selected" : ""}>${esc(label)}</option>`;

// ===================================================================== WhatsApp
function waPhone(p) {
  let d = String(p || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "90" + d.slice(1);
  else if (d.length === 10) d = "90" + d;
  return d;
}
function fillTemplate(body, c, i, extra = {}) {
  const sale = extra.sale || i?.sale;
  const map = {
    ad_soyad: c.full_name || "",
    ad: (c.full_name || "").split(" ")[0],
    urun: sale?.product_name || getP(c.product_id)?.name || "",
    tarih: fmtDateNum(i?.due || sale?.next_due),
    sonraki_tarih: fmtDateNum(sale?.next_due),
    kalan_gun: i?.days ?? "",
    yakini: c.relative_name || "",
    tutar: sale ? money(sale.total) : "",
    firma: setting("company_name", "Vitax Medikal"),
    firma_tel: setting("company_phone", ""),
  };
  return body.replace(/\{(\w+)\}/g, (m, k) => (k in map ? String(map[k]) : m)).replace(/ · \s*$/gm, "").trim();
}
function pickTemplate(kind) {
  const find = (word) => S.templates.find((t) => t.name.toLocaleLowerCase("tr").includes(word));
  return (
    (kind === "late" && find("gecik")) ||
    (kind === "relative" && find("yakın")) ||
    (kind === "thanks" && find("teşekkür")) ||
    find("hatırlat") ||
    S.templates[0]
  );
}

function waDialog(cid, opts = {}) {
  const c = getC(cid);
  if (!c) return;
  const i = dueInfo(c);
  const sale = opts.saleId ? getSale(opts.saleId) : i.sale;
  const recips = [];
  if (c.phone) recips.push(["hasta", `${c.full_name} · ${c.phone}`]);
  if (c.relative_phone) recips.push(["yakini", `${c.relative_name || "Yakını"}${c.relative_relation ? ` (${c.relative_relation})` : ""} · ${c.relative_phone}`]);
  if (!recips.length) {
    toast("Bu hasta için kayıtlı telefon yok. Önce telefon ekleyin.", true);
    return;
  }
  if (!S.templates.length) {
    toast("Mesaj şablonu yok. Ayarlar'dan şablon ekleyin.", true);
    return;
  }
  let to = opts.to && recips.some((r) => r[0] === opts.to) ? opts.to : recips[0][0];
  const kind = opts.kind || (to === "yakini" ? "relative" : i.state === "late" ? "late" : "remind");
  const tpl = pickTemplate(kind);
  const canMark = !!sale?.next_due;
  const f = openModal(
    "WhatsApp mesajı",
    `<div class="form-grid">
      <label class="field"><span>Kime</span><select name="to">${recips.map(([v, l]) => opt(v, l, to)).join("")}</select></label>
      <label class="field"><span>Şablon</span><select name="tpl">${S.templates.map((t) => opt(t.id, t.name, tpl?.id)).join("")}</select></label>
      <label class="field"><span>Mesaj</span><textarea name="text" rows="7"></textarea></label>
      ${canMark ? `<label class="check"><input type="checkbox" name="mark" ${opts.kind === "thanks" ? "" : "checked"}> Hatırlatma gönderildi olarak işaretle</label>` : ""}
      <p class="hint">Mesajı burada düzenleyebilirsiniz. Gönder'e basınca WhatsApp açılır, mesaj hazır gelir.</p>
    </div>`,
    `<button type="button" class="btn left" data-copy>Kopyala</button>
     <button class="btn btn-wa">${icon("wa")} WhatsApp'ta aç</button>`,
    async (fd) => {
      const phone = waPhone(fd.get("to") === "yakini" ? c.relative_phone : c.phone);
      window.open(`https://wa.me/${phone}?text=${encodeURIComponent(fd.get("text"))}`, "_blank", "noopener");
      if (canMark && fd.get("mark")) {
        await saveRow("sales", { reminded_at: new Date().toISOString() }, sale.id);
        render();
      }
    }
  );
  const fill = () => {
    const t = S.templates.find((x) => x.id === f.elements.tpl.value);
    f.elements.text.value = t ? fillTemplate(t.body, c, i, { sale }) : "";
  };
  f.elements.to.onchange = () => {
    if (f.elements.to.value === "yakini") {
      const t = pickTemplate("relative");
      if (t) f.elements.tpl.value = t.id;
    }
    fill();
  };
  f.elements.tpl.onchange = fill;
  fill();
  $("[data-copy]", f).onclick = async () => {
    try {
      await navigator.clipboard.writeText(f.elements.text.value);
      toast("Mesaj kopyalandı.");
    } catch {
      toast("Kopyalanamadı, metni elle seçin.", true);
    }
  };
}

// ===================================================================== Formlar
function tcValid(t) {
  if (!/^[1-9]\d{10}$/.test(t)) return false;
  const d = t.split("").map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  if ((((odd * 7 - even) % 10) + 10) % 10 !== d[9]) return false;
  return d.slice(0, 10).reduce((x, y) => x + y, 0) % 10 === d[10];
}
const tcInput = (name, value) =>
  `<input name="${name}" inputmode="numeric" maxlength="11" pattern="\\d{11}" autocomplete="off" value="${esc(value)}" placeholder="11 haneli">`;
function wireTc(f, name, ownId) {
  const el = f.elements[name];
  const check = () => {
    const v = el.value.replace(/\D/g, "");
    if (v !== el.value) el.value = v;
    let msg = "";
    if (v && !tcValid(v)) msg = "TC kimlik numarası geçersiz. 11 haneyi kontrol edin.";
    else if (v && name === "tc_no") {
      const other = S.customers.find((c) => c.tc_no === v && c.id !== ownId);
      if (other) msg = `Bu TC kimlik numarası ${other.full_name} adına zaten kayıtlı.`;
    }
    el.setCustomValidity(msg);
  };
  el.addEventListener("input", check);
  check();
}

function customerForm(id) {
  const c = id ? getC(id) : {};
  const foods = S.products.filter((p) => p.type !== "cihaz" && (p.active || p.id === c.product_id)).sort((a, b) => trSort(a.name, b.name));
  const f = openModal(
    id ? "Hastayı düzenle" : "Yeni hasta",
    `<div class="form-grid">
      <div class="grid-2">
        <label class="field"><span>Ad soyad *</span><input name="full_name" required value="${esc(c.full_name)}" autocomplete="off"></label>
        <label class="field"><span>TC kimlik no</span>${tcInput("tc_no", c.tc_no)}</label>
      </div>
      <div class="grid-2">
        <label class="field"><span>Telefon</span><input name="phone" type="tel" inputmode="tel" value="${esc(c.phone)}" placeholder="05xx xxx xx xx"></label>
        <label class="field"><span>Kayıt tarihi</span><input name="created" type="date" value="${esc((c.created_at || new Date().toISOString()).slice(0, 10))}"></label>
      </div>
      <label class="field"><span>Adres</span><textarea name="address" rows="2" style="min-height:70px">${esc(c.address)}</textarea></label>
      <fieldset class="fieldset"><legend>Hasta yakını</legend>
        <div class="grid-2">
          <label class="field"><span>Ad soyad</span><input name="relative_name" value="${esc(c.relative_name)}"></label>
          <label class="field"><span>TC kimlik no</span>${tcInput("relative_tc_no", c.relative_tc_no)}</label>
          <label class="field"><span>Telefon</span><input name="relative_phone" type="tel" inputmode="tel" value="${esc(c.relative_phone)}"></label>
          <label class="field"><span>Yakınlığı</span><input name="relative_relation" value="${esc(c.relative_relation)}" placeholder="Oğlu, kızı, eşi…" list="relations"></label>
        </div>
        <datalist id="relations"><option>Oğlu</option><option>Kızı</option><option>Eşi</option><option>Gelini</option><option>Damadı</option><option>Torunu</option><option>Kardeşi</option><option>Bakıcısı</option></datalist>
      </fieldset>
      <fieldset class="fieldset"><legend>Periyodik ürün</legend>
        <div class="grid-2">
          <label class="field"><span>Kullandığı ürün</span><select name="product_id"><option value="">Yok</option>${foods.map((p) => opt(p.id, p.name, c.product_id)).join("")}</select></label>
          <label class="field"><span>Hastaya özel periyot (gün)</span><input name="period_days" type="number" min="1" inputmode="numeric" value="${esc(c.period_days ?? "")}" placeholder="Boşsa ürünün periyodu"></label>
        </div>
        <p class="hint" style="margin:0">Seri numaralı cihazları hasta kaydettikten sonra hasta sayfasındaki <b>Cihaz tanımla</b> ile verin.</p>
      </fieldset>
      <label class="field"><span>Notlar</span><textarea name="notes" rows="3" style="min-height:80px">${esc(c.notes)}</textarea></label>
      ${id ? "" : `<label class="check"><input type="checkbox" name="first_sale" checked> Kaydettikten sonra ilk satışı gir</label>`}
    </div>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">${id ? "Kaydet" : "Hastayı ekle"}</button>`,
    async (fd) => {
      const row = {
        full_name: fd.get("full_name").trim(),
        tc_no: fd.get("tc_no").trim() || null,
        phone: fd.get("phone").trim(),
        address: fd.get("address").trim(),
        relative_name: fd.get("relative_name").trim(),
        relative_tc_no: fd.get("relative_tc_no").trim() || null,
        relative_phone: fd.get("relative_phone").trim(),
        relative_relation: fd.get("relative_relation").trim(),
        product_id: fd.get("product_id") || null,
        period_days: fd.get("period_days") ? Math.round(num(fd.get("period_days"))) : null,
        notes: fd.get("notes").trim(),
      };
      if (fd.get("created")) row.created_at = new Date(parse(fd.get("created")).getTime() + 12 * 36e5).toISOString();
      if (!id) row.status = "aktif";
      const saved = await saveRow("customers", row, id);
      toast(id ? "Hasta güncellendi." : "Hasta eklendi.");
      if (!id) location.hash = `#/hasta/${saved.id}`;
      render();
      if (!id && fd.get("first_sale")) return () => saleForm(null, saved.id);
    }
  );
  wireTc(f, "tc_no", id);
  wireTc(f, "relative_tc_no", id);
}

function saleForm(saleId, customerId) {
  const sale = saleId ? getSale(saleId) : null;
  const cid = sale?.customer_id || customerId || "";
  const customers = S.customers.filter((c) => c.status !== "pasif" || c.id === cid).sort(byName);
  if (!customers.length) {
    toast("Önce bir hasta ekleyin.");
    return customerForm();
  }
  if (!S.products.length) {
    toast("Önce Ürünler sayfasından ürün ekleyin.");
    location.hash = "#/urunler";
    return;
  }
  const c0 = getC(cid);
  const products = S.products.filter((p) => p.active || p.id === sale?.product_id).sort((a, b) => trSort(a.name, b.name));
  const pid = sale ? sale.product_id : c0?.product_id || "";
  const p0 = getP(pid);
  const qty = sale ? sale.quantity : 1;
  const price = sale ? sale.unit_price : p0?.price ?? "";
  const date = sale?.sale_date || today();
  const basePeriod0 = p0 && p0.type !== "cihaz" ? num(c0?.period_days) || num(p0.period_days) || "" : "";
  const period = sale ? (sale.next_due ? diff(sale.next_due, sale.sale_date) : "") : basePeriod0 ? Math.round(basePeriod0 * qty) : "";
  const due = sale ? sale.next_due || "" : period ? addDays(date, period) : "";
  const methods = ["Nakit", "Kredi kartı", "Havale / EFT", "Diğer"];

  const f = openModal(
    sale ? "Satışı düzenle" : "Satış gir",
    `<div class="form-grid">
      <label class="field"><span>Hasta *</span><select name="customer_id" required><option value="">Seçin…</option>${customers.map((c) => opt(c.id, c.full_name, cid)).join("")}</select></label>
      <label class="field"><span>Ürün *</span><select name="product_id" required><option value="">Seçin…</option>${products.map((p) => opt(p.id, p.name, pid)).join("")}</select></label>
      <div class="grid-3">
        <label class="field"><span>Adet</span><input name="quantity" type="number" min="0.01" step="any" inputmode="decimal" required value="${esc(qty)}"></label>
        <label class="field"><span>Birim fiyat (₺)</span><input name="unit_price" type="number" min="0" step="any" inputmode="decimal" value="${esc(price)}"></label>
        <label class="field"><span>Toplam (₺)</span><input name="total" type="number" min="0" step="any" inputmode="decimal" value="${esc(sale ? sale.total : num(price) * num(qty) || "")}"></label>
      </div>
      <div class="grid-3">
        <label class="field"><span>Satış tarihi</span><input name="sale_date" type="date" required value="${esc(date)}"></label>
        <label class="field"><span>Kaç gün yeter</span><input name="period" type="number" min="1" inputmode="numeric" value="${esc(period)}" placeholder="Hatırlatma yok"></label>
        <label class="field"><span>Sonraki yenileme</span><input name="next_due" type="date" value="${esc(due)}"></label>
      </div>
      <p class="hint" data-hint></p>
      <div class="grid-2">
        <label class="field"><span>Ödeme</span><select name="paid">${opt("1", "Ödendi", sale ? (sale.paid ? "1" : "0") : "1")}${opt("0", "Ödenmedi (veresiye)", sale ? (sale.paid ? "1" : "0") : "1")}</select></label>
        <label class="field"><span>Ödeme yöntemi</span><select name="payment_method">${methods.map((m) => opt(m, m, sale?.payment_method || "Nakit")).join("")}</select></label>
      </div>
      <label class="field"><span>Not</span><input name="note" value="${esc(sale?.note)}"></label>
      ${sale ? "" : `<label class="check"><input type="checkbox" name="thanks"> Kaydettikten sonra WhatsApp teşekkür mesajı hazırla</label>`}
    </div>`,
    `${sale ? `<button type="button" class="btn btn-danger left" data-del>Sil</button>` : ""}
     <button type="button" class="btn" data-close>Vazgeç</button>
     <button class="btn btn-primary">${sale ? "Kaydet" : "Satışı kaydet"}</button>`,
    async (fd) => {
      const p = getP(fd.get("product_id"));
      const next = fd.get("next_due") || null;
      const row = {
        customer_id: fd.get("customer_id"),
        product_id: p?.id || null,
        product_name: p?.name || sale?.product_name || "",
        quantity: num(fd.get("quantity")),
        unit_price: num(fd.get("unit_price")),
        total: num(fd.get("total")),
        sale_date: fd.get("sale_date"),
        next_due: next,
        paid: fd.get("paid") === "1",
        payment_method: fd.get("payment_method"),
        note: fd.get("note").trim(),
      };
      if (sale && sale.next_due !== next) row.reminded_at = null;
      const saved = await saveRow("sales", row, sale?.id);
      toast(sale ? "Satış güncellendi." : "Satış kaydedildi.");
      render();
      if (fd.get("thanks")) return () => waDialog(saved.customer_id, { saleId: saved.id, kind: "thanks" });
    }
  );

  const el = (n) => f.elements[n];
  const hint = $("[data-hint]", f);
  const basePeriod = () => {
    const p = getP(el("product_id").value);
    if (!p || p.type === "cihaz") return 0;
    return num(getC(el("customer_id").value)?.period_days) || num(p.period_days) || 0;
  };
  const updateHint = () => {
    const b = basePeriod();
    const p = getP(el("product_id").value);
    const parts = [];
    if (b) parts.push(`1 adet ${b} gün yetiyor.`);
    else if (p?.type === "cihaz") parts.push("Cihaz satışında yenileme hatırlatması kurulmaz.");
    if (el("next_due").value)
      parts.push(`Hasta ${fmtDate(addDays(el("next_due").value, -remindDays()))} tarihinden itibaren hatırlatılacaklar listesinde görünür.`);
    hint.textContent = parts.join(" ");
  };
  const setDue = () => {
    const per = Math.round(num(el("period").value));
    el("next_due").value = per > 0 && el("sale_date").value ? addDays(el("sale_date").value, per) : "";
  };
  const setPeriod = () => {
    const b = basePeriod();
    el("period").value = b ? Math.round(b * (num(el("quantity").value) || 1)) : "";
    setDue();
  };
  const setTotal = () => {
    el("total").value = Math.round(num(el("unit_price").value) * num(el("quantity").value) * 100) / 100;
  };
  el("customer_id").addEventListener("change", () => {
    const c = getC(el("customer_id").value);
    if (!sale && c?.product_id && getP(c.product_id)) {
      el("product_id").value = c.product_id;
      el("unit_price").value = getP(c.product_id).price;
      setTotal();
    }
    setPeriod();
    updateHint();
  });
  el("product_id").addEventListener("change", () => {
    const p = getP(el("product_id").value);
    if (p) el("unit_price").value = p.price;
    setTotal();
    setPeriod();
    updateHint();
  });
  el("quantity").addEventListener("input", () => {
    setTotal();
    setPeriod();
    updateHint();
  });
  el("unit_price").addEventListener("input", setTotal);
  el("sale_date").addEventListener("change", () => {
    setDue();
    updateHint();
  });
  el("period").addEventListener("input", () => {
    setDue();
    updateHint();
  });
  el("next_due").addEventListener("change", () => {
    if (el("next_due").value && el("sale_date").value) el("period").value = diff(el("next_due").value, el("sale_date").value);
    updateHint();
  });
  updateHint();
  const del = $("[data-del]", f);
  if (del)
    del.onclick = async () => {
      if (await confirmBox("Satışı sil", "Bu satış kaydı kalıcı olarak silinecek.", "Satışı sil", true)) {
        await deleteRow("sales", sale.id);
        toast("Satış silindi.");
        render();
      }
    };
}

function postponeForm(saleId) {
  const s = getSale(saleId);
  if (!s) return;
  const c = getC(s.customer_id);
  const base = s.next_due && s.next_due > today() ? s.next_due : today();
  openModal(
    "Yenileme tarihini ertele",
    `<p class="muted" style="margin-top:0">${esc(c?.full_name)} · şu anki tarih <b>${fmtDate(s.next_due)}</b></p>
     <div class="seg" style="margin-bottom:14px">
       ${[1, 3, 7, 15].map((n) => `<button type="button" class="chip" data-add="${n}">+${n} gün</button>`).join("")}
     </div>
     <label class="field"><span>Yeni yenileme tarihi</span><input name="d" type="date" required value="${esc(addDays(base, 3))}"></label>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Ertele</button>`,
    async (fd) => {
      await saveRow("sales", { next_due: fd.get("d"), reminded_at: null }, s.id);
      toast(`Yenileme ${fmtDate(fd.get("d"))} tarihine ertelendi.`);
      render();
    }
  );
  $("#modal").querySelectorAll("[data-add]").forEach((b) => {
    b.onclick = () => ($("#modal").querySelector("[name=d]").value = addDays(base, b.dataset.add));
  });
}

function passiveForm(cid) {
  const c = getC(cid);
  openModal(
    "Pasif hasta yap",
    `<div class="form-grid">
      <p class="muted" style="margin:0">${esc(c.full_name)} hatırlatma listelerinden çıkar. Satış geçmişi silinmez, istediğinizde yeniden aktif yapabilirsiniz.</p>
      <label class="field"><span>Neden</span><select name="reason">${Object.entries(PASSIVE_REASONS).map(([k, v]) => opt(k, v, "vefat")).join("")}</select></label>
      <label class="field"><span>Tarih</span><input name="date" type="date" value="${today()}"></label>
      <label class="field"><span>Not</span><input name="note" placeholder="İsteğe bağlı"></label>
    </div>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Pasif yap</button>`,
    async (fd) => {
      const note = fd.get("note").trim();
      await saveRow(
        "customers",
        {
          status: "pasif",
          passive_reason: fd.get("reason"),
          passive_date: fd.get("date") || today(),
          notes: note ? [c.notes, `${fmtDateNum(today())}: ${note}`].filter(Boolean).join("\n") : c.notes,
        },
        cid
      );
      toast("Hasta pasif yapıldı.");
      render();
    }
  );
}

function icuForm(cid) {
  const c = getC(cid);
  openModal(
    "Yoğun bakıma al",
    `<div class="form-grid">
      <p class="muted" style="margin:0">${esc(c.full_name)} yoğun bakımdayken yenileme hatırlatmalarında görünmez. Taburcu olunca <b>Aktif yap</b> demeniz yeterli.</p>
      <div class="grid-2">
        <label class="field"><span>Yatış tarihi</span><input name="date" type="date" value="${today()}"></label>
        <label class="field"><span>Hastane / not</span><input name="note" placeholder="Örn. Şehir Hastanesi"></label>
      </div>
    </div>`,
    `<button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Yoğun bakıma al</button>`,
    async (fd) => {
      await saveRow("customers", { status: "yogun_bakim", icu_date: fd.get("date") || today(), icu_note: fd.get("note").trim() || null }, cid);
      toast("Hasta yoğun bakımda olarak işaretlendi.");
      render();
    }
  );
}

function productForm(id) {
  const p = id ? getP(id) : { type: "beslenme", active: true };
  const f = openModal(
    id ? "Ürünü düzenle" : "Yeni ürün",
    `<div class="form-grid">
      <label class="field"><span>Ürün adı *</span><input name="name" required value="${esc(p.name)}"></label>
      <div class="grid-2">
        <label class="field"><span>Tür</span><select name="type">${opt("beslenme", "Beslenme ürünü (periyodik)", p.type)}${opt("cihaz", "Cihaz", p.type)}${opt("diger", "Sarf / diğer (periyodik)", p.type)}</select></label>
        <label class="field"><span>Satış fiyatı (₺)</span><input name="price" type="number" min="0" step="any" inputmode="decimal" value="${esc(p.price ?? "")}"></label>
      </div>
      <label class="field" data-period><span>1 adet kaç gün yetiyor</span><input name="period_days" type="number" min="1" inputmode="numeric" value="${esc(p.period_days ?? "")}" placeholder="Örn. 15"></label>
      <label class="check"><input type="checkbox" name="active" ${p.active !== false ? "checked" : ""}> Satışta (listelerde görünsün)</label>
    </div>`,
    `${id ? `<button type="button" class="btn btn-danger left" data-del>Sil</button>` : ""}
     <button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">${id ? "Kaydet" : "Ürünü ekle"}</button>`,
    async (fd) => {
      await saveRow(
        "products",
        {
          name: fd.get("name").trim(),
          type: fd.get("type"),
          price: num(fd.get("price")),
          period_days: fd.get("type") !== "cihaz" && fd.get("period_days") ? Math.round(num(fd.get("period_days"))) : null,
          active: !!fd.get("active"),
        },
        id
      );
      toast(id ? "Ürün güncellendi." : "Ürün eklendi.");
      render();
    }
  );
  const sync = () => ($("[data-period]", f).hidden = f.elements.type.value === "cihaz");
  f.elements.type.onchange = sync;
  sync();
  const del = $("[data-del]", f);
  if (del)
    del.onclick = async () => {
      const used = S.sales.some((s) => s.product_id === id) || S.customers.some((c) => c.product_id === id || c.device_id === id);
      const msg = used
        ? "Bu ürün satışlarda veya hastalarda kullanılıyor. Silmek yerine “Satışta” işaretini kaldırmanız önerilir. Yine de silinsin mi?"
        : "Bu ürün kalıcı olarak silinecek.";
      if (await confirmBox("Ürünü sil", esc(msg), "Ürünü sil", true)) {
        await deleteRow("products", id);
        S.customers.forEach((c) => {
          if (c.product_id === id) c.product_id = null;
          if (c.device_id === id) c.device_id = null;
        });
        S.sales.forEach((s) => s.product_id === id && (s.product_id = null));
        toast("Ürün silindi.");
        render();
      }
    };
}

function templateForm(id) {
  const t = id ? S.templates.find((x) => x.id === id) : {};
  const f = openModal(
    id ? "Şablonu düzenle" : "Yeni mesaj şablonu",
    `<div class="form-grid">
      <label class="field"><span>Şablon adı *</span><input name="name" required value="${esc(t.name)}"></label>
      <label class="field"><span>Mesaj *</span><textarea name="body" rows="7" required>${esc(t.body)}</textarea></label>
      <div class="hint">Eklenebilecek alanlar (tıklayın):
        <div class="seg" style="margin-top:8px">${["ad_soyad", "ad", "urun", "tarih", "kalan_gun", "sonraki_tarih", "yakini", "tutar", "firma", "firma_tel"]
          .map((k) => `<button type="button" class="chip" data-ins="{${k}}">{${k}}</button>`)
          .join("")}</div>
      </div>
    </div>`,
    `${id ? `<button type="button" class="btn btn-danger left" data-del>Sil</button>` : ""}
     <button type="button" class="btn" data-close>Vazgeç</button><button class="btn btn-primary">Kaydet</button>`,
    async (fd) => {
      await saveRow("templates", { name: fd.get("name").trim(), body: fd.get("body") }, id);
      toast("Şablon kaydedildi.");
      render();
    }
  );
  f.querySelectorAll("[data-ins]").forEach((b) => {
    b.onclick = () => {
      const ta = f.elements.body;
      const s = ta.selectionStart ?? ta.value.length;
      ta.value = ta.value.slice(0, s) + b.dataset.ins + ta.value.slice(ta.selectionEnd ?? s);
      ta.focus();
      ta.selectionStart = ta.selectionEnd = s + b.dataset.ins.length;
    };
  });
  const del = $("[data-del]", f);
  if (del)
    del.onclick = async () => {
      if (await confirmBox("Şablonu sil", "Bu mesaj şablonu silinecek.", "Şablonu sil", true)) {
        await deleteRow("templates", id);
        toast("Şablon silindi.");
        render();
      }
    };
}

// ===================================================================== Görünümler
const NAV = [
  { r: "bugun", label: "Bugün", icon: "calendar" },
  { r: "hastalar", label: "Hastalar", icon: "users" },
  { r: "satislar", label: "Satışlar", icon: "receipt" },
  { r: "cihazlar", label: "Cihazlar", icon: "device" },
  { r: "tutanaklar", label: "Tutanaklar", icon: "doc" },
  { r: "urunler", label: "Ürünler", icon: "box" },
  { r: "raporlar", label: "Raporlar", icon: "chart" },
  { r: "ayarlar", label: "Ayarlar", icon: "gear" },
];

function route() {
  const [r = "bugun", id] = location.hash.replace(/^#\/?/, "").split("/");
  return { r: r || "bugun", id };
}

function attentionCount() {
  return activeCustomers().filter((c) => {
    const i = dueInfo(c);
    return i.due && i.days <= 0 && !i.sale.reminded_at;
  }).length;
}

function renderNav() {
  const { r } = route();
  const cur = { hasta: "hastalar", cihaz: "cihazlar" }[r] || r;
  const n = attentionCount();
  const badge = n ? `<span class="count">${n}</span>` : "";
  $("#sideNav").innerHTML = NAV.map(
    (x) => `<a href="#/${x.r}" class="${cur === x.r ? "active" : ""}">${icon(x.icon)}<span>${x.label}</span>${x.r === "bugun" ? badge : ""}</a>`
  ).join("");
  const tab = (x) => `<a href="#/${x.r}" class="${cur === x.r ? "active" : ""}">${icon(x.icon)}<span>${x.label}</span>${x.r === "bugun" ? badge : ""}</a>`;
  const TAB_ROUTES = ["bugun", "hastalar", "tutanaklar"];
  const moreActive = !TAB_ROUTES.includes(cur);
  const navOf = (r) => NAV.find((x) => x.r === r);
  $("#tabBar").innerHTML = `${tab(navOf("bugun"))}${tab(navOf("hastalar"))}
    <button class="plus" data-action="new-sale" aria-label="Satış gir"><span class="circle">${icon("plus")}</span></button>
    ${tab(navOf("tutanaklar"))}
    <button data-action="more" class="${moreActive ? "active" : ""}">${icon("more")}<span>Diğer</span></button>`;
}

function render() {
  renderNav();
  const { r, id } = route();
  const view = $("#view");
  const views = {
    bugun: viewToday,
    hastalar: viewCustomers,
    hasta: () => viewCustomer(id),
    satislar: viewSales,
    urunler: viewProducts,
    raporlar: viewReports,
    ayarlar: viewSettings,
    ...Object.fromEntries(Object.entries(EXTRA_VIEWS).map(([k, fn]) => [k, () => fn(id)])),
  };
  try {
    view.innerHTML = (views[r] || viewToday)();
    afterRender[r]?.();
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="panel empty"><b>Sayfa açılamadı</b>${esc(e.message)}</div>`;
  }
}
const afterRender = {};
const EXTRA_VIEWS = {};   // cihazlar.js, tutanaklar.js gibi dosyalar buraya sayfa ekler
const EXTRA_ACTIONS = {}; // ... ve buraya düğme işlemleri

// ------------------------------------------------------------------ Bugün
let todayFilter = "remind";
let todayDay = null;

function dueRow({ c, i }) {
  const reminded = i.sale?.reminded_at
    ? `<span class="badge ok">Hatırlatıldı · ${fmtDate(i.sale.reminded_at.slice(0, 10))}</span>`
    : "";
  const sub = [customerProductName(c, i), c.phone].filter(Boolean).map(esc).join(" · ");
  return `<div class="row">
    <div class="row-main">
      <a class="row-title" href="#/hasta/${c.id}">${esc(c.full_name)}</a>
      <div class="row-sub">${sub}</div>
      ${reminded ? `<div style="margin-top:6px">${reminded}</div>` : ""}
    </div>
    ${refillHTML(i)}
    <div class="row-actions">
      ${c.phone ? `<button class="btn btn-wa btn-sm" data-action="wa" data-id="${c.id}" data-sale="${i.sale.id}" data-to="hasta">${icon("wa")} Hasta</button>` : ""}
      ${c.relative_phone ? `<button class="btn btn-sm" data-action="wa" data-id="${c.id}" data-sale="${i.sale.id}" data-to="yakini">${icon("wa")} Yakını</button>` : ""}
      <button class="btn btn-sm" data-action="new-sale" data-customer="${c.id}">Satış gir</button>
      <button class="btn btn-sm btn-ghost" data-action="postpone" data-sale="${i.sale.id}">Ertele</button>
    </div>
  </div>`;
}

function viewToday() {
  const t = today();
  const now = new Date();
  const rd = remindDays();
  const all = activeCustomers()
    .map((c) => ({ c, i: dueInfo(c) }))
    .filter((x) => x.i.due)
    .sort((a, b) => a.i.days - b.i.days || byName(a.c, b.c));
  const late = all.filter((x) => x.i.days < 0);
  const groups = {
    remind: all.filter((x) => x.i.days <= rd),
    late,
    today: all.filter((x) => x.i.days === 0),
    week: all.filter((x) => x.i.days >= 0 && x.i.days <= 7),
    month: all.filter((x) => x.i.days >= 0 && x.i.days <= 30),
  };
  const labels = { remind: "Hatırlatılacak", late: "Gecikmiş", today: "Bugün", week: "7 gün", month: "30 gün" };

  // 14 günlük şerit
  const byDay = {};
  all.forEach((x) => (byDay[x.i.due] = (byDay[x.i.due] || 0) + 1));
  let strip = "";
  if (late.length)
    strip += `<button class="strip-day is-late${todayDay === "late" ? " is-selected" : ""}" data-action="day" data-day="late" aria-label="Gecikmiş ${late.length} hasta">
      <span class="dow">Gecikti</span><span class="dnum">${late.length}</span><span class="dots"></span></button>`;
  for (let k = 0; k < 14; k++) {
    const d = addDays(t, k);
    const dd = parse(d);
    const n = byDay[d] || 0;
    const cls = ["strip-day", k === 0 && "is-today", todayDay === d && "is-selected", !n && "is-empty"].filter(Boolean).join(" ");
    strip += `<button class="${cls}" data-action="day" data-day="${d}" aria-label="${fmtDate(d)}: ${n} yenileme">
      <span class="dow">${k === 0 ? "Bugün" : DAYS_S[dd.getDay()]}</span><span class="dnum">${dd.getDate()}</span>
      <span class="dots">${"<i class='dot'></i>".repeat(Math.min(n, 6))}</span></button>`;
  }

  let list, title;
  if (todayDay) {
    list = todayDay === "late" ? late : all.filter((x) => x.i.due === todayDay);
    title = todayDay === "late" ? "Gecikmiş yenilemeler" : `${fmtDate(todayDay)} yenilemeleri`;
  } else {
    list = groups[todayFilter];
    title = null;
  }

  const ym = t.slice(0, 7);
  const monthSales = S.sales.filter((s) => (s.sale_date || "").startsWith(ym));
  const unpaid = S.sales.filter((s) => !s.paid).reduce((a, s) => a + num(s.total), 0);

  return `
  <div class="page-head">
    <div><h1>${now.getDate()} ${MONTHS[now.getMonth()]}, ${DAYS[now.getDay()]}</h1>
      <p>${groups.remind.length ? `${groups.remind.length} hastanın yenileme zamanı geldi veya yaklaşıyor.` : "Bugün hatırlatılacak hasta yok."}</p></div>
    <div class="page-actions hide-m"><button class="btn" data-action="new-customer">${icon("plus")} Hasta ekle</button><button class="btn btn-primary" data-action="new-sale">Satış gir</button></div>
  </div>
  <div class="stack">
    <div class="summary">
      <span>Aktif hasta <b>${activeCustomers().length}</b></span>
      ${icuCustomers().length ? `<a href="#/hastalar" data-action="cstatus" data-f="yogun_bakim" class="summary-link">Yoğun bakımda <b>${icuCustomers().length}</b></a>` : ""}
      <span>Bu ay satış <b>${monthSales.length}</b></span>
      <span>Bu ay ciro <b>${money(monthSales.reduce((a, s) => a + num(s.total), 0))}</b></span>
      ${unpaid ? `<span>Tahsil edilecek <b style="color:var(--late)">${money(unpaid)}</b></span>` : ""}
    </div>
    <section class="panel">
      <div class="panel-head"><h2>Önümüzdeki 14 gün</h2>${todayDay ? `<button class="btn btn-sm btn-ghost" data-action="day" data-day="">Seçimi kaldır</button>` : ""}</div>
      <div class="panel-pad" style="padding-top:12px"><div class="strip">${strip}</div></div>
    </section>
    <section class="panel">
      <div class="toolbar">
        ${title ? `<h2>${esc(title)}</h2>` : `<div class="seg" role="tablist">${Object.keys(groups)
          .map((k) => `<button class="chip${k === todayFilter ? " on" : ""}${k === "late" ? " late" : ""}" data-action="tfilter" data-f="${k}">${labels[k]} <b>${groups[k].length}</b></button>`)
          .join("")}</div>`}
      </div>
      <div class="rows">
        ${list.length ? list.map(dueRow).join("") : `<div class="empty"><b>Bu listede hasta yok</b>${todayFilter === "remind" && !todayDay ? `Yenileme tarihi ${rd} gün içinde olan hastalar burada görünür.` : "Başka bir gün veya filtre seçin."}</div>`}
      </div>
    </section>
  </div>`;
}

// ------------------------------------------------------------------ Hastalar
let custQuery = "";
let custStatus = "aktif";
let custSort = "due";

function viewCustomers() {
  const counts = {
    aktif: activeCustomers().length,
    yogun_bakim: icuCustomers().length,
    pasif: S.customers.filter((c) => c.status === "pasif").length,
    tumu: S.customers.length,
  };
  return `
  <div class="page-head">
    <div><h1>Hastalar</h1><p>${counts.aktif} aktif, ${counts.yogun_bakim} yoğun bakımda, ${counts.pasif} pasif hasta</p></div>
    <div class="page-actions"><button class="btn btn-primary" data-action="new-customer">${icon("plus")} Yeni hasta</button></div>
  </div>
  <section class="panel">
    <div class="toolbar">
      <label class="search">${icon("search")}<input type="search" id="custSearch" placeholder="Ad, telefon, adres veya yakını ara" value="${esc(custQuery)}" aria-label="Hasta ara"></label>
      <div class="seg">${[["aktif", "Aktif"], ["yogun_bakim", "Yoğun bakım"], ["pasif", "Pasif"], ["tumu", "Tümü"]]
        .map(([k, l]) => `<button class="chip${custStatus === k ? " on" : ""}" data-action="cstatus" data-f="${k}">${l} <b>${counts[k]}</b></button>`)
        .join("")}</div>
      <select id="custSort" aria-label="Sıralama" style="width:auto">${opt("due", "Yenileme tarihine göre", custSort)}${opt("name", "Ada göre", custSort)}${opt("new", "En yeni kayıt", custSort)}</select>
    </div>
    <div class="rows" id="custRows">${customerRows()}</div>
  </section>`;
}
function customerRows() {
  const q = custQuery.trim().toLocaleLowerCase("tr");
  const qd = q.replace(/\D/g, "");
  let list = S.customers.filter((c) => custStatus === "tumu" || (c.status || "aktif") === custStatus);
  if (q)
    list = list.filter((c) => {
      const hay = [c.full_name, c.address, c.relative_name, c.notes].join(" ").toLocaleLowerCase("tr");
      const phones = [c.phone, c.relative_phone, c.tc_no, c.relative_tc_no].join(" ").replace(/\D/g, "");
      return hay.includes(q) || (qd.length >= 3 && phones.includes(qd));
    });
  const rows = list.map((c) => ({ c, i: dueInfo(c) }));
  if (custSort === "name") rows.sort((a, b) => byName(a.c, b.c));
  else if (custSort === "new") rows.sort((a, b) => (b.c.created_at || "").localeCompare(a.c.created_at || ""));
  else rows.sort((a, b) => (a.i.due ? a.i.days : 1e6) - (b.i.due ? b.i.days : 1e6) || byName(a.c, b.c));
  if (!rows.length)
    return S.customers.length
      ? `<div class="empty"><b>Sonuç yok</b>Aramayı veya filtreyi değiştirin.</div>`
      : `<div class="empty"><b>Henüz hasta yok</b>İlk hastanızı ekleyerek başlayın.<br><button class="btn btn-primary" data-action="new-customer">Hasta ekle</button></div>`;
  return rows
    .map(({ c, i }) => {
      const sub = [c.phone, customerProductName(c, i)].filter(Boolean).map(esc).join(" · ");
      const right =
        c.status === "pasif"
          ? `<div>${statusBadge(c)}<div class="row-sub" style="margin-top:4px">${fmtDate(c.passive_date)}</div></div>`
          : c.status === "yogun_bakim"
            ? `<div>${statusBadge(c)}<div class="row-sub" style="margin-top:4px">${fmtDate(c.icu_date)}${c.icu_note ? " · " + esc(c.icu_note) : ""}</div></div>`
            : refillHTML(i);
      return `<div class="row clickable" data-href="#/hasta/${c.id}">
        <div class="row-main"><a class="row-title" href="#/hasta/${c.id}">${esc(c.full_name)}</a><div class="row-sub">${sub || "&nbsp;"}</div></div>
        ${right}
        <div class="row-actions">
          ${c.status !== "pasif" && (c.phone || c.relative_phone) ? `<button class="btn btn-sm" data-action="wa" data-id="${c.id}" aria-label="WhatsApp mesajı">${icon("wa")}<span class="hide-d">WhatsApp</span></button>` : ""}
          ${c.status !== "pasif" ? `<button class="btn btn-sm" data-action="new-sale" data-customer="${c.id}">Satış gir</button>` : ""}
        </div>
      </div>`;
    })
    .join("");
}
afterRender.hastalar = () => {
  const s = $("#custSearch");
  s.addEventListener("input", () => {
    custQuery = s.value;
    $("#custRows").innerHTML = customerRows();
  });
  $("#custSort").addEventListener("change", (e) => {
    custSort = e.target.value;
    $("#custRows").innerHTML = customerRows();
  });
};

// ------------------------------------------------------------------ Hasta detay
function viewCustomer(id) {
  const c = getC(id);
  if (!c) return `<div class="panel empty"><b>Hasta bulunamadı</b>Silinmiş olabilir.<br><a class="btn" href="#/hastalar">Hastalara dön</a></div>`;
  const i = dueInfo(c);
  const sales = salesOf(c.id);
  const total = sales.reduce((a, s) => a + num(s.total), 0);
  const unpaid = sales.filter((s) => !s.paid).reduce((a, s) => a + num(s.total), 0);
  const passive = c.status === "pasif";
  const icu = c.status === "yogun_bakim";
  const mapUrl = c.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.address)}` : "";
  const info = [
    ["TC kimlik no", c.tc_no ? `<span class="num">${esc(c.tc_no)}</span>` : "–"],
    ["Telefon", c.phone ? `<a href="tel:${esc(c.phone.replace(/\s/g, ""))}">${esc(c.phone)}</a>` : "–"],
    ["Adres", c.address ? `${esc(c.address)}<br><a href="${mapUrl}" target="_blank" rel="noopener" class="small">Haritada aç</a>` : "–"],
    [
      "Yakını",
      c.relative_name || c.relative_phone
        ? `${esc(c.relative_name)}${c.relative_relation ? ` <span class="muted">(${esc(c.relative_relation)})</span>` : ""}${c.relative_tc_no ? `<br><span class="muted small">TC</span> <span class="num">${esc(c.relative_tc_no)}</span>` : ""}${c.relative_phone ? `<br><a href="tel:${esc(c.relative_phone.replace(/\s/g, ""))}">${esc(c.relative_phone)}</a>` : ""}`
        : "–",
    ],
    ["Cihaz", patientDeviceSummary(c)],
    ["Periyodik ürün", esc(getP(c.product_id)?.name || "–")],
    ["Periyot", c.period_days ? `${c.period_days} gün (hastaya özel)` : getP(c.product_id)?.period_days ? `${getP(c.product_id).period_days} gün (ürün)` : "–"],
    ["Kayıt tarihi", fmtDate((c.created_at || "").slice(0, 10))],
    ...(icu ? [["Yoğun bakım", `${fmtDate(c.icu_date)} tarihinden beri${c.icu_note ? " · " + esc(c.icu_note) : ""}`]] : []),
    ...(passive ? [["Pasif", `${esc(PASSIVE_REASONS[c.passive_reason] || "Diğer")} · ${fmtDate(c.passive_date)}`]] : []),
    ...(c.notes ? [["Notlar", esc(c.notes).replace(/\n/g, "<br>")]] : []),
  ];
  return `
  <div class="page-head">
    <div>
      <a href="#/hastalar" class="btn btn-ghost btn-sm" style="margin-left:-10px">${icon("back")} Hastalar</a>
      <div class="detail-title" style="margin-top:6px"><h1>${esc(c.full_name)}</h1>${statusBadge(c)}</div>
    </div>
    <div class="page-actions">
      ${passive ? "" : `<button class="btn btn-primary" data-action="new-sale" data-customer="${c.id}">Satış gir</button>`}
      ${c.phone || c.relative_phone ? `<button class="btn btn-wa" data-action="wa" data-id="${c.id}">${icon("wa")} Mesaj</button>` : ""}
      <button class="btn" data-action="edit-customer" data-id="${c.id}">${icon("edit")} Düzenle</button>
      <button class="btn hide-m" data-action="print-patient" data-id="${c.id}">${icon("download")} PDF</button>
    </div>
  </div>
  <div class="detail">
    <section class="panel panel-pad">
      <dl class="info-list">${info.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:20px">
        ${passive || icu ? `<button class="btn btn-sm" data-action="activate" data-id="${c.id}">${icu ? "Aktif yap (taburcu)" : "Yeniden aktif yap"}</button>` : ""}
        ${!icu && !passive ? `<button class="btn btn-sm" data-action="icu" data-id="${c.id}">Yoğun bakıma al</button>` : ""}
        ${!passive ? `<button class="btn btn-sm" data-action="passive" data-id="${c.id}">Pasif yap</button>` : ""}
        <button class="btn btn-sm btn-danger" data-action="delete-customer" data-id="${c.id}">Hastayı sil</button>
      </div>
    </section>
    <div class="stack">
      <section class="panel">
        ${passive || icu ? `<div class="panel-pad muted">${passive ? "Pasif" : "Yoğun bakımdaki"} hastalar hatırlatma listelerinde görünmez.</div>` : `
        <div class="big-refill">
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center">
            <h2>Sonraki yenileme</h2>
            ${i.sale ? `<div style="display:flex;gap:6px;flex-wrap:wrap">
              ${i.sale.reminded_at ? `<span class="badge ok">Hatırlatıldı · ${fmtDate(i.sale.reminded_at.slice(0, 10))}</span>` : ""}
              <button class="btn btn-sm btn-ghost" data-action="postpone" data-sale="${i.sale.id}">${icon("clock")} Ertele</button></div>` : ""}
          </div>
          ${refillHTML(i, true)}
          ${i.sale ? `<div class="small muted">${esc(i.sale.product_name)} · ${fmtDate(i.sale.sale_date)} tarihli satıştan</div>` : `<div class="small muted">Yenileme tarihi olan bir satış girildiğinde burada görünür.</div>`}
        </div>`}
        <div class="kpis">
          <div><div class="k">Toplam alışveriş</div><div class="v">${money(total)}</div></div>
          <div><div class="k">Satış sayısı</div><div class="v">${sales.length}</div></div>
          <div><div class="k">Ödenmemiş</div><div class="v" style="${unpaid ? "color:var(--late)" : ""}">${money(unpaid)}</div></div>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Satış geçmişi</h2></div>
        ${sales.length ? `<div class="table-wrap" style="margin-top:8px"><table>
          <thead><tr><th>Tarih</th><th>Ürün</th><th class="r">Adet</th><th class="r">Tutar</th><th class="hide-m">Yenileme</th><th></th></tr></thead>
          <tbody>${sales
            .map(
              (s) => `<tr>
              <td class="num" style="white-space:nowrap">${fmtDate(s.sale_date)}</td>
              <td>${esc(s.product_name)}${s.paid ? "" : ` <span class="badge late">Ödenmedi</span>`}${s.note ? `<div class="row-sub">${esc(s.note)}</div>` : ""}</td>
              <td class="r">${qtyFmt(s.quantity)}</td>
              <td class="r">${money(s.total)}</td>
              <td class="hide-m num" style="white-space:nowrap">${s.next_due ? fmtDate(s.next_due) : "–"}</td>
              <td class="r"><button class="btn btn-sm btn-ghost icon-btn" data-action="edit-sale" data-id="${s.id}" aria-label="Satışı düzenle">${icon("edit")}</button></td>
            </tr>`
            )
            .join("")}</tbody></table></div>`
          : `<div class="empty">Bu hastaya henüz satış girilmedi.${passive ? "" : `<br><button class="btn btn-primary" data-action="new-sale" data-customer="${c.id}">İlk satışı gir</button>`}</div>`}
      </section>
      ${patientDevicesSection(c)}
      ${patientDocumentsSection(c)}
    </div>
  </div>`;
}

// ------------------------------------------------------------------ Satışlar
let salesRange = "this_month";
let salesUnpaid = false;
let salesQuery = "";

const RANGES = {
  this_month: "Bu ay",
  last_month: "Geçen ay",
  last_30: "Son 30 gün",
  last_90: "Son 3 ay",
  this_year: "Bu yıl",
  all: "Tüm zamanlar",
};
function rangeDates(k) {
  const t = today();
  const d = parse(t);
  switch (k) {
    case "this_month":
      return [t.slice(0, 8) + "01", t];
    case "last_month": {
      const s = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      const e = new Date(d.getFullYear(), d.getMonth(), 0);
      return [iso(s), iso(e)];
    }
    case "last_30":
      return [addDays(t, -29), t];
    case "last_90":
      return [addDays(t, -89), t];
    case "this_year":
      return [t.slice(0, 4) + "-01-01", t];
    default:
      return ["0000-01-01", "9999-12-31"];
  }
}

function viewSales() {
  return `
  <div class="page-head">
    <div><h1>Satışlar</h1><p>Tüm satış kayıtları</p></div>
    <div class="page-actions">
      <button class="btn" data-action="excel" data-what="sales">${icon("download")} Excel</button>
      <button class="btn btn-primary" data-action="new-sale">Satış gir</button>
    </div>
  </div>
  <section class="panel">
    <div class="toolbar">
      <label class="search">${icon("search")}<input type="search" id="salesSearch" placeholder="Hasta veya ürün ara" value="${esc(salesQuery)}" aria-label="Satış ara"></label>
      <select id="salesRange" style="width:auto" aria-label="Tarih aralığı">${Object.entries(RANGES).map(([k, v]) => opt(k, v, salesRange)).join("")}</select>
      <button class="chip${salesUnpaid ? " on" : ""}" data-action="sunpaid">Yalnızca ödenmemiş</button>
    </div>
    <div id="salesBody">${salesBody()}</div>
  </section>`;
}
function filteredSales() {
  const [a, b] = rangeDates(salesRange);
  const q = salesQuery.trim().toLocaleLowerCase("tr");
  return S.sales
    .filter((s) => s.sale_date >= a && s.sale_date <= b)
    .filter((s) => !salesUnpaid || !s.paid)
    .filter((s) => !q || `${getC(s.customer_id)?.full_name || ""} ${s.product_name || ""}`.toLocaleLowerCase("tr").includes(q))
    .sort((x, y) => y.sale_date.localeCompare(x.sale_date) || (y.created_at || "").localeCompare(x.created_at || ""));
}
function salesBody() {
  const list = filteredSales();
  const total = list.reduce((a, s) => a + num(s.total), 0);
  const unpaid = list.filter((s) => !s.paid).reduce((a, s) => a + num(s.total), 0);
  if (!list.length) return `<div class="empty"><b>Bu aralıkta satış yok</b>Tarih aralığını değiştirin veya yeni satış girin.</div>`;
  return `<div class="summary panel-pad" style="border-bottom:1px solid var(--line)">
      <span>Satış <b>${list.length}</b></span><span>Toplam <b>${money(total)}</b></span>
      ${unpaid ? `<span>Ödenmemiş <b style="color:var(--late)">${money(unpaid)}</b></span>` : ""}
    </div>
    <div class="rows">${list
      .map((s) => {
        const c = getC(s.customer_id);
        return `<div class="row">
          <div class="row-main"><a class="row-title" href="#/hasta/${s.customer_id}">${esc(c?.full_name || "Silinmiş hasta")}</a>
            <div class="row-sub">${esc(s.product_name)} · ${qtyFmt(s.quantity)} adet${s.payment_method ? " · " + esc(s.payment_method) : ""}</div></div>
          <div><div class="num" style="font-weight:600">${money(s.total)}</div><div class="row-sub">${fmtDate(s.sale_date)}${s.next_due ? ` · yenileme ${fmtDate(s.next_due)}` : ""}</div></div>
          <div class="row-actions">${s.paid ? "" : `<button class="btn btn-sm" data-action="mark-paid" data-id="${s.id}">Ödendi yap</button>`}
            <button class="btn btn-sm btn-ghost" data-action="edit-sale" data-id="${s.id}">${icon("edit")} Düzenle</button></div>
        </div>`;
      })
      .join("")}</div>`;
}
afterRender.satislar = () => {
  $("#salesSearch").addEventListener("input", (e) => {
    salesQuery = e.target.value;
    $("#salesBody").innerHTML = salesBody();
  });
  $("#salesRange").addEventListener("change", (e) => {
    salesRange = e.target.value;
    $("#salesBody").innerHTML = salesBody();
  });
};

// ------------------------------------------------------------------ Ürünler
function viewProducts() {
  const types = { cihaz: "Cihaz", beslenme: "Beslenme", diger: "Sarf / diğer" };
  const list = [...S.products].sort((a, b) => (a.type === "cihaz") - (b.type === "cihaz") || trSort(a.name, b.name));
  return `
  <div class="page-head">
    <div><h1>Ürünler</h1><p>Satılan cihazlar ve periyodik ürünler. “Kaç gün yeter” bilgisi yenileme tarihini hesaplar.</p></div>
    <div class="page-actions"><button class="btn btn-primary" data-action="new-product">${icon("plus")} Yeni ürün</button></div>
  </div>
  <section class="panel"><div class="rows">
    ${list.length
      ? list
          .map((p) => {
            const users = S.customers.filter((c) => c.status !== "pasif" && (c.product_id === p.id || c.device_id === p.id)).length;
            return `<div class="row clickable" data-action="edit-product" data-id="${p.id}">
            <div class="row-main"><span class="row-title">${esc(p.name)}</span>
              <div class="row-sub">${types[p.type] || p.type}${p.period_days ? ` · 1 adet ${p.period_days} gün yeter` : ""} · ${users} aktif hasta</div></div>
            <div class="num" style="font-weight:600">${money(p.price)}</div>
            <div class="row-actions">${p.active ? "" : `<span class="badge">Satışta değil</span>`}<button class="btn btn-sm btn-ghost" data-action="edit-product" data-id="${p.id}">${icon("edit")} Düzenle</button></div>
          </div>`;
          })
          .join("")
      : `<div class="empty"><b>Henüz ürün yok</b>Sattığınız cihazları ve beslenme ürünlerini ekleyin.<br><button class="btn btn-primary" data-action="new-product">Ürün ekle</button></div>`}
  </div></section>`;
}

// ------------------------------------------------------------------ Raporlar
let repRange = "this_month";

function viewReports() {
  const [a, b] = rangeDates(repRange);
  const list = S.sales.filter((s) => s.sale_date >= a && s.sale_date <= b);
  const revenue = list.reduce((x, s) => x + num(s.total), 0);
  const unpaidAll = S.sales.filter((s) => !s.paid).reduce((x, s) => x + num(s.total), 0);
  const buyers = new Set(list.map((s) => s.customer_id)).size;

  // Son 12 ay
  const t = parse(today());
  const months = [];
  for (let k = 11; k >= 0; k--) {
    const d = new Date(t.getFullYear(), t.getMonth() - k, 1);
    const key = iso(d).slice(0, 7);
    months.push({ key, label: MONTHS_S[d.getMonth()], v: S.sales.filter((s) => s.sale_date.startsWith(key)).reduce((x, s) => x + num(s.total), 0) });
  }
  const maxM = Math.max(1, ...months.map((m) => m.v));
  const short = (v) => (v >= 1e6 ? (v / 1e6).toFixed(1).replace(".", ",") + " Mn" : v >= 1e3 ? Math.round(v / 1e3) + " B" : Math.round(v));

  // Ürüne göre
  const byProd = {};
  list.forEach((s) => {
    const k = s.product_name || "—";
    byProd[k] = byProd[k] || { q: 0, v: 0 };
    byProd[k].q += num(s.quantity);
    byProd[k].v += num(s.total);
  });
  const prodRows = Object.entries(byProd).sort((x, y) => y[1].v - x[1].v);
  // Hastaya göre
  const byCust = {};
  list.forEach((s) => (byCust[s.customer_id] = (byCust[s.customer_id] || 0) + num(s.total)));
  const custRows = Object.entries(byCust).sort((x, y) => y[1] - x[1]).slice(0, 10);

  // Yenileme durumu
  const act = activeCustomers().map((c) => ({ c, i: dueInfo(c) }));
  const late = act.filter((x) => x.i.due && x.i.days < 0).length;
  const next30 = act.filter((x) => x.i.due && x.i.days >= 0 && x.i.days <= 30).length;
  const noDue = act.filter((x) => !x.i.due).length;
  const passive = S.customers.filter((c) => c.status === "pasif");
  const icuCount = icuCustomers().length;
  const newCust = S.customers.filter((c) => (c.created_at || "").slice(0, 10) >= a && (c.created_at || "").slice(0, 10) <= b).length;
  const lostInRange = passive.filter((c) => c.passive_date >= a && c.passive_date <= b);

  return `
  <div class="page-head">
    <div><h1>Raporlar</h1><p>${repRange === "all" ? "Tüm zamanlar" : `${fmtDate(a)} – ${fmtDate(b)}`}</p></div>
    <div class="page-actions">
      <select id="repRange" style="width:auto" aria-label="Rapor aralığı">${Object.entries(RANGES).map(([k, v]) => opt(k, v, repRange)).join("")}</select>
      <button class="btn" data-action="excel" data-what="all">${icon("download")} Excel</button>
      <button class="btn" data-action="pdf-all">${icon("print")} PDF</button>
    </div>
  </div>
  <div class="stack">
    <section class="panel"><div class="report-grid">
      <div><div class="k">Ciro</div><div class="v">${money(revenue)}</div></div>
      <div><div class="k">Satış sayısı</div><div class="v">${list.length}</div></div>
      <div><div class="k">Alış yapan hasta</div><div class="v">${buyers}</div></div>
      <div><div class="k">Tahsil edilecek (toplam)</div><div class="v" style="${unpaidAll ? "color:var(--late)" : ""}">${money(unpaidAll)}</div></div>
    </div></section>

    <section class="panel">
      <div class="panel-head"><h2>Aylık ciro</h2><span class="small muted">Son 12 ay</span></div>
      <div class="bars" style="margin-top:28px">${months
        .map((m, k) => `<div class="bar${k === 11 ? " cur" : ""}" title="${m.label}: ${money(m.v)}"><div class="col" style="height:${((m.v / maxM) * 100).toFixed(1)}%">${m.v ? `<span>${short(m.v)}</span>` : ""}</div><div class="lbl">${m.label}</div></div>`)
        .join("")}</div>
      <div style="height:16px"></div>
    </section>

    <section class="panel panel-pad">
      <h2 style="margin-bottom:12px">Yenileme durumu</h2>
      <div class="summary">
        <span>Aktif hasta <b>${act.length}</b></span>
        <span>Yoğun bakımda <b>${icuCount}</b></span>
        <span>Gecikmiş yenileme <b style="${late ? "color:var(--late)" : ""}">${late}</b></span>
        <span>30 gün içinde yenilenecek <b>${next30}</b></span>
        <span>Yenileme tarihi olmayan <b>${noDue}</b></span>
        <span>Bu aralıkta yeni hasta <b>${newCust}</b></span>
        <span>Bu aralıkta pasife alınan <b>${lostInRange.length}</b></span>
      </div>
    </section>

    <div class="two-col">
      <section class="panel">
        <div class="panel-head"><h2>Ürüne göre satış</h2></div>
        ${prodRows.length ? `<div class="table-wrap" style="margin-top:6px"><table><thead><tr><th>Ürün</th><th class="r">Adet</th><th class="r">Tutar</th></tr></thead><tbody>
          ${prodRows.map(([n, d]) => `<tr><td>${esc(n)}<div class="hbar"><i style="width:${((d.v / (revenue || 1)) * 100).toFixed(1)}%"></i></div></td><td class="r">${qtyFmt(d.q)}</td><td class="r">${money(d.v)}</td></tr>`).join("")}
        </tbody></table></div>` : `<div class="empty">Bu aralıkta satış yok.</div>`}
      </section>
      <section class="panel">
        <div class="panel-head"><h2>En çok alış yapan hastalar</h2></div>
        ${custRows.length ? `<div class="table-wrap" style="margin-top:6px"><table><thead><tr><th>Hasta</th><th class="r">Tutar</th></tr></thead><tbody>
          ${custRows.map(([id, v]) => `<tr><td><a class="row-title" href="#/hasta/${id}">${esc(getC(id)?.full_name || "Silinmiş hasta")}</a></td><td class="r">${money(v)}</td></tr>`).join("")}
        </tbody></table></div>` : `<div class="empty">Bu aralıkta satış yok.</div>`}
      </section>
    </div>

    <section class="panel">
      <div class="panel-head"><h2>Pasif hastalar</h2><span class="small muted">${passive.length} kişi</span></div>
      ${passive.length ? `<div class="table-wrap" style="margin-top:6px"><table><thead><tr><th>Hasta</th><th>Neden</th><th>Tarih</th></tr></thead><tbody>
        ${passive.sort((x, y) => (y.passive_date || "").localeCompare(x.passive_date || "")).map((c) => `<tr><td><a class="row-title" href="#/hasta/${c.id}">${esc(c.full_name)}</a></td><td>${esc(PASSIVE_REASONS[c.passive_reason] || "Diğer")}</td><td class="num">${fmtDate(c.passive_date)}</td></tr>`).join("")}
      </tbody></table></div>` : `<div class="empty">Pasif hasta yok.</div>`}
    </section>
  </div>`;
}
afterRender.raporlar = () => {
  $("#repRange").addEventListener("change", (e) => {
    repRange = e.target.value;
    render();
  });
};

// ------------------------------------------------------------------ Ayarlar
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  if (route().r === "ayarlar") render();
});

function viewSettings() {
  const standalone = window.matchMedia("(display-mode: standalone)").matches;
  return `
  <div class="page-head"><div><h1>Ayarlar</h1></div></div>
  <div class="stack">
    <section class="panel panel-pad">
      <h2 style="margin-bottom:14px">Firma ve hatırlatma</h2>
      <form id="settingsForm" class="form-grid">
        <div class="grid-3">
          <label class="field"><span>Firma adı</span><input name="company_name" value="${esc(setting("company_name", "Vitax Medikal"))}"></label>
          <label class="field"><span>Firma telefonu</span><input name="company_phone" type="tel" value="${esc(setting("company_phone", ""))}"></label>
          <label class="field"><span>Kaç gün önceden hatırlatılsın</span><input name="remind_days" type="number" min="0" max="60" value="${remindDays()}"></label>
        </div>
        <p class="hint" style="margin:0">Firma adı ve telefonu mesaj şablonlarındaki {firma} ve {firma_tel} alanlarına yazılır.</p>
        <div><button class="btn btn-primary">Ayarları kaydet</button></div>
      </form>
    </section>

    <section class="panel">
      <div class="panel-head"><h2>WhatsApp mesaj şablonları</h2><button class="btn btn-sm" data-action="new-template">${icon("plus")} Yeni şablon</button></div>
      <div class="rows" style="margin-top:8px">${S.templates.length
        ? S.templates
            .map((t) => `<div class="row clickable" data-action="edit-template" data-id="${t.id}">
              <div class="row-main"><span class="row-title">${esc(t.name)}</span><div class="row-sub">${esc(t.body)}</div></div>
              <div></div>
              <div class="row-actions"><button class="btn btn-sm btn-ghost" data-action="edit-template" data-id="${t.id}">${icon("edit")} Düzenle</button></div></div>`)
            .join("")
        : `<div class="empty">Şablon yok.</div>`}</div>
    </section>

    <section class="panel panel-pad">
      <h2 style="margin-bottom:6px">Uygulama olarak yükle</h2>
      ${standalone
        ? `<p class="muted" style="margin:0">Panel bu cihazda uygulama olarak açık.</p>`
        : installPrompt
          ? `<p class="muted" style="margin-top:0">Paneli telefona veya bilgisayara uygulama olarak ekleyin; ana ekrandan tek dokunuşla açılır.</p><button class="btn btn-primary" data-action="install">${icon("install")} Uygulamayı yükle</button>`
          : `<p class="muted" style="margin:0">Android'de Chrome menüsünden (⋮) <b>Ana ekrana ekle</b> veya <b>Uygulamayı yükle</b> seçeneğine dokunun. Bilgisayarda adres çubuğundaki yükle simgesini kullanın.</p>`}
    </section>

    <section class="panel panel-pad">
      <h2 style="margin-bottom:6px">Verileri indir</h2>
      <p class="muted" style="margin-top:0">Hastalar, satışlar, cihazlar, cihaz hareketleri, tutanak listesi ve ürünler tek dosyada.</p>
      <div class="page-actions">
        <button class="btn" data-action="excel" data-what="all">${icon("download")} Tüm veriler (Excel)</button>
        <button class="btn" data-action="pdf-all">${icon("print")} Tüm veriler (PDF)</button>
        <button class="btn" data-action="zip-docs">${icon("doc")} Tüm tutanaklar (ZIP)</button>
      </div>
      <p class="hint" style="margin:10px 0 0">PDF için açılan yazdırma ekranında yazıcı olarak <b>PDF olarak kaydet</b>'i seçin.</p>
    </section>

    <section class="panel panel-pad">
      <h2 style="margin-bottom:6px">Yedekleme</h2>
      <p class="muted" style="margin-top:0">Paneldeki tüm kayıtları tek bir yedek dosyası olarak indirin; gerekirse buradan geri yüklenir. Tutanak PDF'leri bu dosyaya girmez, onları yukarıdan ZIP olarak indirin. Ayda bir yedek almanız önerilir.</p>
      <div class="page-actions">
        <button class="btn" data-action="backup">${icon("download")} Yedeği indir</button>
        <button class="btn" data-action="restore">${icon("upload")} Yedekten geri yükle</button>
      </div>
      <input type="file" id="restoreFile" accept="application/json,.json" hidden>
    </section>

    <section class="panel panel-pad">
      <h2 style="margin-bottom:14px">Hesap</h2>
      ${DB.demo
        ? `<p class="muted" style="margin-top:0">Deneme modundasınız. Gerçek kullanım için kurulum rehberindeki Supabase adımlarını tamamlayın.</p>
           <button class="btn btn-danger" data-action="reset-demo">Deneme verilerini sıfırla</button>`
        : `<form id="pwForm" class="form-grid" style="max-width:420px">
            <label class="field"><span>Yeni şifre</span><input name="pw" type="password" minlength="8" autocomplete="new-password" required></label>
            <label class="field"><span>Yeni şifre (tekrar)</span><input name="pw2" type="password" minlength="8" autocomplete="new-password" required></label>
            <div><button class="btn">Şifreyi değiştir</button></div>
          </form>`}
      <div style="margin-top:18px"><button class="btn" data-action="logout">${icon("logout")} Çıkış yap</button></div>
    </section>
  </div>`;
}
afterRender.ayarlar = () => {
  $("#settingsForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const vals = {
        company_name: fd.get("company_name").trim(),
        company_phone: fd.get("company_phone").trim(),
        remind_days: clamp(Math.round(num(fd.get("remind_days"))), 0, 60),
      };
      for (const [k, v] of Object.entries(vals)) {
        await DB.setSetting(k, v);
        S.settings[k] = v;
      }
      toast("Ayarlar kaydedildi.");
      render();
    } catch (err) {
      toast(err.message, true);
    }
  });
  $("#pwForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    if (fd.get("pw") !== fd.get("pw2")) return toast("Şifreler aynı değil.", true);
    try {
      await DB.changePassword(fd.get("pw"));
      e.target.reset();
      toast("Şifre değiştirildi.");
    } catch (err) {
      toast(err.message, true);
    }
  });
  $("#restoreFile").addEventListener("change", restoreBackup);
};

// ===================================================================== Dışa aktarma / yedek
function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 500);
}
function backup() {
  const data = {
    app: "vitax-medikal",
    version: 1,
    exported_at: new Date().toISOString(),
    products: S.products,
    customers: S.customers,
    sales: S.sales,
    devices: S.devices,
    device_assignments: S.device_assignments,
    documents: S.documents,
    templates: S.templates,
    settings: Object.entries(S.settings).map(([key, value]) => ({ key, value })),
  };
  download(`vitax-yedek-${today()}.json`, JSON.stringify(data, null, 1), "application/json");
  toast("Yedek indirildi.");
}
async function restoreBackup(e) {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== "vitax-medikal") throw new Error("Bu dosya bir Vitax yedeği değil.");
    const ok = await confirmBox(
      "Yedekten geri yükle",
      `${esc(fmtDate(String(data.exported_at || today()).slice(0, 10)))} tarihli yedekte ${data.customers?.length || 0} hasta ve ${data.sales?.length || 0} satış var. Aynı kayıtlar yedektekiyle değiştirilir, yeni eklediğiniz kayıtlar silinmez.`,
      "Geri yükle"
    );
    if (!ok) return;
    toast("Geri yükleniyor…");
    for (const t of ["products", "customers", "devices", "sales", "device_assignments", "documents", "templates", "settings"])
      if (data[t]?.length) await DB.upsertMany(t, data[t]);
    await loadAll();
    render();
    toast("Yedek geri yüklendi.");
  } catch (err) {
    toast(err.message || "Yedek okunamadı.", true);
  }
}

// ===================================================================== Olaylar
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) {
    const row = e.target.closest("[data-href]");
    if (row && !e.target.closest("a,button")) location.hash = row.dataset.href;
    return;
  }
  if (el.closest("[data-href]") && el.tagName !== "BUTTON" && el.tagName !== "A") return;
  const a = el.dataset.action;
  const id = el.dataset.id;
  switch (a) {
    case "new-sale":
      return saleForm(null, el.dataset.customer);
    case "edit-sale":
      return saleForm(id);
    case "new-customer":
      return customerForm();
    case "edit-customer":
      return customerForm(id);
    case "wa":
      return waDialog(id, { saleId: el.dataset.sale, to: el.dataset.to });
    case "postpone":
      return postponeForm(el.dataset.sale);
    case "passive":
      return passiveForm(id);
    case "icu":
      return icuForm(id);
    case "activate":
      await saveRow("customers", { status: "aktif", passive_reason: null, passive_date: null, icu_date: null, icu_note: null }, id);
      toast("Hasta yeniden aktif.");
      return render();
    case "delete-customer": {
      const c = getC(id);
      const n = salesOf(id).length;
      if (await confirmBox("Hastayı sil", `<b>${esc(c.full_name)}</b> ve ${n} satış kaydı kalıcı olarak silinecek. Vefat eden hastalar için silmek yerine <b>Pasif yap</b> seçeneğini kullanın; geçmiş kayıtlar raporlarda kalır.`, "Kalıcı olarak sil", true)) {
        await deleteRow("customers", id);
        toast("Hasta silindi.");
        location.hash = "#/hastalar";
      }
      return;
    }
    case "mark-paid":
      await saveRow("sales", { paid: true }, id);
      toast("Ödendi olarak işaretlendi.");
      return render();
    case "new-product":
      return productForm();
    case "edit-product":
      return productForm(id);
    case "new-template":
      return templateForm();
    case "edit-template":
      return templateForm(id);
    case "tfilter":
      todayFilter = el.dataset.f;
      todayDay = null;
      return render();
    case "day":
      todayDay = el.dataset.day && todayDay !== el.dataset.day ? el.dataset.day : null;
      return render();
    case "cstatus":
      custStatus = el.dataset.f;
      return render();
    case "sunpaid":
      salesUnpaid = !salesUnpaid;
      return render();
    case "backup":
      return backup();
    case "restore":
      return $("#restoreFile").click();
    case "reset-demo":
      if (await confirmBox("Deneme verilerini sıfırla", "Bu tarayıcıdaki tüm deneme verileri silinip örnek verilerle yeniden başlatılacak.", "Sıfırla", true)) {
        DB.resetDemo();
        await loadAll();
        render();
        toast("Deneme verileri sıfırlandı.");
      }
      return;
    case "install":
      if (installPrompt) {
        installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
        render();
      }
      return;
    case "more":
      openModal(
        "Menü",
        `<div class="sheet-list">
          ${NAV.filter((x) => !["bugun", "hastalar", "tutanaklar"].includes(x.r)).map((x) => `<a href="#/${x.r}" data-close>${icon(x.icon)} ${x.label}</a>`).join("")}
          <button type="button" data-action="new-customer">${icon("plus")} Yeni hasta</button>
          <button type="button" data-action="logout">${icon("logout")} Çıkış yap</button>
        </div>`
      );
      return;
    case "logout":
      closeModal();
      await DB.signOut();
      location.hash = "";
      return showLogin();
    default:
      if (EXTRA_ACTIONS[a]) return EXTRA_ACTIONS[a](el, e);
  }
});

$("#modal").addEventListener("click", (e) => {
  if (e.target.id === "modal") closeModal();
});
$("#modal").addEventListener("cancel", (e) => {
  e.preventDefault();
  closeModal();
});
window.addEventListener("hashchange", () => {
  if (!$("#app").hidden) {
    render();
    window.scrollTo(0, 0);
  }
});

// ===================================================================== Başlatma
function showLogin() {
  $("#app").hidden = true;
  $("#login").hidden = false;
  $("#demoNote").hidden = !DB.demo;
  setTimeout(() => $("#loginForm").username.focus(), 50);
}
async function startApp() {
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#demoBanner").hidden = !DB.demo;
  $("#view").innerHTML = `<div class="empty">Yükleniyor…</div>`;
  try {
    await loadAll();
    render();
  } catch (err) {
    console.error(err);
    $("#view").innerHTML = `<div class="panel empty"><b>Veriler yüklenemedi</b>${esc(err.message)}<br>Sonra sayfayı yenileyin.<br><button class="btn" onclick="location.reload()">Yenile</button></div>`;
  }
}

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const btn = f.querySelector("button");
  $("#loginError").textContent = "";
  btn.disabled = true;
  try {
    await DB.signIn(f.username.value, f.password.value);
    f.password.value = "";
    await startApp();
  } catch (err) {
    $("#loginError").textContent = err.message;
  } finally {
    btn.disabled = false;
  }
});

window.addEventListener("DOMContentLoaded", async function init() {
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  try {
    const s = await DB.session();
    if (s) await startApp();
    else showLogin();
  } catch {
    showLogin();
  }
});
