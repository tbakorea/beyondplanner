/* Only /free/ clients are controlled. Never caches API or planner records. */
const VERSION = 'cba71e36e58bba2ee7d4';
const PREFIX = 'beyond-free-assets-';
const CACHE = PREFIX + VERSION;
const ASSETS = ["./styles.css?rev=cba71e36e58bba2ee7d4", "./styles/clean-surfaces.css?rev=cba71e36e58bba2ee7d4", "./styles/more-menu.css?rev=cba71e36e58bba2ee7d4", "./features/workbook.js?rev=cba71e36e58bba2ee7d4", "./assets/boot/beyond-planner-intro-v8.jpg?rev=cba71e36e58bba2ee7d4", "./assets/boot/beyond-planner-intro-v8.mp4?rev=cba71e36e58bba2ee7d4", "./app.js?rev=cba71e36e58bba2ee7d4", "./device-store.js?rev=cba71e36e58bba2ee7d4", "./bootstrap.js?rev=cba71e36e58bba2ee7d4", "./free.css?rev=cba71e36e58bba2ee7d4", "./icon.svg?rev=cba71e36e58bba2ee7d4", "./icon-180.png?rev=cba71e36e58bba2ee7d4", "./icon-192.png?rev=cba71e36e58bba2ee7d4", "./icon-512.png?rev=cba71e36e58bba2ee7d4", "./index.html?rev=cba71e36e58bba2ee7d4", "./manifest.webmanifest?rev=cba71e36e58bba2ee7d4"];
const root = new URL('./', self.location.href);
const absolute = ASSETS.map(path => new URL(path, root).href);
const index = new URL(`./index.html?rev=${VERSION}`, root).href;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const existed = (await caches.keys()).includes(CACHE);
    const cache = await caches.open(CACHE);
    try { await cache.addAll(absolute.map(url => new Request(url, {cache: 'reload', credentials: 'omit'}))); }
    catch (error) { if (!existed) await caches.delete(CACHE); throw error; }
  })());
});
self.addEventListener('activate', event => { event.waitUntil((async () => {
  const old = (await caches.keys()).filter(name => name.startsWith(PREFIX) && name !== CACHE);
  await Promise.all(old.slice(0, Math.max(0, old.length - 2)).map(name => caches.delete(name)));
  await self.clients.claim();
})()); });
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_FREE_UPDATE') void self.skipWaiting();
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin === root.origin && url.pathname.startsWith('/api/')) {
    event.respondWith(new Response('Free edition has no account or AI API', {status: 403})); return;
  }
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  if (event.request.method !== 'GET') { event.respondWith(new Response('Read only', {status: 405})); return; }
  if (url.pathname.endsWith('/ads.json') || url.pathname.endsWith('/sw.js')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith((async () => {
      const controller = new AbortController(); const timer = setTimeout(()=>controller.abort(),2500);
      try {
        const response = await fetch(event.request,{signal:controller.signal});
        if (!response.ok) throw new Error('Offline fallback'); return response;
      } catch { return (await caches.open(CACHE)).match(index); }
      finally { clearTimeout(timer); }
    })());
    return;
  }
  event.respondWith((async () => {
    const names = (await caches.keys()).filter(name => name.startsWith(PREFIX));
    for (const name of [CACHE, ...names.filter(name => name !== CACHE)]) {
      const cached = await (await caches.open(name)).match(event.request, {ignoreSearch: !url.search});
      if (cached) return cached;
    }
    return fetch(event.request);
  })());
});
