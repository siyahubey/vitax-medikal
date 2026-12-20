// Vitax Medikal – service worker (uygulama olarak yükleme ve hızlı açılış)
const CACHE = "vitax-v2";
const SHELL = [
  "./", "index.html", "css/style.css", "js/config.js", "js/db.js", "js/app.js",
  "js/cihazlar.js", "js/tutanaklar.js", "js/disaktar.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Önce ağ, ağ yoksa önbellek: güncellemeler hemen görünür, internet kesilince panel yine açılır.
// Veritabanı istekleri (Supabase) önbelleğe alınmaz.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
