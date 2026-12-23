// Fayllardan biri o'zgarsa, VERSION ni oshiring: telefonlar shunda yangisini oladi.
const VERSION = 1;
const PREFIX = 'zal-daftari-', CACHE = PREFIX + VERSION;
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/model.js', 'js/store.js', 'js/catalog.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const full = (p) => new URL(p, self.registration.scope).href;

async function fill() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL.map((p) => new Request(full(p), { cache: 'reload' })));
}
async function complete() {
  const have = new Set((await (await caches.open(CACHE)).keys()).map((r) => r.url));
  return SHELL.every((p) => have.has(full(p)));
}
self.addEventListener('install', (e) => e.waitUntil(fill().then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // Shu manzilda boshqa ilovalar ham bor: faqat o'zimizning eski nusxalar o'chadi.
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
// Nusxani boshqa ilova yoki brauzer o'chirib yuborgan bo'lsa, internet borida qayta to'ldiriladi.
self.addEventListener('message', (e) => {
  if (e.data !== 'tekshir') return;
  e.waitUntil((async () => {
    try { if (!(await complete())) await fill(); e.source.postMessage('tayyor'); } catch { /* internet yo'q */ }
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request.mode === 'navigate' ? full('index.html') : e.request, { ignoreSearch: true });
    return hit ?? fetch(e.request);
  })());
});
