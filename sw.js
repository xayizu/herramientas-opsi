// Service Worker para Sistema de Comunicación Social - Ejército Ecuatoriano
const CACHE_NAME = 'opsic-ee-cache-v15';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './css/styles.css?v=4.3.0',
  './js/core/utils.js?v=4.1.0',
  './js/core/storage.js?v=4.1.0',
  './js/app.js?v=4.2.0',
  './js/features/enhancements.js?v=4.2.0',
  './js/features/puente-estudio.js?v=4.3.0',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './ejemplo_referencia_1024x722.webp'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      // Cacheo tolerante por recurso: un recurso opcional nunca rompe la instalación PWA
      await Promise.allSettled(
        ASSETS_TO_CACHE.map((asset) =>
          cache.add(asset).catch((err) => {
            console.warn('[SW] No se pudo cachear:', asset, err.message);
          })
        )
      );
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('opsic-ee-cache-') && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

// Estrategia Network-First con fallback a Caché (incluyendo librerías CDN cargadas bajo demanda)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isLocal = url.origin === location.origin;
  const isAllowedCdn =
    url.hostname.includes('unpkg.com') ||
    url.hostname.includes('cdnjs.cloudflare.com') ||
    url.hostname.includes('cdn.jsdelivr.net') ||
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com');

  if (!isLocal && !isAllowedCdn) return;
  if (isLocal && url.pathname.startsWith('/api/')) return;
  // El Estudio de Mapa tiene su propio service worker dentro de /mapa-estudio/
  if (isLocal && url.pathname.startsWith('/mapa-estudio/')) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.ok) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone)).catch(() => {});
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      })
  );
});
