// barcode-v1 is what the live site already stored. A new name makes activate drop it,
// including stale /scan, /list and /display pages from the previous app.
const CACHE_NAME = 'barcode-v2';

function isAnalyticsPath(path) {
  return path === '/website-analytics.js'
    || path.startsWith('/website-analytics/')
    || path.startsWith('/cdn-cgi/');
}

function assetKind(attr, url) {
  const path = url.split('?')[0];
  if (isAnalyticsPath(path)) return 'ignore';
  if (/\.(png|jpe?g|gif|svg|ico|webp|avif)$/i.test(path)) return 'optional';
  if (/\.(js|mjs|css)$/i.test(path) || attr === 'src') return 'required';
  return 'optional';
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      // The first visit loads its files before this worker controls the page, so cache them here too.
      const page = await fetch('/', { cache: 'no-cache' });
      if (!page.ok) throw new Error('App shell unavailable');
      const html = await page.clone().text();
      const cache = await caches.open(CACHE_NAME);
      const required = [];
      const optional = [];
      for (const match of html.matchAll(/(src|href)="(\/[^"/][^"]*)"/g)) {
        const kind = assetKind(match[1], match[2]);
        if (kind === 'required') required.push(match[2]);
        else if (kind === 'optional') optional.push(match[2]);
      }
      // A missing app script or stylesheet must fail install, so the old worker stays in charge.
      // Analytics scripts are excluded so adblockers never break offline installation.
      await Promise.all(required.map((file) => cache.add(file)));
      await Promise.allSettled(optional.map((file) => cache.add(file)));
      await cache.put('/', page);
    })()
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

function sameOrigin(url) {
  try {
    return new URL(url).origin === self.location.origin;
  } catch {
    return false;
  }
}

// Pages keep only a real HTML document. Scripts and images from this origin can be stored too.
function canStore(request, response) {
  if (!response || response.status !== 200 || response.type !== 'basic') return false;
  if (!sameOrigin(request.url) || !sameOrigin(response.url)) return false;
  const page = request.mode === 'navigate' || request.destination === 'document';
  if (!page) return true;
  return (response.headers.get('content-type') || '').toLowerCase().includes('text/html');
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const request = event.request;
  const url = new URL(request.url);
  if (sameOrigin(request.url) && isAnalyticsPath(url.pathname)) return;
  // Old links carry a code in the query: load the plain page so it is neither sent nor cached.
  if (request.mode === 'navigate' && url.searchParams.has('digits')) {
    event.respondWith(fetch('/').catch(() => caches.match('/', { ignoreVary: true })));
    return;
  }
  const cachedPromise = caches.match(request, { ignoreVary: true });
  const refresh = fetch(request)
    .then(async (response) => {
      try {
        if (canStore(request, response)) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
      } catch {
        // A rejected cache write must not hide the response.
      }
      return response;
    })
    .catch(async () => {
      const cached = await caches.match(request, { ignoreVary: true });
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('/', { ignoreVary: true });
      return undefined;
    });

  // waitUntil has to be called while the fetch event is still dispatching.
  // A cached page is returned immediately; this holds the worker until the refresh is stored.
  event.waitUntil(
    cachedPromise.then((cached) => {
      if (!cached) return undefined;
      return refresh.then(() => undefined, () => undefined);
    })
  );
  event.respondWith(cachedPromise.then((cached) => cached || refresh));
});
