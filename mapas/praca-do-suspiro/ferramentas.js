// Ferramentas no estilo do SketchUp: selecionar por região, agrupar, mover, girar e copiar em conjunto,
// alças para aumentar e diminuir, trena e caixa de medida para digitar o valor exato.
import { esc, arruma } from './medidas.js';

const RAD = Math.PI / 180, lim = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100;
const m2 = v => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const DICAS = {
  sel: 'Toque em uma peça para selecionar e arraste para mover.',
  regiao: 'Arraste um retângulo. Da esquerda para a direita pega o que ficar inteiro dentro; da direita para a esquerda, tudo o que ele tocar.',
  tamanho: 'Toque em uma peça e puxe os quadrados: lados e topo mudam uma medida, cantos de cima mudam a peça toda.',
  medir: 'Toque em dois pontos do chão para ver a distância.',
};

export class Ferramentas {
  constructor(c) { Object.assign(this, { c, varias: [], ferr: 'sel', dentro: null, ult: null, mv: null, es: null, rg: null, md: null, area: null, angV: -90, toque: matchMedia('(pointer:coarse)').matches }); }

  // ---------- seleção
  alvo() { const s = this.c.sel(); return s ? [s] : this.varias; }
  livres(l = this.alvo()) { return l.filter(i => !i.tr && !this.c.extra(i.t).cabo); }
  limpar() { if (this.varias.length) { this.varias = []; this.c.cena().realcar([]); } this.fecharCaixa(); }
  todos(g) { return this.c.mont().itens.filter(i => i.g === g); }
  inteiros(l) { const g = new Set(l.map(i => i.g).filter(q => q && q !== this.dentro)); return this.c.mont().itens.filter(i => l.includes(i) || g.has(i.g)); }
  clicar(it, soma, t = performance.now()) {
    const u = this.cl; this.cl = it.g ? { g: it.g, t } : null;
    if (!soma && it.g && this.dentro !== it.g && u?.g === it.g && t - u.t < 450) { this.cl = null; return this.abrirGrupo(it.g, it); }
    if (this.dentro && it.g !== this.dentro) this.dentro = null; const l = this.inteiros([it]); if (!soma) return this.escolher(l);
    const a = this.alvo(), tem = l.every(i => a.includes(i)); this.escolher(tem ? a.filter(i => !l.includes(i)) : [...a, ...l.filter(i => !a.includes(i))]);
  }
  abrirGrupo(g, it) { this.dentro = g; this.c.escolher(it || this.todos(g)[0]); this.c.avisar('Dentro do grupo: agora cada peça se mexe sozinha. Toque fora dele para sair.', 5000); }
  escolher(l) { l = [...new Set(l)]; if (l.length < 2) return this.c.escolher(l[0] || null); this.c.escolher(null, true); this.varias = l; this.angV = -90; this.c.cena().realcar(l.map(i => i.id)); this.c.mostrar('varias'); this.c.sobrepor(); }
  refrescar() { // depois de desfazer ou recarregar, religa a seleção às peças atuais
    if (!this.varias.length) return; const v = new Map(this.c.mont().itens.map(i => [i.id, i])), l = this.varias.map(i => v.get(i.id)).filter(Boolean); this.varias = l; if (l.length < 2) { this.varias = []; this.c.escolher(l[0] || null); } else this.c.cena().realcar(l.map(i => i.id));
  }
  usar(f) {
    this.ferr = f; this.md = this.rg = null; this.fecharCaixa(); for (const b of document.getElementById('ferr').children) b.setAttribute('aria-pressed', String(b.dataset.f === f)); document.getElementById('cv').dataset.f = f;
    this.c.avisar(f === 'tamanho' && this.alvo().length ? 'Puxe os quadrados para aumentar ou diminuir.' + (this.toque ? '' : ' Ctrl mantém o centro no lugar.') : DICAS[f], 5200); this.c.sobrepor();
  }

  // ---------- grupos
  agrupar() { const l = this.alvo(); if (l.length < 2) { this.c.avisar('Selecione duas ou mais peças para agrupar.'); return; } this.c.guardar(); const g = this.c.novoId(); for (const i of l) i.g = g; this.dentro = null; this.c.mudou(); this.c.avisar(`Grupo de ${l.length} peças. Toque em qualquer uma para pegar todas; dois toques para mexer em uma só.`, 5600); }
  desagrupar() { const g = new Set(this.alvo().map(i => i.g).filter(Boolean)); if (!g.size) return; this.c.guardar(); for (const i of this.c.mont().itens) if (g.has(i.g)) delete i.g; this.dentro = null; this.c.mudou(); this.c.avisar('Grupo desfeito. As peças continuam no lugar.'); }
  clones(l, dx, dy) { const g = new Map(), { LIM } = this.c; return l.map(i => { const n = { ...this.c.copia(i), id: this.c.novoId() }; delete n.tr; if (n.g) { if (!g.has(n.g)) g.set(n.g, this.c.novoId()); n.g = g.get(n.g); } n.x = r2(lim(n.x + dx, ...LIM.x)); n.y = r2(lim(n.y + dy, ...LIM.y)); return n; }); }
  entrar(l) { for (const n of l) { this.c.mont().itens.push(n); this.c.cena().por(n).then(() => { if (this.varias.includes(n)) this.c.cena().realcar(this.varias.map(i => i.id)); this.c.sobrepor(); }); } }
  duplicar() { const l = this.alvo().filter(i => !this.c.extra(i.t).cabo); if (!l.length) return; const B = this.caixa(l); this.c.guardar(); const larg = B.x1 - B.x0 + .6, alt = B.y1 - B.y0 + .6, n = this.clones(l, larg <= alt ? larg : 0, larg <= alt ? 0 : -alt); this.entrar(n); this.c.mudou(true); this.escolher(n); this.c.avisar(n.length + ' peças copiadas ao lado. Arraste para o lugar certo.'); }
  excluir() { const l = this.alvo().filter(i => !i.tr), tr = this.alvo().length - l.length; if (!l.length) { this.c.avisar('Estas peças estão travadas. Destrave para excluir.'); return; } this.c.guardar(); const s = new Set(l); this.c.mont().itens = this.c.mont().itens.filter(i => !s.has(i)); for (const i of l) this.c.cena().tirar(i.id); this.c.escolher(null, true); this.c.mudou(); this.c.avisar(l.length + ' peças excluídas.' + (tr ? ' As travadas ficaram.' : '')); }
  copiarArea() { const l = this.alvo().filter(i => !this.c.extra(i.t).cabo); if (!l.length) return; this.area = this.c.copia(l); this.c.avisar(l.length > 1 ? l.length + ' peças copiadas. Ctrl+V cola.' : 'Peça copiada. Ctrl+V cola.'); }
  colarArea() { if (!this.area) return; const B = { x: this.area.reduce((a, i) => a + i.x, 0) / this.area.length, y: this.area.reduce((a, i) => a + i.y, 0) / this.area.length }, p = this.sobre || this.c.centro(); this.c.guardar(); const n = this.clones(this.area, p.x - B.x, p.y - B.y); this.entrar(n); this.c.mudou(true); this.escolher(n); }

  // ---------- geometria
  proj() { const q = this.c.cena(), c = q.camLisa ? q.camLisa() : q.cam, r = this.c.cv.getBoundingClientRect(); return v => { const p = v.clone().applyMatrix4(c.matrixWorldInverse), ok = p.z < -c.near; p.applyMatrix4(c.projectionMatrix); return { x: (p.x + 1) / 2 * r.width, y: (1 - p.y) / 2 * r.height, ok }; }; }
  peca(it) { const e = this.c.cena().itens.get('a' + it.id); if (!e?.g) return null; const { lo, hi } = e.g.m, z0 = this.c.extra(it.t).cabo ? lo[2] : Math.max(lo[2], 0), M = e.o.matrixWorld, V = this.c.cena().con.target; return { lo: [lo[0], lo[1], z0], hi, M, w: (x, y, z) => V.clone().set(x, z, -y).applyMatrix4(M) }; }
  canto(P, a, b, c) { const f = (i, t) => P.lo[i] + (P.hi[i] - P.lo[i]) * t; return P.w(f(0, a), f(1, b), f(2, c)); }
  caixa(l) { const B = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }; for (const i of l) { const P = this.peca(i); if (!P) { B.x0 = Math.min(B.x0, i.x); B.x1 = Math.max(B.x1, i.x); B.y0 = Math.min(B.y0, i.y); B.y1 = Math.max(B.y1, i.y); B.z0 = Math.min(B.z0, 0); B.z1 = Math.max(B.z1, 1); continue; } for (let k = 0; k < 8; k++) { const q = this.canto(P, k & 1, k >> 1 & 1, k >> 2); B.x0 = Math.min(B.x0, q.x); B.x1 = Math.max(B.x1, q.x); B.y0 = Math.min(B.y0, -q.z); B.y1 = Math.max(B.y1, -q.z); B.z0 = Math.min(B.z0, q.y); B.z1 = Math.max(B.z1, q.y); } } return B; }
  meio(l = this.varias) { const B = this.caixa(l); return { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2, B }; }

  // ---------- mover (uma peça, várias ou um grupo)
  pegar(anc, e) { const l = this.livres(); if (!l.length || !l.includes(anc)) return false; const cv = this.c.cv.getBoundingClientRect(), s = this.proj()(this.c.cena().con.target.clone().set(anc.x, this.c.cena().chao(anc.x, anc.y) + .05, -anc.y)); this.mv = { anc, l: l.map(i => ({ i, x: i.x, y: i.y })), dx: e.clientX - cv.left - s.x, dy: e.clientY - cv.top - s.y, x0: anc.x, y0: anc.y, d: [0, 0] }; return true; }
  levar(e) {
    const m = this.mv, q = this.c.cena().solo(e.clientX - m.dx, e.clientY - m.dy); if (!q) return;
    if (!m.foi) { m.foi = 1; this.c.guardar(); if (e.ctrlKey || e.altKey || e.metaKey) { m.copia = 1; this.entrar(m.ficam = this.clones(m.l.map(o => o.i), 0, 0)); } }
    const g = this.c.grade(), d = [(g ? Math.round(q.x * 2) / 2 : q.x) - m.x0, (g ? Math.round(q.y * 2) / 2 : q.y) - m.y0]; if (e.shiftKey) { const a = (m.anc.r || 0) * RAD, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], p = d[0] * u[0] + d[1] * u[1], t = d[0] * v[0] + d[1] * v[1], w = Math.abs(p) > Math.abs(t) ? u : v, n = w === u ? p : t; d[0] = w[0] * n; d[1] = w[1] * n; m.eixo = w; } else m.eixo = null;
    this.deslocar(m.l, d); m.d = d; this.abrirCaixa(m.copia ? 'Cópia a' : 'Moveu', m2(Math.hypot(...d)), 'm');
  }
  deslocar(l, d) { const { LIM } = this.c; for (const k of [0, 1]) { const e = k ? 'y' : 'x', a = Math.max(...l.map(o => LIM[e][0] - o[e])), b = Math.min(...l.map(o => LIM[e][1] - o[e])); d[k] = lim(d[k], Math.min(a, 0), Math.max(b, 0)); } for (const o of l) { o.i.x = r2(o.x + d[0]); o.i.y = r2(o.y + d[1]); this.c.cena().mover(o.i); } }
  soltar() {
    const m = this.mv; this.mv = null; if (!m?.foi) return false; const n = Math.hypot(...m.d); this.c.mudou(true); if (n < .005) { this.fecharCaixa(); return true; } const u = [m.d[0] / n, m.d[1] / n];
    this.ult = { l: m.l, extra: [], aplicar: t => { const x = /^(\d+)\s*[x*]$/i.exec(t) || /^[x*]\s*(\d+)$/i.exec(t); if (x && m.copia) { const q = lim(+x[1], 1, 40); this.c.guardar(); this.tirarExtra(); const v = this.ult, d = [m.l[0].i.x - m.l[0].x, m.l[0].i.y - m.l[0].y]; for (let k = 2; k <= q; k++) v.extra.push(...this.clones(m.l.map(o => o.i), d[0] * (k - 1), d[1] * (k - 1))); this.entrar(v.extra); this.c.mudou(true); this.c.avisar(q + ' cópias em linha, com o mesmo espaço.'); return m2(Math.hypot(...d)); } const v = num(t); if (v === null) return null; this.c.guardar(); this.deslocar(m.l, [u[0] * v, u[1] * v]); this.c.mudou(true); return m2(v); } };
    this.abrirCaixa(m.copia ? 'Cópia a' : 'Moveu', m2(n), 'm', m.copia ? 'Digite a distância, ou 5x para repetir 5 vezes' : 'Digite a distância exata'); return true;
  }
  tirarExtra() { const s = new Set(this.ult.extra); if (!s.size) return; this.c.mont().itens = this.c.mont().itens.filter(i => !s.has(i)); for (const i of s) this.c.cena().tirar(i.id); this.ult.extra = []; }

  // ---------- girar em conjunto
  pegaGiro() { const m = this.meio(), R = Math.max(m.B.x1 - m.B.x0, m.B.y1 - m.B.y0) / 2 + 1.6, a = this.angV * RAD, V = this.c.cena().con.target; const x = m.x + Math.cos(a) * R, y = m.y + Math.sin(a) * R; return { o: V.clone().set(m.x, this.c.cena().chao(m.x, m.y), -m.y), p: V.clone().set(x, this.c.cena().chao(x, y) + .07, -y) }; }
  giroIni() { const m = this.meio(); this.gr = { x: m.x, y: m.y, a0: this.angV, l: this.livres().map(i => ({ i, x: i.x, y: i.y, r: i.r || 0 })) }; }
  giroMove(e) { const g = this.gr, q = this.c.cena().solo(e.clientX, e.clientY); if (!q) return; let d = Math.atan2(q.y - g.y, q.x - g.x) / RAD - g.a0; d = ((d + 540) % 360 + 360) % 360 - 180; d = this.c.grade() || e.shiftKey ? Math.round(d / 15) * 15 : Math.round(d); g.d = d; this.girar(g, d); this.angV = g.a0 + d; this.abrirCaixa('Girou', String(d), 'graus'); }
  girar(g, d) { const c = Math.cos(d * RAD), s = Math.sin(d * RAD), { LIM } = this.c; for (const o of g.l) { const x = o.x - g.x, y = o.y - g.y; o.i.x = r2(lim(g.x + x * c - y * s, ...LIM.x)); o.i.y = r2(lim(g.y + x * s + y * c, ...LIM.y)); o.i.r = ((o.r + d) % 360 + 360) % 360; this.c.cena().mover(o.i); } }
  giroFim() { const g = this.gr; this.gr = null; if (!g?.d) return; this.c.mudou(true); this.ult = { extra: [], aplicar: t => { const v = num(t); if (v === null) return null; this.c.guardar(); this.girar(g, v); this.angV = g.a0 + v; this.c.mudou(true); return String(v); } }; this.abrirCaixa('Girou', String(g.d), 'graus', 'Digite o ângulo exato'); }
  girarPor(d) { const l = this.livres(); if (!l.length) return; this.c.guardar(); const m = this.meio(l); this.girar({ x: m.x, y: m.y, l: l.map(i => ({ i, x: i.x, y: i.y, r: i.r || 0 })) }, d); this.angV += d; this.c.mudou(true); this.c.sobrepor(); }

  // ---------- alças de tamanho
  eixos(it) { const fy = this.c.cena().frenteY(it.t); return { larg: fy ? 0 : 1, prof: fy ? 1 : 0 }; }
  alcas() { // d: que direções a alça muda; p: onde ela fica na caixa da peça
    const s = this.c.sel(), q = []; if (this.ferr !== 'tamanho' || this.c.cmp()) return q; const V = this.c.cena().con.target;
    if (s) { if (s.tr) return q; const P = this.peca(s); if (!P) return q; const ex = this.c.extra(s.t), cabo = ex.cabo, fixa = { letreiro: 0, imagem: 0 }[s.t], poe = (d, a, b, c, t) => { if (fixa !== undefined && d[fixa] && !(d[0] && d[1] && d[2])) return; q.push({ d, t, w: this.canto(P, a, b, c), l: [a, b, c] }); };
      for (const a of [0, 1]) for (const b of [0, 1]) { poe([a * 2 - 1, b * 2 - 1, 1], a, b, 1, 'c'); if (!cabo && fixa === undefined) poe([a * 2 - 1, b * 2 - 1, 0], a, b, 0, 'b'); }
      if (!cabo) { poe([0, 0, 1], .5, .5, 1, 'f'); for (const a of [0, 1]) { poe([a * 2 - 1, 0, 0], a, .5, .5, 'f'); poe([0, a * 2 - 1, 0], .5, a, .5, 'f'); } } return q; }
    if (this.varias.length && this.livres().length) { const B = this.caixa(this.livres()); for (const x of [B.x0, B.x1]) for (const y of [B.y0, B.y1]) q.push({ d: [1, 1, 1], t: 'c', grupo: 1, B, w: V.clone().set(x, B.z1, -y) }); } return q;
  }
  puxar(h, e) {
    const s = this.proj()(h.w), cv = this.c.cv.getBoundingClientRect(), o = { h, dx: e.clientX - cv.left - s.x, dy: e.clientY - cv.top - s.y, f: 1 };
    if (h.grupo) { const B = h.B, C = { x: (B.x0 + B.x1) / 2, y: (B.y0 + B.y1) / 2 }; Object.assign(o, { C, A: h.w.clone().set(C.x, B.z0, -C.y), l: this.livres().map(i => ({ i, x: i.x, y: i.y, s: i.s || 1, h: i.h || 0 })) }); }
    else { const it = this.c.sel(), P = this.peca(it), cabo = this.c.extra(it.t).cabo, { larg, prof } = this.eixos(it), d = h.d, tres = d.every(Boolean), m = i => (P.lo[i] + P.hi[i]) / 2, op = i => cabo ? 0 : d[i] ? (h.l[i] ? P.lo[i] : P.hi[i]) : m(i), az = cabo || d[2] ? 0 : h.l[2] ? m(2) : P.lo[2], ei = tres || (d[2] && !d[0]) ? 2 : d[larg] ? larg : prof, E = esc(it);
      Object.assign(o, { it, d, tres, ei, E, P, A: P.w(op(0), op(1), az), Al: [op(0), op(1)], A0: P.w(d[0] ? 0 : m(0), d[1] ? 0 : m(1), az), x: it.x, y: it.y, s: it.s || 1, k: it.k ? [...it.k] : [1, 1, 1], dim: (ei === 2 ? P.hi[2] - (cabo ? P.lo[2] : 0) : P.hi[ei] - P.lo[ei]) * E[ei], nome: ei === 2 ? 'Altura' : ei === larg ? 'Largura' : 'Profundidade' }); }
    this.es = o; this.c.cena().prender(true);
  }
  esticar(e) {
    const o = this.es, r = this.c.cena().raio(e.clientX - o.dx, e.clientY - o.dy), cen = !o.C && (e.ctrlKey || e.metaKey), A = cen ? o.A0 : o.A, u = o.h.w.clone().sub(A), w = r.origin.clone().sub(A), D = r.direction, a = D.dot(D), b = D.dot(u), c = u.dot(u), dn = a * c - b * b; if (dn < 1e-6 * a * c) return; let f = (a * u.dot(w) - b * D.dot(w)) / dn;
    if (!o.foi) { if (Math.abs(f - 1) < .004) return; o.foi = 1; this.c.guardar(); }
    if (o.C) { f = lim(Math.round(f * 100) / 100, .1, 8); this.porGrupo(o, f); this.abrirCaixa('Conjunto', String(Math.round(f * 100)), '%'); } else { const p = this.c.grade() ? .1 : .05; f = lim(Math.round(o.dim * f / p) * p, .1, 60) / o.dim; this.porPeca(o, f, cen); this.abrirCaixa(o.nome, m2(o.dim * f), 'm'); } o.f = f; o.cen = cen;
  }
  porPeca(o, f, cen) {
    const { it, d, E } = o, N = E.map((v, i) => d[i] ? v * f : v); if (o.tres) it.s = o.s * f; else it.k = o.k.map((v, i) => d[i] ? v * f : v);
    if (!this.c.extra(it.t).cabo) { const X = cen ? 0 : o.Al[0] * (E[0] - N[0]), Y = cen ? 0 : o.Al[1] * (E[1] - N[1]), a = (it.r || 0) * RAD; it.x = o.x + X * Math.cos(a) - Y * Math.sin(a); it.y = o.y + X * Math.sin(a) + Y * Math.cos(a); this.c.prende(it); } this.c.cena().mover(it); this.c.numeros();
  }
  porGrupo(o, f) { const { LIM } = this.c; for (const q of o.l) { q.i.x = r2(lim(o.C.x + (q.x - o.C.x) * f, ...LIM.x)); q.i.y = r2(lim(o.C.y + (q.y - o.C.y) * f, ...LIM.y)); q.i.s = Math.round(q.s * f * 1e4) / 1e4; if (q.h) q.i.h = r2(q.h * f); this.c.cena().mover(q.i); } }
  largar() {
    const o = this.es; this.es = null; this.c.cena().prender(false); if (!o?.foi) return; const l = o.C ? o.l.map(q => q.i) : [o.it], feitas = l.filter(i => this.c.extra(i.t).feita); l.forEach(i => this.firmar(i)); this.c.mudou(true); this.c.painel(); this.c.sobrepor(); if (feitas.length) return this.fecharCaixa();
    this.ult = { extra: [], aplicar: t => { const v = num(t); if (!(v > 0)) return null; this.c.guardar(); if (o.C) { this.porGrupo(o, lim(v / 100, .1, 8)); } else { this.porPeca(o, lim(v, .1, 60) / o.dim, o.cen); this.firmar(o.it); } this.c.mudou(true); this.c.painel(); return o.C ? String(v) : m2(v); } }; this.abrirCaixa(o.C ? 'Conjunto' : o.nome, o.C ? String(Math.round(o.f * 100)) : m2(o.dim * o.f), o.C ? '%' : 'm', 'Digite a medida exata');
  }
  firmar(it) { // letreiro, foto e volume guardam a medida real; as outras, a proporção
    if (!this.c.extra(it.t).feita) { it.s = Math.round((it.s || 1) * 1e4) / 1e4; return arruma(it); } const [x, y, z] = esc(it); if (x === 1 && y === 1 && z === 1) return it; const g = v => Math.round(lim(v, .2, 40) * 100) / 100;
    if (it.t === 'letreiro') { const H = it.A || 1.3; it.L = g((it.L || 5) * y); it.A = g((H + .96) * z - .96); } else if (it.t === 'imagem') { const A = it.A || 3; it.L = g((it.L || A * (it.prop || 1)) * y); it.A = g(A * z); } else { it.P = g((it.P || 3) * x); it.L = g((it.L || 3) * y); it.A = g((it.A || 3) * z); } it.s = 1; delete it.k; this.c.cena().refazer(it).then(() => { this.c.sobrepor(); this.c.numeros(); }); return it;
  }
  // medida digitada no painel: eixo 0 profundidade, 1 largura, 2 altura (já trocados para quem tem a frente em y)
  medida(it, i, v) { const q = this.c.cena().caixaDe(it), at = i === 2 ? q.hi[2] - Math.max(q.lo[2], 0) : q.hi[i] - q.lo[i]; if (!(at > 0)) return; const k = it.k ? [...it.k] : [1, 1, 1]; k[i] *= lim(v, .1, 60) / at; it.k = k; }

  // ---------- organizar
  enfileirar(vao) {
    const l = this.livres(); if (l.length < 2) return; let P = null; for (const a of l) for (const b of l) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (!P || d > P.d) P = { a, b, d }; } let g = Math.atan2(P.b.y - P.a.y, P.b.x - P.a.x) / RAD; const base = l[0].r || 0, dif = ((g - base) % 90 + 90) % 90; if (dif < 14) g -= dif; else if (dif > 76) g += 90 - dif; const u = [Math.cos(g * RAD), Math.sin(g * RAD)];
    const q = l.map(i => { const C = this.peca(i); let a = 1e9, b = -1e9; const o = i.x * u[0] + i.y * u[1]; if (C) for (let k = 0; k < 4; k++) { const c = this.canto(C, k & 1, k >> 1, 0), p = c.x * u[0] - c.z * u[1] - o; a = Math.min(a, p); b = Math.max(b, p); } else a = b = 0; return { i, o, a, b, n: -i.x * u[1] + i.y * u[0] }; }).sort((a, b) => a.o - b.o); this.c.guardar(); let fim = q[0].o + q[0].b; const n = q[0].n;
    q.forEach((z, k) => { if (!k) return; const o = fim + vao - z.a; z.i.x = o * u[0] - n * u[1]; z.i.y = o * u[1] + n * u[0]; this.c.prende(z.i); this.c.cena().mover(z.i); fim = o + z.b; }); this.c.mudou(true); this.c.sobrepor(); this.c.avisar(`${l.length} peças em linha, com ${m2(vao)} m entre uma e outra.`);
  }

  // ---------- região e trena
  regiao() {
    const g = this.rg, x0 = Math.min(g.x0, g.x1), x1 = Math.max(g.x0, g.x1), y0 = Math.min(g.y0, g.y1), y1 = Math.max(g.y0, g.y1), toca = g.x1 < g.x0, p = this.proj(), l = [];
    for (const i of this.c.mont().itens) { if (i.tr || this.c.extra(i.t).cabo) continue; const P = this.peca(i); if (!P) continue; let a = 1e9, b = -1e9, c = 1e9, d = -1e9, ok = true; for (let k = 0; k < 8; k++) { const q = p(this.canto(P, k & 1, k >> 1 & 1, k >> 2)); ok &&= q.ok; a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } if (ok && (toca ? a < x1 && b > x0 && c < y1 && d > y0 : a >= x0 && b <= x1 && c >= y0 && d <= y1)) l.push(i); }
    const s = this.inteiros(l); this.escolher(g.soma ? [...this.alvo(), ...s] : s); this.c.avisar(s.length ? s.length + (s.length > 1 ? ' peças selecionadas.' : ' peça selecionada.') : 'Nenhuma peça inteira dentro do retângulo.');
  }
  ponto(e) { // chão sob o dedo, puxando para o canto de uma peça que estiver perto
    const cv = this.c.cv.getBoundingClientRect(), X = e.clientX - cv.left, Y = e.clientY - cv.top, p = this.proj(); let m = null; for (const i of this.c.mont().itens) { const P = this.peca(i); if (!P || this.c.extra(i.t).cabo) continue; for (let k = 0; k < 4; k++) { const c = this.canto(P, k & 1, k >> 1, 0), q = p(c), d = Math.hypot(q.x - X, q.y - Y); if (q.ok && d < (this.toque ? 20 : 11) && (!m || d < m.d)) m = { d, x: c.x, y: -c.z, ima: 1 }; } } return m || this.c.cena().solo(e.clientX, e.clientY);
  }
  marcarPonto(e) { const q = this.ponto(e); if (!q) return; if (!this.md || this.md.fim) { this.md = { a: q, b: q }; this.c.avisar('Agora toque no segundo ponto.'); } else { this.md.b = q; this.md.fim = 1; } this.medirCaixa(); this.c.sobrepor(); }
  medirCaixa() { const m = this.md; if (m) this.abrirCaixa('Distância', m2(Math.hypot(m.b.x - m.a.x, m.b.y - m.a.y)), 'm'); }

  // ---------- caixa de medida
  abrirCaixa(t, v, u, dica) { const k = document.getElementById('caixa'); k.hidden = false; document.getElementById('caixa-t').textContent = t; document.getElementById('caixa-u').textContent = u; const i = document.getElementById('caixa-v'); if (document.activeElement !== i) i.value = v; i.readOnly = !this.ult || !dica; i.title = dica || ''; const d = document.getElementById('caixa-d'); d.textContent = dica || ''; d.hidden = !dica; }
  fecharCaixa() { this.ult = null; const k = document.getElementById('caixa'); if (k) k.hidden = true; }
  digitado() { const i = document.getElementById('caixa-v'); if (!this.ult) return; const v = this.ult.aplicar(i.value.trim()); if (v === null) { this.c.avisar('Digite só o número. Ex.: 2,5'); i.select(); return; } i.value = v; this.c.cv.focus({ preventScroll: true }); this.c.numeros(); this.c.sobrepor(); }

  // ---------- teclado. Devolve true se usou a tecla
  tecla(e) {
    const c = e.ctrlKey || e.metaKey, t = e.key.toLowerCase(), l = this.alvo();
    if (c && t === 'a') { this.escolher(this.c.mont().itens.filter(i => !i.tr && !this.c.extra(i.t).cabo)); return true; } if (c && t === 'g') { e.shiftKey ? this.desagrupar() : this.agrupar(); return true; } if (c && t === 'c' && l.length && !String(getSelection())) { this.copiarArea(); return true; } if (c && t === 'v' && this.area) { this.colarArea(); return true; }
    if (!c && this.ult && /^[\d]$/.test(e.key)) { const i = document.getElementById('caixa-v'); i.focus(); i.value = e.key; return true; }
    if (e.key === 'Escape') { if (this.rg || this.md) { this.rg = this.md = null; this.fecharCaixa(); this.c.sobrepor(); return true; } if (this.dentro && l.length) { const g = this.dentro; this.dentro = null; this.escolher(this.todos(g)); return true; } if (this.ferr !== 'sel' && !l.length) { this.usar('sel'); return true; } return false; }
    if (!c && !e.altKey && this.c.cena().modo !== 'pe' && { ' ': 1, s: 1, t: 1, b: 1 }[t]) { if (t === ' ' && e.target !== this.c.cv) return false; this.usar({ ' ': 'sel', s: 'tamanho', t: 'medir', b: 'regiao' }[t]); return true; }
    if (!this.varias.length) return false; if (c && t === 'd') { this.duplicar(); return true; } if (e.key === 'Delete' || e.key === 'Backspace') { this.excluir(); return true; } if (!c && t === 'r') { this.girarPor(e.shiftKey ? -15 : 15); return true; }
    const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (s && e.target === this.c.cv) { const q = e.shiftKey ? .1 : .5, a = this.c.olhar(); this.passo((s[0] * Math.cos(a) - s[1] * Math.sin(a)) * q, (s[0] * Math.sin(a) + s[1] * Math.cos(a)) * q); return true; } return false;
  }
  passo(dx, dy, dz = 0) { const l = this.livres(); if (!l.length) { this.c.avisar('Estas peças estão travadas.'); return; } this.c.guardar(); if (dz) for (const i of l) i.h = r2(lim((i.h || 0) + dz, -1, 12)); this.deslocar(l.map(i => ({ i, x: i.x, y: i.y })), [dx, dy]); this.c.mudou(true); this.c.sobrepor(); }

  // ---------- desenho por cima da praça
  desenhar() {
    const S = document.getElementById('sobre'), l = this.alvo(), q = this.c.cena(); if (!S) return; if (this.c.cmp() || !q || (!l.length && !this.rg && !this.md)) { if (S.childNodes.length) S.replaceChildren(); this.hs = null; return; }
    const p = this.proj(), pa = (P, f = true) => P.every(o => o.ok) ? 'M' + P.map(o => o.x.toFixed(1) + ' ' + o.y.toFixed(1)).join('L') + (f ? 'Z' : '') : '', at = (t, o) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in o) e.setAttribute(k, o[k]); return e; }, V = q.con.target, N = [];
    if (this.varias.length) { let d = ''; for (const i of this.varias) { const P = this.peca(i); if (P) d += pa([[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => p(this.canto(P, a, b, 0)))); } N.push(at('path', { d, class: 's-peca' })); const B = this.caixa(this.varias), z = this.ferr === 'tamanho' ? [B.z0, B.z1] : [B.z0]; N.push(at('path', { d: z.map(h => pa([[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]].map(([x, y]) => p(V.clone().set(x, h, -y))))).join(''), class: 's-grupo' })); }
    else if (l[0] && this.ferr === 'tamanho') { const P = this.peca(l[0]); if (P) { let d = ''; for (const c of [0, 1]) d += pa([[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => p(this.canto(P, a, b, c)))); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) d += pa([p(this.canto(P, a, b, 0)), p(this.canto(P, a, b, 1))], false); N.push(at('path', { d, class: 's-caixa' })); } }
    if (this.rg) { const g = this.rg; N.push(at('rect', { x: Math.min(g.x0, g.x1), y: Math.min(g.y0, g.y1), width: Math.abs(g.x1 - g.x0), height: Math.abs(g.y1 - g.y0), class: 's-regiao' + (g.x1 < g.x0 ? ' toca' : '') })); }
    if (this.md) { const [a, b] = [this.md.a, this.md.b].map(o => p(V.clone().set(o.x, q.chao(o.x, o.y) + .05, -o.y))); if (a.ok && b.ok) { N.push(at('path', { d: pa([a, b], false), class: 's-trena' }), at('circle', { cx: a.x, cy: a.y, r: 5, class: 's-pt' }), at('circle', { cx: b.x, cy: b.y, r: 5, class: 's-pt' })); const t = at('text', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 12, class: 's-num' }); t.textContent = m2(Math.hypot(this.md.b.x - this.md.a.x, this.md.b.y - this.md.a.y)) + ' m'; N.push(t); } }
    this.hs = []; const min = this.toque ? 27 : 14, R = this.toque ? 9 : 6, ord = { f: 0, c: 1, b: 2 }; for (const h of this.alcas().sort((a, b) => ord[a.t] - ord[b.t])) { const o = p(h.w); if (!o.ok || this.hs.some(k => Math.hypot(k.x - o.x, k.y - o.y) < min)) continue; this.hs.push({ ...h, x: o.x, y: o.y }); N.push(at('rect', { x: o.x - R, y: o.y - R, width: R * 2, height: R * 2, class: 's-alca ' + h.t })); } S.replaceChildren(...N);
  }
  alcaEm(e) { if (!this.hs?.length) return null; const cv = this.c.cv.getBoundingClientRect(), x = e.clientX - cv.left, y = e.clientY - cv.top; let m = null; for (const h of this.hs) { const d = Math.hypot(h.x - x, h.y - y); if (d < (this.toque ? 24 : 12) && (!m || d < m.q)) m = { h, q: d }; } return m?.h; }

  // ---------- painel de várias peças
  painel(b) {
    const { el, nome } = this.c, l = this.varias, g = new Set(l.map(i => i.g || i.id)), umGrupo = g.size === 1 && l[0]?.g, bt = (t, f, q = {}) => el('button', { textContent: t, onclick: f, ...q }), nm = (id, v, t, q = {}) => el('label', { className: 'campo', style: 'margin:0' }, t, el('input', { type: 'number', id, value: v, step: .1, inputMode: 'decimal', ...q })); b.textContent = '';
    const c = new Map(); for (const i of l) c.set(nome(i), (c.get(nome(i)) || 0) + 1); const B = this.caixa(l), tr = l.every(i => i.tr), val = id => { const v = parseFloat(String(document.getElementById(id).value).replace(',', '.')); return Number.isFinite(v) ? v : 0; };
    b.append(el('h2', { textContent: umGrupo ? `Grupo de ${l.length} peças` : l.length + ' peças selecionadas' }), el('p', { textContent: [...c].slice(0, 6).map(([n, q]) => q > 1 ? q + ' × ' + n : n).join(', ') + (c.size > 6 ? ` e mais ${c.size - 6} tipos` : '') + `. Ocupam ${m2(B.x1 - B.x0)} × ${m2(B.y1 - B.y0)} m.` }));
    const giros = () => [bt('Girar −15°', () => this.girarPor(-15)), bt('Girar +15°', () => this.girarPor(15))]; b.append(el('div', { className: 'acoes' }, umGrupo ? bt('Desagrupar', () => this.desagrupar(), { className: 'forte' }) : bt('Agrupar', () => this.agrupar(), { className: 'forte' }), ...(umGrupo ? [bt('Abrir o grupo', () => this.abrirGrupo(umGrupo), { title: 'Mexer em uma peça do grupo sem desfazer' })] : []), bt('Duplicar', () => this.duplicar()), bt('Excluir', () => this.excluir()), bt(tr ? 'Destravar' : 'Travar', () => { this.c.guardar(); for (const i of l) if (tr) delete i.tr; else i.tr = 1; this.c.mudou(); }), ...(umGrupo ? [] : giros())), umGrupo ? el('div', { className: 'lin', style: 'margin-top:7px' }, ...giros()) : '');
    if (!umGrupo && l.some(i => i.g)) b.append(el('div', { className: 'lin', style: 'margin-top:8px' }, bt('Desfazer os grupos da seleção', () => this.desagrupar())));
    b.append(el('h3', { textContent: 'Deslocar juntas' }), el('div', { className: 'tres' }, nm('v-x', 0, 'Leste (m)'), nm('v-y', 0, 'Norte (m)'), nm('v-h', 0, 'Subir (m)')), el('div', { className: 'lin', style: 'margin-top:8px' }, bt('Deslocar', () => this.passo(val('v-x'), val('v-y'), val('v-h')))));
    b.append(el('h3', { textContent: 'Pôr em linha' }), el('p', { textContent: 'Alinha pela primeira peça e deixa o mesmo espaço entre todas, contado de telhado a telhado ou de base a base.' }), el('div', { className: 'lin', style: 'margin-top:8px;align-items:end' }, nm('v-vao', .5, 'Vão entre as peças (m)', { min: 0, max: 20 }), bt('Pôr em linha', () => this.enfileirar(Math.max(0, val('v-vao'))))));
    b.append(el('div', { className: 'lin', style: 'margin-top:8px' }, bt('Deixar todas com o mesmo giro', () => { const q = this.livres(); if (!q.length) return; this.c.guardar(); for (const i of q) { i.r = q[0].r; this.c.cena().mover(i); } this.c.mudou(true); this.c.sobrepor(); })), el('div', { className: 'lin', style: 'margin-top:18px' }, bt('Concluir', () => this.c.escolher(null), { className: 'forte' })));
  }
}
const num = t => { const v = parseFloat(String(t).replace(',', '.')); return Number.isFinite(v) ? v : null; };
