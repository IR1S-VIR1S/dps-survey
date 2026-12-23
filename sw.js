// Offline copy of the survey page. Answers never pass through this file: requests to the workbook go straight
// to the network and are never cached. Only this survey's own old caches (sts-... and the old dps-...) are cleared, never another
// app's on the same site.
const CACHE = 'sts-ef8c431ea498';
const FILES = ["./","boot.js","index.html","app.js","app.css","logic.js","qrcode.js","manifest.webmanifest","icon-192.png","icon-512.png","icon-maskable-512.png","apple-touch-icon.png","pi.html","pi.js","stats.js","pi.css","pi.webmanifest","pi-icon-192.png","pi-icon-512.png","pi-apple-touch-icon.png"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && (k.indexOf('sts-') === 0 || k.indexOf('dps-') === 0)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request).catch(() => caches.open(CACHE).then((c) => c.match('index.html')))));
});
