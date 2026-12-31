// Editor da Praça do Suspiro dentro do sistema da Alternativa Cultural.
// Troca os recursos que só existem no Claude (banco, envio de imagem, salvar arquivo)
// pelos do sistema: login e banco do Firebase, e o salvar do próprio navegador.
const RAIZ = '../../', PRE = 'empresa_m3d_suspiro_', IDLE = 4 * 3600e3;
const dentro = self.top !== self;
const porta = (t, p, bt, fn) => {
  let d = document.getElementById('porta'); if (!d) { d = document.createElement('div'); d.id = 'porta'; document.body.append(d); }
  d.replaceChildren(); const lg = document.createElement('img'); lg.alt = 'Alternativa Cultural'; lg.src = RAIZ + 'assets/brand/alternativa-cultural-horizontal-cor-fundo-escuro.svg'; d.append(lg); const h = document.createElement('h2'); h.textContent = t; const q = document.createElement('p'); q.textContent = p; d.append(h, q);
  if (bt) { const b = document.createElement('button'); b.className = 'forte'; b.textContent = bt; b.onclick = fn; d.append(b); }
  return d;
};
const andamento = (t, f) => { let d = document.getElementById('porta'); if (!d || !d.querySelector('progress')) { d = porta('Preparando a praça', t); const pr = document.createElement('progress'); pr.max = 1; pr.value = 0; pr.style.cssText = 'width:min(340px,76vw);height:10px;accent-color:#F9A23F'; d.append(pr); } d.querySelector('p').textContent = t; d.querySelector('progress').value = f; };

// ---------- arquivos do editor: ficam no banco (coleção m3d_arquivos, só administradores) e são guardados neste aparelho
const COL = 'm3d_arquivos', MAPA = 'suspiro', CACHE = 'm3d-suspiro', BASE = new URL('./', location.href).href, PARTE = 700000;
const b64de = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const b64para = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
const guarda = (c, f, bytes) => c.put(BASE + f.n, new Response(new Blob([bytes], { type: f.t }), { headers: { 'Content-Type': f.t, 'Content-Length': String(bytes.length) } }));
const fila = async (itens, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < itens.length) { const k = i++; await fn(itens[k], k); } })); };
async function servico() {
  if (!('serviceWorker' in navigator) || !self.caches) throw { m: 'Este navegador não consegue guardar os arquivos do editor. Use o Chrome ou o Edge atualizados, fora do modo anônimo.' };
  await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) { await new Promise(r => { navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }); setTimeout(r, 3000); }); }
  if (!navigator.serviceWorker.controller) { let ja = 0; try { ja = +sessionStorage.getItem('m3d-rl') || 0; sessionStorage.setItem('m3d-rl', String(ja + 1)); } catch { ja = 9; } if (ja < 2) { location.reload(); await new Promise(() => { }); } throw { m: 'Não foi possível preparar o editor neste navegador. Feche a aba e abra de novo.' }; }
}
async function arquivos(B) {
  await servico(); let man;
  try { man = await B.get(COL, MAPA + '__manifesto'); } catch (e) { throw { m: e?.code === 'permission-denied' ? 'O banco ainda não libera os arquivos do editor. Publique as regras novas do Firestore no console do Firebase e abra de novo.' : 'Não foi possível ler os arquivos do editor no banco. Confira a internet e tente de novo.' }; }
  if (!man || location.hash === '#instalar') { await instalar(B, man); try { history.replaceState(null, '', location.pathname); } catch { } return; }
  let c = await caches.open(CACHE); const vr = await c.match(BASE + '__versao'); if ((vr ? await vr.text() : '') !== man.v) { await caches.delete(CACHE); c = await caches.open(CACHE); await c.put(BASE + '__versao', new Response(man.v)); }
  const falta = []; for (const f of man.files) if (!(await c.match(BASE + f.n))) falta.push(f); if (!falta.length) return;
  const tot = falta.reduce((a, f) => a + f.s, 0); let ok = 0; const mb = x => (x / 1e6).toFixed(0);
  andamento('Baixando os arquivos da praça para este aparelho. Só acontece na primeira vez ou quando há versão nova.', 0);
  await fila(falta, 4, async f => { const ps = []; for (let k = 0; k < f.p; k++) { const d = await B.get(COL, `${MAPA}__${man.v}__${f.i}__${k}`); if (!d || typeof d.d !== 'string') throw { m: 'Os arquivos do editor estão incompletos no banco. Instale o pacote de novo pelo botão “Instalar ou atualizar arquivos” na aba Mapas 3D.' }; const a = b64de(d.d); ps.push(a); ok += a.length; andamento(`Baixando os arquivos da praça: ${mb(ok)} de ${mb(tot)} MB`, ok / tot); } const u = new Uint8Array(f.s); let o = 0; for (const a of ps) { u.set(a, o); o += a.length; } await guarda(c, f, u); });
}
// instalação: o administrador escolhe o pacote (.acpack) e ele vai, em partes, para o banco
function instalar(B, ant) {
  return new Promise(feito => {
    const d = porta(ant ? 'Atualizar os arquivos da praça' : 'Instalar os arquivos da praça', (ant ? 'Versão instalada: ' + ant.v + '. ' : 'Os arquivos deste editor ainda não estão no banco. ') + 'Escolha o pacote “editor-praca-do-suspiro.acpack”. Ele é enviado para o banco do sistema e fica acessível só para administradores logados.');
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.acpack'; inp.setAttribute('aria-label', 'Pacote do editor'); inp.style.cssText = 'color:#fff;max-width:80vw'; d.append(inp);
    if (ant) { const b = document.createElement('button'); b.textContent = 'Continuar sem atualizar'; b.onclick = () => { location.hash = ''; location.reload(); }; d.append(b); }
    inp.onchange = async () => { const arq = inp.files[0]; if (!arq) return; try {
      andamento('Lendo o pacote…', 0); const buf = new Uint8Array(await arq.arrayBuffer());
      if (new TextDecoder().decode(buf.subarray(0, 8)) !== 'ACPACK01') throw { m: 'Esse arquivo não é um pacote do editor.' };
      const hl = new DataView(buf.buffer).getUint32(8, true), cab = JSON.parse(new TextDecoder().decode(buf.subarray(12, 12 + hl))); if (cab.mapa !== MAPA || !Array.isArray(cab.files)) throw { m: 'Esse pacote é de outro mapa.' };
      let pos = 12 + hl; const files = cab.files.map((f, i) => { const o = { n: f.n, t: f.t, s: f.s, i, p: Math.max(1, Math.ceil(f.s / PARTE)), ini: pos }; pos += f.s; return o; }); if (pos !== buf.length) throw { m: 'O pacote está incompleto. Baixe de novo.' };
      await caches.delete(CACHE); const c = await caches.open(CACHE), tot = buf.length - 12 - hl; let ok = 0; const partes = [];
      for (const f of files) for (let k = 0; k < f.p; k++) partes.push([f, k]);
      await fila(partes, 3, async ([f, k]) => { const a = buf.subarray(f.ini + k * PARTE, Math.min(f.ini + (k + 1) * PARTE, f.ini + f.s)); await B.set(COL, `${MAPA}__${cab.v}__${f.i}__${k}`, { d: b64para(a) }); ok += a.length; andamento(`Enviando para o banco: ${(ok / 1e6).toFixed(0)} de ${(tot / 1e6).toFixed(0)} MB. Não feche esta tela.`, ok / tot); });
      for (const f of files) await guarda(c, f, buf.subarray(f.ini, f.ini + f.s)); await c.put(BASE + '__versao', new Response(cab.v));
      await B.set(COL, MAPA + '__manifesto', { v: cab.v, em: Date.now(), files: files.map(({ n, t, s, i, p }) => ({ n, t, s, i, p })) });
      if (ant && ant.v !== cab.v) { andamento('Removendo a versão anterior…', 1); const velhas = []; for (const f of ant.files || []) for (let k = 0; k < f.p; k++) velhas.push(`${MAPA}__${ant.v}__${f.i}__${k}`); await fila(velhas, 4, id => B.del(COL, id).catch(() => { })); }
      try { const im = await createImageBitmap(await (await c.match(BASE + 'entrada.jpg')).blob()), cv = document.createElement('canvas'); cv.width = 720; cv.height = Math.round(720 * im.height / im.width); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); const capa = cv.toDataURL('image/webp', .8), m = (await B.get('config', 'empresa_mapas')) || {}; await B.set('config', 'empresa_mapas', { ...m, itens: { ...(m.itens || {}), 'praca-do-suspiro': { ...((m.itens || {})['praca-do-suspiro'] || {}), capa } } }); } catch { }
      feito();
    } catch (e) { console.warn('instalar', e); const p = porta('Não deu certo', e?.m || (e?.code === 'permission-denied' ? 'O banco recusou a gravação. Publique as regras novas do Firestore no console do Firebase e tente de novo.' : 'O envio parou no meio. Confira a internet e escolha o pacote de novo; o que já subiu é reaproveitado.'), 'Tentar de novo', () => location.reload()); }
    };
  });
}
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
  const ligar = () => { if (ligado) return; ligado = true; B.subscribe('config', (o, fc) => { cache = o; deCache = fc; ouv.forEach(f => f()); if (!fc) semear(); }, e => ouv.forEach(f => f(e || Error('banco')))); };
  const pf = c => PRE + (c === 'montagens' ? 'mont_' : 'peca_');
  // as montagens feitas na versão do Claude entram uma única vez
  async function semear() {
    if (semeado || !cache || cache[PRE + 'semente']) return; semeado = true;
    try { const s = await (await fetch('montagens.json')).json(); for (const [id, m] of Object.entries(s)) if (!cache[PRE + 'mont_' + id]) await B.set('config', PRE + 'mont_' + id, { em: m.em || 0, j: JSON.stringify(m) }); await B.set('config', PRE + 'semente', { em: Date.now() }); } catch (e) { semeado = false; }
  }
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
    ja = true;
    // usar o editor conta como atividade: a sessão do sistema não cai no meio do trabalho
    let t0 = 0; const toca = () => { const n = Date.now(); if (n - t0 > 30000) { t0 = n; try { localStorage.setItem('ac-last', String(n)); } catch { } } }; ['pointerdown', 'keydown', 'wheel'].forEach(e => addEventListener(e, toca, { passive: true })); toca();
    try { await arquivos(B); } catch (e) { console.warn('arquivos', e); porta('O editor não abriu', e?.m || 'Não foi possível preparar os arquivos da praça. Tente de novo.', 'Tentar de novo', () => location.reload()); return; }
    document.getElementById('porta')?.remove(); try { sessionStorage.removeItem('m3d-rl'); } catch { }
    const N = nuvem(B); self.claude = { use: n => Promise.resolve(N[n] || null) };
    await import('./app.js');
  });
})();
