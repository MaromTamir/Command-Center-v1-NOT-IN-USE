/* Command Center service worker.
 * Bump CACHE on every release so old assets are dropped. */
const CACHE = 'cc-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './favicon.png',
  './vendor/chart.umd.js'
];

/* Install: precache the app shell. The new worker waits until the page
 * asks it to take over (see SKIP_WAITING below). */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

/* Activate: delete old caches and take control of open pages. */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* The page sends this when the user accepts the "new version" prompt. */
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function cacheable(req, resp) {
  return resp && resp.ok && resp.type === 'basic' &&
    new URL(req.url).origin === self.location.origin;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* let the browser handle it */

  /* Page loads: network first so updates show up, cache when offline. */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(resp => {
        if (cacheable(req, resp)) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return resp;
      }).catch(() =>
        caches.match(req).then(r => r || caches.match('./index.html'))
      )
    );
    return;
  }

  /* Static assets: cache first, then network (only successful responses are stored). */
  e.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(resp => {
        if (cacheable(req, resp)) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return resp;
      });
    })
  );
});
