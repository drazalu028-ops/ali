const CACHE_NAME = 'anyms-thana-eda-v3.4';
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
    caches.open(CACHE_NAME).then(async (cache) => {
      // تخزين كل ملف بشكل مستقل لمنع انهيار الكاش بالكامل إذا فُقد ملف واحد
      const results = await Promise.allSettled(
        ASSETS.map(async (url) => {
          const response = await fetch(new Request(url, { cache: 'reload' }));
          if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
          return cache.put(url, response);
        })
      );
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length > 0) {
        console.warn('[SW] بعض الملفات لم تُخزن:', failed.map((f) => f.reason));
      }
    })
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;

  e.respondWith(
    // استراتيجية Cache-First لضمان العمل الفوري بدون إنترنت
    caches.match(e.request, { ignoreSearch: true }).then((cachedResponse) => {
      if (cachedResponse) {
        // تحديث الكاش في الخلفية بصمت عند توفر الإنترنت
        fetch(e.request).then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, networkResponse));
          }
        }).catch(() => {});
        return cachedResponse;
      }

      // إذا لم يكن في الكاش، اطلبه من الشبكة وخزّنه
      return fetch(e.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.ok) {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
          }
          return networkResponse;
        })
        .catch(() => {
          // في حال طلب صفحة HTML وانقطع النت، أرجع index.html المخزن
          if (e.request.mode === 'navigate') {
            return caches.match('./index.html', { ignoreSearch: true });
          }
        });
    })
  );
});
