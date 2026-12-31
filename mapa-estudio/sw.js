/* Estudio de mapa del Ecuador: guarda una copia de la página y de sus datos para abrir rápido y sin conexión.
   La página se pide primero a la red (para tener siempre la última versión); los datos pesados, primero a la copia. */
const CACHE = 'estudio-mapa-v18';
const BASE = ['./', 'index.html', 'cant.json', 'mundo.json', 'dem.webp', 'demg.webp', 'vendor/mp4-muxer.js', 'vendor/webm-muxer.js', 'vendor/gifenc.esm.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches
      .keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('estudio-mapa-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  const pagina = r.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  if (pagina) {
    e.respondWith(
      fetch(r)
        .then(res => {
          if (res.ok) caches.open(CACHE).then(c => c.put(r, res.clone()));
          return res;
        })
        .catch(() => caches.match(r).then(x => x || caches.match('index.html')))
    );
    return;
  }
  if (/\.(json|webp|png|js)$/.test(u.pathname)) {
    e.respondWith(
      caches.match(r).then(
        x =>
          x ||
          fetch(r).then(res => {
            if (res.ok) caches.open(CACHE).then(c => c.put(r, res.clone()));
            return res;
          })
      )
    );
  }
});
