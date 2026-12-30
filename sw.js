/* Portal tetap terbuka tanpa sinyal. File portal diambil dari jaringan dulu, simpanan dipakai bila gagal atau lambat. */
const NAMA = "gusit-portal-8";
const INTI = ["./", "index.html", "admin.html", "style.css", "app.js", "adegan.js", "admin.js", "admin-piket.js", "config.js", "data.js", "data-coba.js", "data-firebase.js",
  "foto.js", "piket.js", "util.js", "manifest.webmanifest", "assets/logo.svg", "assets/ikon-192.png",
  "assets/logo/ugd.png", "assets/logo/data-gardu.png", "assets/logo/megger-trafo.png", "assets/logo/tagging-aset.svg", "assets/logo/peta-aset.svg"];

self.addEventListener("install", e => e.waitUntil(caches.open(NAMA).then(c => c.addAll(INTI)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith("gusit-portal-") && n !== NAMA).map(n => caches.delete(n)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  /* berversi di alamatnya, jadi aman diambil dari simpanan */
  if (u.pathname.startsWith("/firebasejs/") || u.hostname === "fonts.gstatic.com" || u.hostname === "fonts.googleapis.com") {
    e.respondWith(caches.match(e.request).then(s => s || ambil(e.request)));
  } else if (u.origin === location.origin) {
    /* halaman aplikasi lain tidak disimpan di sini, hanya gambar logonya */
    if (!u.href.startsWith(self.registration.scope) && e.request.destination !== "image") return;
    e.respondWith((async () => {
      const simpanan = await caches.match(e.request, { ignoreSearch: true });
      const jaringan = ambil(e.request);
      if (!simpanan) return jaringan;
      return Promise.race([jaringan.catch(() => simpanan), new Promise(ya => setTimeout(() => ya(simpanan), 3000))]);
    })());
  }
});
async function ambil(req) {
  const r = await fetch(req);
  if (r.ok) { const c = await caches.open(NAMA); c.put(req, r.clone()); }
  return r;
}
