// Os arquivos do editor não ficam no site: vêm do banco (só para administradores logados) e são guardados neste aparelho.
// Este serviço entrega esses arquivos guardados quando a página os pede.
const CACHE = 'm3d-suspiro', PUB = /^(|index\.html|site\.js|sw\.js|manifest\.webmanifest|icone-\d+\.png|vendor\/.*)$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('suspiro-')).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), esc = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== esc.origin || !u.pathname.startsWith(esc.pathname)) return;
  const rel = u.pathname.slice(esc.pathname.length); if (PUB.test(rel)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(esc.href + rel)).then(r => r || new Response('', { status: 404, statusText: 'Arquivo do editor ainda não instalado' })));
});
