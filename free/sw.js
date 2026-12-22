/* Only /free/ clients are controlled. Never caches API or planner records. */
const VERSION = '63213308119450dffdf9';
const PREFIX = 'beyond-free-assets-';
const CACHE = PREFIX + VERSION;
const ASSETS = ["./styles.css?rev=63213308119450dffdf9", "./styles/clean-surfaces.css?rev=63213308119450dffdf9", "./styles/more-menu.css?rev=63213308119450dffdf9", "./features/workbook.js?rev=63213308119450dffdf9", "./assets/boot/beyond-planner-intro-v8.jpg?rev=63213308119450dffdf9", "./assets/boot/beyond-planner-intro-v8.mp4?rev=63213308119450dffdf9", "./app.js?rev=63213308119450dffdf9", "./device-store.js?rev=63213308119450dffdf9", "./bootstrap.js?rev=63213308119450dffdf9", "./free.css?rev=63213308119450dffdf9", "./icon.svg?rev=63213308119450dffdf9", "./icon-180.png?rev=63213308119450dffdf9", "./icon-192.png?rev=63213308119450dffdf9", "./icon-512.png?rev=63213308119450dffdf9", "./index.html?rev=63213308119450dffdf9", "./manifest.webmanifest?rev=63213308119450dffdf9"];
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
    event.respondWith(fetch(event.request).then(response => {
      if (!response.ok) throw new Error('Offline fallback'); return response;
    }).catch(async () => (await caches.open(CACHE)).match(index)));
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
