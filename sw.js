const CACHE_NAME = 'anyms-thana-eda-v3.2';
const ASSETS = [
  './',
  './index.html',
  './app.js',
  './sat.js',
  './ui.js',
  './manifest.json',
  './thana-audit-engine.js',
  './thana-benchmarks.js',
  './thana-pro-report.js',
  './thana-vector-expander.js'
];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
