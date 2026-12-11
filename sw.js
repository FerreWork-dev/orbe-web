/* Orbe — version web installable : tout est gardé sur l'appareil après la première visite,
   l'appli s'ouvre donc sans réseau. Chaque ouverture vérifie en arrière-plan s'il y a du neuf :
   la nouvelle version s'affiche à l'ouverture suivante. */
const CACHE = 'orbe-v3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icon.svg', 'css/app.css', 'fonts/outfit.woff2',
  'vendor/capacitor.js', 'vendor/capacitor-app.js', 'vendor/three.min.js',
  'js/icons.js', 'js/art.js', 'js/data.js', 'js/charts.js', 'js/gl.js', 'js/views.js', 'js/sheets.js', 'js/coach.js', 'js/app.js',
  ...Array.from({ length: 10 }, (_, i) => `img/rings/${i}.webp`),
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
