// Editor da Praça do Suspiro dentro do sistema da Alternativa Cultural.
// Troca os recursos que só existem no Claude (banco, envio de imagem, salvar arquivo)
// pelos do sistema: login e banco do Firebase, e o salvar do próprio navegador.
const RAIZ = '../../', PRE = 'empresa_m3d_suspiro_', IDLE = 4 * 3600e3;
const dentro = self.top !== self;
const porta = (t, p, bt, fn) => {
  let d = document.getElementById('porta'); if (!d) { d = document.createElement('div'); d.id = 'porta'; document.body.append(d); }
  d.replaceChildren(); const lg = document.createElement('img'); lg.alt = 'Alternativa Cultural'; lg.src = RAIZ + 'assets/brand/alternativa-cultural-horizontal-cor-fundo-escuro.svg'; d.append(lg); const h = document.createElement('h2'); h.textContent = t; const q = document.createElement('p'); q.textContent = p; d.append(h, q);
  if (bt) { const b = document.createElement('button'); b.className = 'forte'; b.textContent = bt; b.onclick = fn; d.append(b); }
};
// barra: voltar ao sistema, marca e o modo de trabalho
const rapida = (() => { try { return localStorage.getItem('suspiro-modo') !== 'cheio'; } catch { return true; } })();
(() => {
  const topo = document.getElementById('topo'), bt = (t, id) => { const b = document.createElement('button'); b.textContent = t; b.id = id; return b; };
  const lg = document.createElement('img'); lg.id = 'logo'; lg.alt = 'Alternativa Cultural'; lg.src = RAIZ + 'assets/brand/alternativa-cultural-simbolo-fundo-escuro.svg'; topo.prepend(lg);
  if (dentro) { const v = bt('← Mapas 3D', 'voltar'); v.onclick = () => parent.postMessage({ m3d: 'fechar' }, location.origin); topo.prepend(v); }
  const m = bt('Edição rápida', 'rapida'); m.setAttribute('aria-pressed', String(rapida));
  m.title = rapida ? 'Ligada: a praça fica mais simples (menos vegetação, sem neve e sem piso molhado) para mexer nas peças com agilidade. Clique para ver com todos os detalhes.' : 'Desligada: a praça aparece com todos os detalhes, para apresentar e salvar imagem. Clique para voltar à edição rápida.';
  m.onclick = () => { m.disabled = true; try { localStorage.setItem('suspiro-modo', rapida ? 'cheio' : 'leve'); } catch { } const a = document.getElementById('aviso'); if (a) { a.textContent = rapida ? 'Abrindo com todos os detalhes…' : 'Voltando à edição rápida…'; a.hidden = false; } setTimeout(() => location.reload(), 1500); };
  topo.insertBefore(m, document.getElementById('desfaz'));
  if (dentro) { const a = bt('', 'janela'); a.className = 'ic'; a.title = 'Abrir como app, em janela própria'; a.setAttribute('aria-label', a.title); a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-8 8M18 14v6H4V6h6"/></svg>'; a.onclick = () => open(location.href, '_blank', 'noopener'); topo.append(a); }
})();
const irLogin = () => { (dentro ? self.top : self).location.href = new URL(RAIZ + '#mapas-3d', location.href).href; };
const pronto = () => new Promise(ok => { if ('STBackend' in self) return ok(self.STBackend); addEventListener('st-backend-ready', () => ok(self.STBackend), { once: true }); setTimeout(() => ok(self.STBackend || null), 20000); });

function nuvem(B) {
  const ouv = new Set(); let cache = null, deCache = true, ligado = false, semeado = false;
  const ligar = () => { if (ligado) return; ligado = true; B.subscribe('config', (o, fc) => { cache = o; deCache = fc; ouv.forEach(f => f()); if (!fc) { semear(); semearP(); } }, e => ouv.forEach(f => f(e || Error('banco')))); };
  const pf = c => PRE + (c === 'montagens' ? 'mont_' : 'peca_');
  // as montagens feitas na versão do Claude entram uma única vez
  async function semear() {
    if (semeado || !cache || cache[PRE + 'semente']) return; semeado = true;
    try { const s = await (await fetch('montagens.json')).json(); for (const [id, m] of Object.entries(s)) if (!cache[PRE + 'mont_' + id]) await B.set('config', PRE + 'mont_' + id, { em: m.em || 0, j: JSON.stringify(m) }); await B.set('config', PRE + 'semente', { em: Date.now() }); } catch (e) { semeado = false; }
  }
  // peças modeladas fora do editor (pecas.json) entram uma vez cada no banco de peças
  let semP = false; async function semearP() { if (semP || !cache) return; semP = true; try { const ja = cache[PRE + 'sementep']?.ids || [], s = await (await fetch('pecas.json')).json(), nv = Object.keys(s).filter(id => !ja.includes(id)); if (!nv.length) return; for (const id of nv) { const f = s[id]; await B.set('config', PRE + 'peca_' + id, { em: f.em || 0, j: JSON.stringify({ nome: f.nome, receita: JSON.stringify(f.receita), altura: f.altura || 0, desc: '', ref: '', de: '', nota: f.nota || '', aviso: '', em: f.em || 0 }) }); } await B.set('config', PRE + 'sementep', { em: Date.now(), ids: [...ja, ...nv] }); } catch (e) { semP = false; } }
  const db = {
    doc(path) { const [c, id] = path.split('/'); return { set: d => B.set('config', pf(c) + id, { em: d.em || 0, j: JSON.stringify(d) }), delete: () => B.del('config', pf(c) + id) }; },
    collection(c) { return { onSnapshot(cb, err) { const p = pf(c); const f = e => { if (e) { err && err(e); return; } if (!cache) return; const docs = []; for (const k in cache) if (k.startsWith(p)) { let d; try { d = JSON.parse(cache[k].j); } catch { continue; } docs.push({ id: k.slice(p.length), data: () => JSON.parse(JSON.stringify(d)) }); } cb({ docs, metadata: { fromCache: deCache } }); }; ouv.add(f); ligar(); if (cache) f(); return () => ouv.delete(f); } }; }
  };
  // imagens postas na praça: guardadas no banco, reduzidas, para abrirem em qualquer aparelho
  const reduz = async (blob, k) => { const im = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const b = await new Promise(o => c.toBlob(o, 'image/webp', .9)); return new Promise((o, n) => { const r = new FileReader(); r.onload = () => o(r.result); r.onerror = n; r.readAsDataURL(b); }); };
  const aqui = {};
  const assets = { async upload(blob) { let u = ''; for (const k of [1, .75, .55, .4]) { u = await reduz(blob, k); if (u.length < 880000) break; } if (u.length >= 880000) throw Error('imagem grande demais'); const id = 'fs' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await B.set('config', PRE + 'img_' + id, { em: Date.now(), d: u }); aqui[id] = u; return { id, url: u }; } };
  const deUrl = u => { const [h, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: (h.match(/data:([^;]+)/) || [])[1] || 'image/webp' }); };
  self.__m3dBlob = async id => { ligar(); for (let i = 0; i < 40 && !aqui[id] && !(cache && !deCache); i++) await new Promise(r => setTimeout(r, 250)); const u = aqui[id] || cache?.[PRE + 'img_' + id]?.d; return u ? deUrl(u) : null; };
  const downloads = { async save({ filename, data }) { const b = data instanceof Blob ? data : new Blob([data]), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename || 'arquivo'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); } };
  return { db, assets, downloads };
}

(async () => {
  const B = await pronto();
  if (!B) { porta('Sem conexão com o sistema', 'Não foi possível falar com o banco de dados. Confira a internet e abra de novo.', 'Tentar de novo', () => location.reload()); return; }
  let ja = false;
  B.onAuth(async u => {
    if (ja) { if (!u) irLogin(); return; }
    let ult = 0; try { ult = +localStorage.getItem('ac-last') || 0; } catch { }
    if (!u || !ult || Date.now() - ult > IDLE) { porta('Entre no sistema', 'O editor abre para quem está logado no sistema da Alternativa Cultural.', 'Ir para o login', irLogin); return; }
    const papel = await B.papel(u.email);
    if (papel !== 'admin') { porta('Acesso restrito', 'Os Mapas 3D estão liberados só para administradores do sistema.', 'Voltar ao sistema', irLogin); return; }
    ja = true; document.getElementById('porta')?.remove();
    // usar o editor conta como atividade: a sessão do sistema não cai no meio do trabalho
    let t0 = 0; const toca = () => { const n = Date.now(); if (n - t0 > 30000) { t0 = n; try { localStorage.setItem('ac-last', String(n)); } catch { } } }; ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, toca, { passive: true })); toca();
    const N = nuvem(B); self.claude = { use: n => Promise.resolve(N[n] || null) };
    await import('./app.js');
  });
  if ('serviceWorker' in navigator && !dentro) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
