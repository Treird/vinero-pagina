/* Service worker de Scopone: la web abre rápido y funciona sin conexión.
   Páginas: primero la red, si falla la copia guardada.
   CSS, JS, fuentes e imágenes: la copia guardada y se actualiza en segundo plano.
   Nada de terceros (mapa, tiempo) se guarda. */
const CACHE = "scopone-v5";
const CORE = [
  "./", "./it/index.html", "./es/index.html", "./en/index.html",
  "./css/style.css", "./css/features.css",
  "./js/i18n.js", "./js/data.js", "./js/qr.js", "./js/theme.js", "./js/main.js", "./js/consent.js", "./js/weather.js",
  "./assets/favicon.svg",
  "./assets/fonts/bodoni-moda-latin-opsz-normal.woff2", "./assets/fonts/hanken-grotesk-latin-wght-normal.woff2", "./assets/fonts/great-vibes-latin-400-normal.woff2"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then((r) => r || caches.match("./it/index.html"))));
    return;
  }
  e.respondWith(caches.match(req).then((cached) => {
    const net = fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; }).catch(() => cached);
    return cached || net;
  }));
});
