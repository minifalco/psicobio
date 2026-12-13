// Caché sin conexión: la app y los datos se guardan al primer uso; se actualizan en segundo plano.
const V = 'psicobio-202612131157';
const CORE = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'data/questions.json', 'data/explicaciones.json', 'icons/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const fresh = /\.(json|js|css|html)$|\/$/.test(new URL(e.request.url).pathname);
    if (fresh) return fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
