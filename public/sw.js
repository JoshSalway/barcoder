const CACHE_NAME = 'barcode-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      // The first visit loads its files before this worker controls the page, so cache them here too.
      const page = await fetch('/', { cache: 'no-cache' });
      if (!page.ok) throw new Error('App shell unavailable');
      const html = await page.clone().text();
      const files = [...html.matchAll(/(?:src|href)="(\/[^"/][^"]*)"/g)].map((m) => m[1]);
      const cache = await caches.open(CACHE_NAME);
      await Promise.allSettled(files.map((file) => cache.add(file))); // a blocked extra must not stop the install
      await cache.put('/', page);
    })()
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreVary: true }).then((cached) => {
      const fetched = fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => cached || (event.request.mode === 'navigate' ? caches.match('/', { ignoreVary: true }) : undefined));
      // ^ offline deep links (/list, /display/:id) fall back to the cached app shell
      return cached || fetched;
    })
  );
});
