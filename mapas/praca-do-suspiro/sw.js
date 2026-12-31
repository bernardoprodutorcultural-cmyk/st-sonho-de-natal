// Guarda no aparelho os arquivos pesados da praça (maquete, peças, fotos) para o app abrir rápido.
const V = 'suspiro-2026-12-31', PESADO = /\.(bin|jpg|mp3)$/;
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith('suspiro-') && n !== V) || n === 'm3d-suspiro').map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !PESADO.test(u.pathname)) return;
  e.respondWith(caches.open(V).then(async c => { const h = await c.match(e.request); if (h) return h; const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()).catch(() => { }); return r; }));
});
