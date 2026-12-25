/* Only /free/ clients are controlled. Never caches API or planner records. */
const VERSION = '4b72daef71f2aea2500b';
const PREFIX = 'beyond-free-assets-';
const CACHE = PREFIX + VERSION;
const ASSETS = ["./styles.css?rev=4b72daef71f2aea2500b", "./styles/clean-surfaces.css?rev=4b72daef71f2aea2500b", "./styles/more-menu.css?rev=4b72daef71f2aea2500b", "./styles/install-share.css?rev=4b72daef71f2aea2500b", "./features/install-share.js?rev=4b72daef71f2aea2500b", "./styles/planner-output.css?rev=4b72daef71f2aea2500b", "./features/planner-output.js?rev=4b72daef71f2aea2500b", "./features/planner-output-model.js?rev=4b72daef71f2aea2500b", "./features/planner-output-pages.js?rev=4b72daef71f2aea2500b", "./features/workbook.js?rev=4b72daef71f2aea2500b", "./assets/boot/beyond-planner-intro-v8.jpg?rev=4b72daef71f2aea2500b", "./assets/boot/beyond-planner-intro-v8.mp4?rev=4b72daef71f2aea2500b", "./app.js?rev=4b72daef71f2aea2500b", "./device-store.js?rev=4b72daef71f2aea2500b", "./bootstrap.js?rev=4b72daef71f2aea2500b", "./free.css?rev=4b72daef71f2aea2500b", "./icon.svg?rev=4b72daef71f2aea2500b", "./icon-180.png?rev=4b72daef71f2aea2500b", "./icon-192.png?rev=4b72daef71f2aea2500b", "./icon-512.png?rev=4b72daef71f2aea2500b", "./index.html?rev=4b72daef71f2aea2500b", "./manifest.webmanifest?rev=4b72daef71f2aea2500b"];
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
