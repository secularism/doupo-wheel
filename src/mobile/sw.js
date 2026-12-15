const prefix = `wheel-${self.registration.scope}-`;
const cacheName = prefix + 'BUILD_ID';
const paths = ['index.html', 'app.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (event) =>
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(paths))),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const path = req.url.slice(self.registration.scope.length).split('?')[0] || 'index.html';
  if (!req.url.startsWith(self.registration.scope) || !paths.includes(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      return (await cache.match(path)) || fetch(req);
    })(),
  );
});
