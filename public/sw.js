// Keeps a copy of the whole game on the device so it opens and plays offline.
// Page and game code: newest version when online, saved copy when offline or the network is slow.
// Library, fonts and icons: saved copy first. Raise CACHE when you replace one of those files.
const CACHE = 'loose-bolt-3';
const FILES = [
  '/', '/manifest.webmanifest',
  '/js/sim.js', '/js/audio.js', '/js/pwa.js', '/js/look.js', '/js/models.js', '/js/game.js',
  '/vendor/three-0.149.0.min.js',
  '/fonts/lilita-one-latin-400.woff2', '/fonts/tilt-neon-latin-400.woff2', '/fonts/nunito-latin-700.woff2', '/fonts/nunito-latin-800.woff2',
  '/icons/robot-32.png', '/icons/robot-48.png', '/icons/robot-apple-180.png', '/icons/robot-192.png', '/icons/robot-512.png'
];
const STABLE = /^\/(vendor|fonts|icons|screenshots)\//;

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const page = req.mode === 'navigate';
  if (page && url.pathname !== '/' && url.pathname !== '/index.html') return;
  const key = page ? '/' : req;

  const saved = () => caches.match(key, { ignoreSearch: true });
  const fresh = () => fetch(req).then(res => {
    if (res.ok && res.type === 'basic' && !res.redirected) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return res;
  });

  if (STABLE.test(url.pathname)) { e.respondWith(saved().then(r => r || fresh())); return; }
  const net = fresh(); e.waitUntil(net.catch(() => {}));
  const slow = new Promise(ok => setTimeout(ok, 2500)).then(saved);
  e.respondWith(Promise.race([net.catch(saved), slow.then(r => r || net)]).then(r => r || net));
});
