/* Only /free/ clients are controlled. Never caches API or planner records. */
const VERSION = '43d71b0ed4999a2c0f5a';
const PREFIX = 'beyond-free-assets-';
const CACHE = PREFIX + VERSION;
const ASSETS = ["./styles.css?rev=43d71b0ed4999a2c0f5a", "./styles/clean-surfaces.css?rev=43d71b0ed4999a2c0f5a", "./styles/more-menu.css?rev=43d71b0ed4999a2c0f5a", "./styles/install-share.css?rev=43d71b0ed4999a2c0f5a", "./features/install-share.js?rev=43d71b0ed4999a2c0f5a", "./features/appearance.js?rev=43d71b0ed4999a2c0f5a", "./styles/appearance.css?rev=43d71b0ed4999a2c0f5a", "./styles/planner-output.css?rev=43d71b0ed4999a2c0f5a", "./features/planner-output.js?rev=43d71b0ed4999a2c0f5a", "./features/planner-output-model.js?rev=43d71b0ed4999a2c0f5a", "./features/planner-output-pages.js?rev=43d71b0ed4999a2c0f5a", "./features/workbook.js?rev=43d71b0ed4999a2c0f5a", "./assets/boot/beyond-planner-intro-v8.jpg?rev=43d71b0ed4999a2c0f5a", "./assets/boot/beyond-planner-intro-v8.mp4?rev=43d71b0ed4999a2c0f5a", "./app.js?rev=43d71b0ed4999a2c0f5a", "./device-store.js?rev=43d71b0ed4999a2c0f5a", "./bootstrap.js?rev=43d71b0ed4999a2c0f5a", "./free.css?rev=43d71b0ed4999a2c0f5a", "./icon.svg?rev=43d71b0ed4999a2c0f5a", "./icon-180.png?rev=43d71b0ed4999a2c0f5a", "./icon-192.png?rev=43d71b0ed4999a2c0f5a", "./icon-512.png?rev=43d71b0ed4999a2c0f5a", "./index.html?rev=43d71b0ed4999a2c0f5a", "./manifest.webmanifest?rev=43d71b0ed4999a2c0f5a"];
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
