// Service Worker: sempre busca a versão mais nova na rede,
// ignorando o cache HTTP do navegador.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req, { cache: 'no-store' }).catch(async () => {
      const cache = await caches.open('mpj-fallback');
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      throw new Error('Sem conexão');
    }),
  );
});
