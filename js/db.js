// Veri katmanı: Supabase (gerçek kullanım) veya localStorage (deneme modu)
const DB = (() => {
  const cfg = window.VITAX_CONFIG || {};
  const demo = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
  const TABLES = ["products", "customers", "sales", "templates", "settings"];

  const SERVER_DOWN =
    "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edin. İnternet varsa veritabanı uzun süre kullanılmadığı için " +
    "duraklamış olabilir: supabase.com'a girip vitax-medikal projesini açın ve Restore düğmesine basın.";

  const toEmail = (u) => {
    u = String(u || "").trim().toLowerCase();
    return u.includes("@") ? u : `${u}@${cfg.USERNAME_DOMAIN || "vitaxmedikal.com"}`;
  };

  // ------------------------------------------------------------ Supabase
  if (!demo) {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    const check = ({ data, error }) => {
      if (error) throw new Error(error.code ? error.message : SERVER_DOWN);
      return data;
    };
    return {
      demo,
      async session() {
        const { data } = await sb.auth.getSession();
        return data.session;
      },
      async signIn(username, password) {
        let error;
        try {
          ({ error } = await sb.auth.signInWithPassword({ email: toEmail(username), password }));
        } catch {
          throw new Error(SERVER_DOWN);
        }
        if (error) {
          const wrong = error.code === "invalid_credentials" || error.status === 400;
          throw new Error(wrong ? "Kullanıcı adı veya şifre hatalı." : SERVER_DOWN);
        }
      },
      async signOut() {
        await sb.auth.signOut();
      },
      async changePassword(pw) {
        check(await sb.auth.updateUser({ password: pw }));
      },
      async all(table) {
        const rows = [];
        const size = 1000;
        for (let from = 0; ; from += size) {
          const data = check(await sb.from(table).select("*").range(from, from + size - 1));
          rows.push(...data);
          if (data.length < size) break;
        }
        return rows;
      },
      async insert(table, row) {
        return check(await sb.from(table).insert(row).select().single());
      },
      async update(table, id, patch) {
        return check(await sb.from(table).update(patch).eq("id", id).select().single());
      },
      async remove(table, id) {
        check(await sb.from(table).delete().eq("id", id));
      },
      async upsertMany(table, rows) {
        for (let i = 0; i < rows.length; i += 500) {
          const chunk = rows.slice(i, i + 500);
          check(await sb.from(table).upsert(chunk, { onConflict: table === "settings" ? "key" : "id" }));
        }
      },
      async setSetting(key, value) {
        check(await sb.from("settings").upsert({ key, value }, { onConflict: "key" }));
      },
    };
  }

  // ------------------------------------------------------------ Deneme modu
  const KEY = "vitax_demo_db_v1";
  const SESSION = "vitax_demo_session";
  const load = () => JSON.parse(localStorage.getItem(KEY) || "null") || seed();
  const save = (db) => localStorage.setItem(KEY, JSON.stringify(db));
  const uid = () => crypto.randomUUID();

  function seed() {
    const d = (n) => {
      const t = new Date();
      t.setDate(t.getDate() + n);
      return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
    };
    const p1 = uid(), p2 = uid(), p3 = uid(), p4 = uid();
    const products = [
      { id: p1, name: "Enteral beslenme pompası", type: "cihaz", price: 18500, period_days: null, active: true },
      { id: p2, name: "Enteral beslenme solüsyonu 500 ml (24'lü)", type: "beslenme", price: 2850, period_days: 15, active: true },
      { id: p3, name: "Lifli beslenme solüsyonu (24'lü)", type: "beslenme", price: 3150, period_days: 20, active: true },
      { id: p4, name: "Pompa seti (30'lu)", type: "beslenme", price: 1400, period_days: 30, active: true },
    ];
    const people = [
      ["Ayşe Kaya", "0532 111 22 33", "Bahçelievler Mah. Gül Sk. No:4 D:3, Çankaya / Ankara", "Mehmet Kaya", "0533 444 55 66", "Oğlu", p2, -2],
      ["Hasan Demir", "0541 222 33 44", "Atatürk Cad. No:18, Keçiören / Ankara", "Elif Demir", "0542 999 88 77", "Kızı", p3, 0],
      ["Fatma Yıldız", "0505 333 44 55", "Cumhuriyet Mah. 12. Sk. No:7, Yenimahalle / Ankara", "Ali Yıldız", "0506 111 00 22", "Eşi", p2, 2],
      ["Mustafa Şahin", "0555 444 55 66", "Kızılay Mah. Ziya Gökalp Cad. No:30, Çankaya / Ankara", "", "", "", p4, 6],
      ["Zeynep Arslan", "0536 555 66 77", "Esentepe Mah. Lale Sk. No:2, Etimesgut / Ankara", "Can Arslan", "0537 222 33 11", "Torunu", p3, 11],
      ["İbrahim Çelik", "0544 666 77 88", "Yıldız Mah. Papatya Sk. No:9, Mamak / Ankara", "Seda Çelik", "0545 777 66 55", "Gelini", p2, 25],
    ];
    const customers = [], sales = [];
    people.forEach(([full_name, phone, address, relative_name, relative_phone, relative_relation, pid, dueIn], i) => {
      const id = uid();
      const prod = products.find((p) => p.id === pid);
      customers.push({
        id, full_name, phone, address, relative_name, relative_phone, relative_relation,
        device_id: p1, product_id: pid, period_days: null, status: "aktif",
        passive_reason: null, passive_date: null, notes: "", created_at: new Date(Date.now() - (90 - i) * 864e5).toISOString(),
      });
      sales.push({
        id: uid(), customer_id: id, product_id: p1, product_name: products[0].name, quantity: 1,
        unit_price: 18500, total: 18500, sale_date: d(-80 + i), next_due: null, paid: true,
        payment_method: "Havale", note: "", reminded_at: null, created_at: new Date().toISOString(),
      });
      for (let k = 2; k >= 0; k--) {
        const saleDate = d(dueIn - prod.period_days * (k + 1));
        sales.push({
          id: uid(), customer_id: id, product_id: pid, product_name: prod.name, quantity: 1,
          unit_price: prod.price, total: prod.price, sale_date: saleDate,
          next_due: d(dueIn - prod.period_days * k), paid: !(k === 0 && i === 2),
          payment_method: "Nakit", note: "", reminded_at: null, created_at: new Date().toISOString(),
        });
      }
    });
    const passiveId = uid();
    customers.push({
      id: passiveId, full_name: "Recep Aydın", phone: "0530 888 99 00", address: "Sincan / Ankara",
      relative_name: "Nur Aydın", relative_phone: "0531 000 11 22", relative_relation: "Kızı",
      device_id: p1, product_id: p2, period_days: null, status: "pasif", passive_reason: "vefat",
      passive_date: d(-20), notes: "", created_at: new Date(Date.now() - 200 * 864e5).toISOString(),
    });
    sales.push({
      id: uid(), customer_id: passiveId, product_id: p2, product_name: products[1].name, quantity: 2,
      unit_price: 2850, total: 5700, sale_date: d(-40), next_due: d(-10), paid: true,
      payment_method: "Nakit", note: "", reminded_at: null, created_at: new Date().toISOString(),
    });
    const nl = "\n\n";
    const templates = [
      { id: uid(), name: "Yenileme hatırlatması", body: "Merhaba {ad_soyad}, {urun} ürününüzün yenileme zamanı {tarih} tarihinde geliyor. Siparişinizi hazırlamamızı ister misiniz?" + nl + "{firma} · {firma_tel}" },
      { id: uid(), name: "Gecikmiş yenileme", body: "Merhaba {ad_soyad}, {urun} ürününüzün yenileme tarihi {tarih} idi. Ürününüz bittiyse hemen gönderebiliriz, bize bu mesajdan dönebilirsiniz." + nl + "{firma} · {firma_tel}" },
      { id: uid(), name: "Yakınına hatırlatma", body: "Merhaba {yakini}, {ad_soyad} için kullanılan {urun} ürününün yenileme zamanı {tarih}. Hazırlamamızı ister misiniz?" + nl + "{firma} · {firma_tel}" },
      { id: uid(), name: "Satış sonrası teşekkür", body: "Merhaba {ad_soyad}, {urun} siparişiniz için teşekkür ederiz. Bir sonraki yenileme tarihiniz {sonraki_tarih}. Sorunuz olursa buradan yazabilirsiniz." + nl + "{firma}" },
    ];
    const settings = [
      { key: "company_name", value: "Vitax Medikal" },
      { key: "company_phone", value: "0312 000 00 00" },
      { key: "remind_days", value: 3 },
    ];
    const db = { products, customers, sales, templates, settings };
    save(db);
    return db;
  }

  const keyOf = (table) => (table === "settings" ? "key" : "id");
  const delay = () => new Promise((r) => setTimeout(r, 60));

  return {
    demo,
    async session() {
      return localStorage.getItem(SESSION) ? { user: { email: "demo" } } : null;
    },
    async signIn(username, password) {
      await delay();
      if (String(username).trim().toLowerCase() !== "demo" || password !== "demo")
        throw new Error("Kullanıcı adı veya şifre hatalı.");
      localStorage.setItem(SESSION, "1");
    },
    async signOut() {
      localStorage.removeItem(SESSION);
    },
    async changePassword() {
      throw new Error("Deneme modunda şifre değiştirilemez.");
    },
    async all(table) {
      await delay();
      return structuredClone(load()[table] || []);
    },
    async insert(table, row) {
      const db = load();
      const full = { id: uid(), created_at: new Date().toISOString(), ...row };
      db[table].push(full);
      save(db);
      return structuredClone(full);
    },
    async update(table, id, patch) {
      const db = load();
      const r = db[table].find((x) => x.id === id);
      if (!r) throw new Error("Kayıt bulunamadı.");
      Object.assign(r, patch);
      save(db);
      return structuredClone(r);
    },
    async remove(table, id) {
      const db = load();
      db[table] = db[table].filter((x) => x.id !== id);
      if (table === "customers") db.sales = db.sales.filter((s) => s.customer_id !== id);
      save(db);
    },
    async upsertMany(table, rows) {
      const db = load();
      const k = keyOf(table);
      rows.forEach((row) => {
        const i = db[table].findIndex((x) => x[k] === row[k]);
        if (i >= 0) db[table][i] = row;
        else db[table].push(row);
      });
      save(db);
    },
    async setSetting(key, value) {
      return this.upsertMany("settings", [{ key, value }]);
    },
    resetDemo() {
      localStorage.removeItem(KEY);
    },
  };
})();
