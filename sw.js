// The play build is self-contained. Cache only this game's own shell.
const root = new URL(self.registration.scope);
const cacheName = 'territory-tactics-shell-' + root.pathname + '-v1';
const shell = root.href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(shell, {cache:'reload'}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  const page = new URL(request.url);
  if (page.origin !== root.origin || (page.pathname !== root.pathname && page.pathname !== root.pathname+'index.html')) return;
  const network = fetch(request, {cache:'no-cache'});
  event.waitUntil(network.then(async response => {
    if (response.ok && !response.redirected && response.headers.get('Content-Type')?.startsWith('text/html')) {
      const copy=response.clone();
      try { await (await caches.open(cacheName)).put(shell,copy); } catch {}
    }
  }).catch(()=>{}));
  event.respondWith(network.then(async response => {
    if (response.ok || response.status<500) return response;
    return await (await caches.open(cacheName)).match(shell) ?? response;
  }).catch(async ()=>await (await caches.open(cacheName)).match(shell) ?? Response.error()));
});
