// A praça nas medidas tiradas das imagens do drone: pisos, desníveis, guias, canteiros, estação, coreto da estação e mobiliário.
import * as T from 'three';
import { AREA, U, lim, mix, suave, dentro, distSeg, ruido, fbm, cristas, sorte, RAD, v3 } from './base.js';
import { M } from './malha.js';
import { matPiso } from './materiais.js';
import { NF } from './plantas.js';

// ---------- contornos medidos (x leste, y norte, em metros)
export const P = {
  laje: [[-3.7, 28], [-4, 16], [-5.2, 15.8], [-5.2, 9.8], [-5.3, 0], [-5.5, -6], [-5.9, -13.4], [-6.3, -17], [-6.6, -21.5], [-6.9, -30], [-6.9, -34.6], [3, -34.8], [5.6, -34], [8, -32.2], [9.1, -29.4], [7.8, -26.5], [5, -23.8], [10.6, -9], [12.2, -8.4], [14.2, 7], [15.1, 9], [20.6, 25.4], [18, 30.2], [15.2, 32], [9, 33.2], [-3, 33.4], [-3.2, 28]],
  nf: [[-5.3, 9.7], [-15.2, 1.5], [-14.9, -1.9], [-10.7, -5.2], [-13.3, -8.7], [-6, -13.4]],
  fosso: [[-15, -2], [-10.8, -5.2], [-13.6, -9.2], [-19.2, -8.4], [-18.6, -5.4]],
  caminho: [[-62, 13.6], [-46, 12.4], [-30, 13.2], [-28, 12.2], [-20, 11.2], [-10, 11.2], [-8, 10.6], [-18, 2.5], [-18.5, -1.3], [-15.3, -2], [-15.2, 1.5], [-5.2, 9.8], [-4.2, 15.6], [-5.3, 16], [-26, 16.7], [-30, 15.8], [-46, 15], [-62, 16.4]],
  patio: [[-28.5, -1.2], [-15.2, -2], [-19, -7], [-13.6, -9.2], [-10, -11.7], [-6.2, -13.3], [-6.5, -21.4], [-12.4, -17], [-16.5, -14.5], [-27, -26], [-29.5, -23], [-22, -12], [-29, -11]],
  jardim: [[-62, 29.6], [-3.7, 28.4], [-4, 16], [-5.2, 9.8], [-5.3, 0], [-5.9, -13.4], [-6.6, -21.5], [-6.9, -30], [-20, -31], [-28, -29.3], [-40, -30], [-50, -22], [-58, -10], [-64, -2], [-64.5, 14]],
  ilha: [[5, -23.9], [7.7, -26.6], [8.8, -29.2], [8, -30.8], [3.3, -30.8], [3.5, -26.5]],
  cant1: [[20.3, 25.2], [19.3, 21], [17, 14.6], [14.9, 9.1], [13.7, 9.5], [15.2, 15], [17, 20.4]],
  cant2: [[13.8, 8.1], [14, 6.6], [12.9, 0], [11.9, -6.4], [10.4, -8.2], [7, -11], [6.4, -10.8], [7.7, -7], [9.6, 0], [11.6, 7.2]],
  cant3: [[5.5, -12.9], [6, -13.6], [4.5, -18.2], [1.7, -22.6], [1.1, -22.4], [2, -19.4]],
  hexa: [[24.6, -33.4], [23.4, -26], [24, -21], [26.4, -14], [29.2, -7], [31.8, 0], [33.6, 6], [35.4, 11.2], [68, 11.2], [68, -23], [52, -25], [44, -24.6], [31, -24.6], [28, -27], [27.6, -33.6]],
  deque: [[36, 11.6], [38.8, 22.8], [68, 22.4], [68, 11.4]],
  redondo: Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 2 * Math.PI; return [42.3 + Math.cos(a) * 5, 2.1 + Math.sin(a) * 4.9]; }),
  matop: [[31.6, 9.6], [34, 5.4], [36.5, 4], [38.6, 6.8], [41, 8.4], [41, 10.6], [36, 10.8]],
  matosul: [[27.8, -33.8], [28.4, -27.4], [31, -25], [44, -25], [52, -25.4], [66, -24], [67, -44], [40, -44]],
  calcP: [[21, -20], [20.7, -25], [21.9, -30], [24.5, -33.8], [27.6, -33.6], [24.6, -33], [23.4, -26], [24, -21], [26.4, -14], [29.2, -7], [31.8, 0], [33.6, 6], [35.4, 11.2], [38.8, 22.8], [36.6, 23], [33.4, 14], [31, 7], [28.6, 0], [26, -7], [23.4, -14]],
  calcS: [[-64, -5], [-58, -13], [-50, -25], [-40, -33.4], [-20, -33.1], [-8.5, -34.6], [-6.9, -34.6], [-6.9, -30], [-20, -31], [-28, -29.3], [-40, -30], [-50, -22], [-58, -10], [-64, -2]],
  calcN: [[-72, 42.6], [-6.3, 42.6], [-6, 42.4], [9.6, 42.4], [9.6, 41.2], [18.6, 41], [20.2, 42], [20.8, 44], [20.8, 56], [-72, 56]],
  lote: [[25.9, 40], [27.4, 37], [29, 36.2], [57, 34.8], [58.6, 33.4], [66, 33], [66, 48], [26, 48]],
  calcSul: [[-20, -44], [-6, -43.5], [16, -43.4], [30, -40.6], [68, -44], [88, -46], [88, -56], [-26, -56]],
  gramaS: [[-26, -47], [-20, -44.6], [-8, -44.6], [-8, -56], [-27, -56]],
  oesteC: [[-72, -6], [-66, -12], [-56, -26], [-46, -37], [-37, -40.6], [-31, -44], [-36, -56], [-72, -56]],
  pracaCol: [[-31, 45], [0, 45], [0, 56], [-31, 56]],
  adro: [[4.4, 44.2], [19, 44.2], [19, 52], [4.4, 52]],
};
// patamares planos: bordas nítidas, cobertas por um tampo próprio
const ret = (x, y, w, h, r = 0) => { const c = Math.cos(r * RAD), s = Math.sin(r * RAD); return [[-w, -h], [w, -h], [w, h], [-w, h]].map(([a, b]) => [x + (a * c - b * s) / 2, y + (a * s + b * c) / 2]); };
const faixa = (a, b, l) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD; return ret((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]), l, d); };
// 0 paralelepípedo, 1 laje, 2 grama, 3 calçada, 4 bloquete sextavado, 5 terra, 8 asfalto
const CLASSES = [[1, P.laje], [2, P.jardim], [3, P.calcS], [0, P.caminho], [2, P.nf], [3, P.patio], [8, P.fosso], [5, ret(-23.4, 4.6, 5.6, 4.4, 12)], [5, ret(-16.8, 8.2, 2.6, 2.4)], [2, P.ilha], [5, P.cant1], [5, P.cant2], [5, P.cant3], [3, P.calcP], [4, P.hexa], [3, P.deque], [2, P.matop], [5, P.redondo], [2, P.matosul], [3, P.calcN], [3, P.pracaCol], [3, P.adro], [2, [[5, 45], [7.6, 45], [7.6, 48], [5, 48]]], [3, P.lote], [2, [[29, 44], [58, 44], [58, 56], [27, 56]]], [3, ret(4.3, 37.6, 8.6, 9.4)], [3, P.calcSul], [2, P.gramaS], [3, P.oesteC], [8, [[-72, -60], [-72, -2], [-66, -12], [-56, -26], [-46, -37], [-37, -40.6], [-31, -44], [-36, -56]]], [3, [[-72, -56], [-64, -46], [-60, -44.6], [-42, -56]]]];
export const TAMPOS = [[P.laje, .05], [P.hexa, .24], [P.deque, .80], [P.redondo, .82], [P.cant1, .42], [P.cant2, .42], [P.cant3, .42], [P.ilha, .20], [P.lote, -.10], [P.calcN, -.10], [P.adro, -.08], [ret(4.3, 37.6, 8.6, 9.4), -.18], [P.calcSul, -.10], [P.gramaS, -.06], [P.fosso, -.12]];
const MARCAS = [];
for (let i = 0; i < 8; i++) MARCAS.push([6, ret(4.6, 34.2 + i * 1.02, 4.1, .5)]);
for (let i = 0; i < 15; i++) MARCAS.push([6, ret(8.1 + i * 1.05, -32.3, .52, 4.7, -4)]);
for (let i = 0; i < 7; i++) MARCAS.push([6, ret(2.1, -36.2 - i * 1.02, 3.9, .5)], [6, ret(19.6, -35.9 - i * 1.02, 4.4, .5)]);
MARCAS.push([6, ret(10.2, 37.3, .3, 7.4)], [6, ret(3.8, 31.6, 8.6, .2, -3)], [6, faixa([47, 23.2], [61.6, 22.9], .2)]);
for (let i = 0; i < 7; i++) MARCAS.push([6, faixa([46.8, 24 + i * 1.33], [i > 5 ? 52.4 : 56.8, 23.6 + i * 1.33], .14)]);
for (const [a, b] of [[[10.6, -9.1], [15.2, -10.5]], [[9.8, -12], [14, -13.3]], [[8.6, -14.7], [13.8, -16.2]], [[7.3, -17.6], [12.2, -19]], [[5.7, -20.8], [9.8, -23]], [[10.6, -9.1], [5, -23.4]]]) MARCAS.push([7, faixa(a, b, .13)]);
MARCAS.push([6, ret(-3, 32.9, 1.4, 1.4)]);

export class Praca {
  constructor() { this.mapa(); this.alturas(); }
  mapa() {
    const W = this.W = 2048, H = this.H = Math.round(2048 * AREA[3] / AREA[2]), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), k = W / AREA[2];
    const A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), pinta = (p, f) => { x.fillStyle = f; x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo']((q[0] - AREA[0]) * k, (q[1] - AREA[1]) * k)); x.closePath(); x.fill(); };
    [[A, 0, 1], [A, 1, 2], [A, 2, 3], [A, 3, 4], [B, 0, 5], [B, 1, 6], [B, 2, 7], [B, 3, 8]].forEach(([t, ch, id]) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); if (id === 6 || id === 7) { for (const [q, p] of MARCAS) if (q === id) pinta(p, '#fff'); } else for (const [q, p] of CLASSES) pinta(p, q === id ? '#fff' : '#000'); const d = x.getImageData(0, 0, W, H).data; for (let i = 0, j = ch; i < d.length; i += 4, j += 4) t[j] = d[i]; });
    this.A = A; this.B = B; const tx = d => { const t = new T.DataTexture(d, W, H); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
    this.u = { uA: { value: tx(A) }, uB: { value: tx(B) }, uMR: { value: new T.Vector4(...AREA) } };
  }
  classe(x, y) { const k = this.W / AREA[2], i = lim((x - AREA[0]) * k | 0, 0, this.W - 1), j = lim((y - AREA[1]) * k | 0, 0, this.H - 1), o = (j * this.W + i) * 4, a = this.A, b = this.B; return a[o] > 127 ? 1 : a[o + 1] > 127 ? 2 : a[o + 2] > 127 ? 3 : a[o + 3] > 127 ? 4 : b[o] > 127 ? 5 : b[o + 3] > 127 ? 8 : 0; }
  base(x, y) { // desnível do terreno
    for (let i = TAMPOS.length - 1; i >= 0; i--) if (dentro(TAMPOS[i][0], x, y)) return TAMPOS[i][1]; return this.solo(x, y);
  }
  solo(x, y) {
    const g = (a, b, r, s, h) => h * Math.exp(-(((x - a) / r) ** 2 + ((y - b) / s) ** 2)); let j = 1e9; const q = P.jardim; for (let i = 0; i < q.length; i++) j = Math.min(j, distSeg(x, y, q[i], q[(i + 1) % q.length])); const nj = dentro(P.jardim, x, y) ? suave(0, 5, j) : 0;
    const c = this.classe(x, y); let z = -.27 + (nj ? .30 + nj * (g(-38, -15, 15, 12, 1.55) + g(-46, 14, 14, 13, .95) + (ruido(x * .16, y * .16) - .5) * .22 * suave(-8, -20, x)) : 0);
    if (nj && x > -30 && x < -12 && y < 0 && y > -27 && (c === 3 || c === 8)) z = .03; if (c === 0 && nj) z -= .06; if (c === 1) return -.27; if (dentro(P.nf, x, y)) return .30 + .25 * suave(-5, -13, x); if (c === 5 && x > 0 && x < 22) return .42; if (dentro(P.ilha, x, y)) return .24;
    if (x > 20 && dentro(P.deque, x, y)) return .80; if (dentro(P.redondo, x, y)) return .82; if (dentro(P.matop, x, y)) return .55; if (c === 4 || dentro(P.matosul, x, y)) return .24; if (dentro(P.calcP, x, y)) return mix(-.12, .1, suave(-30, 10, y)); if (dentro(P.ilha, x, y)) return .2;
    if (y > 41 && x < 21) return dentro(P.pracaCol, x, y) ? .02 : -.10; if (x > 38 && y > 22 && y < 34) return mix(-.22, .05, suave(40, 62, x)); if (nj <= 0 && c === 3) return -.12; return z;
  }
  alturas() { const d = this.d = .5, nx = this.nx = AREA[2] / d + 1, ny = this.ny = AREA[3] / d + 1, z = this.z = new Float32Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) z[j * nx + i] = this.base(AREA[0] + i * d, AREA[1] + j * d);
    const zt = this.zt = new Float32Array(z), fora = [], X = i => AREA[0] + i * d, Y = j => AREA[1] + j * d; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = X(i), y = Y(j); for (const [p, t] of TAMPOS) if (dentro(p, x, y)) { let e = 9; for (let k = 0; k < p.length; k++) e = Math.min(e, distSeg(x, y, p[k], p[(k + 1) % p.length])); zt[j * nx + i] = e > 1.1 ? t - .10 : Math.min(t - .10, p === P.deque || p === P.redondo ? .16 : -.32); } } }
  h(x, y) { const u = lim((x - AREA[0]) / this.d, 0, this.nx - 1.001), v = lim((y - AREA[1]) / this.d, 0, this.ny - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, z = this.z, n = this.nx; if (x < AREA[0] || x > AREA[0] + AREA[2] || y < AREA[1] || y > AREA[1] + AREA[3]) return longe(x, y); return mix(mix(z[j * n + i], z[j * n + i + 1], a), mix(z[(j + 1) * n + i], z[(j + 1) * n + i + 1], a), b); }
  piso() {
    const { nx, ny, d } = this, z = this.zt, g = new T.BufferGeometry(), p = new Float32Array(nx * ny * 3), I = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const n = j * nx + i; p.set([AREA[0] + i * d, z[n], -(AREA[1] + j * d)], n * 3); if (i && j) { const a = n - nx - 1, b = n - nx, c = n, e = n - 1; Math.abs(z[a] - z[c]) < Math.abs(z[b] - z[e]) ? I.push(a, b, c, a, c, e) : I.push(a, b, e, b, c, e); } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); const mt = matPiso(this.u), o = new T.Mesh(g, mt); o.frustumCulled = false;
    const q = [], n = [], J = []; TAMPOS.forEach(([c, t], k) => { const b = q.length / 3, f = T.ShapeUtils.triangulateShape(c.map(v => new T.Vector2(...v)), []); for (const v of c) { q.push(v[0], t + k * .0004, -v[1]); n.push(0, 1, 0); } for (const v of f) { const [A, B, C] = v.map(i => c[i]), s = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); s > 0 ? J.push(b + v[0], b + v[1], b + v[2]) : J.push(b + v[0], b + v[2], b + v[1]); } }); const gt = new T.BufferGeometry(); gt.setAttribute('position', new T.Float32BufferAttribute(q, 3)); gt.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); gt.setIndex(J); const ot = new T.Mesh(gt, mt); ot.frustumCulled = false; o.add(ot); return o;
  }

  // ---------- guias, muretas, grades e construções da praça
  obras(m, tx) {
    const h = (x, y) => this.h(x, y), fita = (q, l, za, zb, o = {}) => { for (let i = 0; i < q.length - (o.aberta ? 1 : 0); i++) { const a = q[i], b = q[(i + 1) % q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2)); for (let s = 0; s < n; s++) { const f = t => [mix(a[0], b[0], t), mix(a[1], b[1], t)], p = f(s / n), r = f((s + 1) / n), g = Math.atan2(r[1] - p[1], r[0] - p[0]) / RAD, z = o.z ?? Math.max(h(...p), h(...r)); m.em((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, g, 0).caixa(0, 0, z + za, L / n + l * .7, l, zb - za); if (o.col && s === 0) { m.em((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, g).bate(0, 0, L, l); } } } m.em(); };
    // guias de concreto e muretas brancas
    m.tinta('#8f8c84', M.concreto, .85); fita(P.laje.slice(10, 12), .16, -.5, .03, { aberta: 1, z: .05 }); fita(P.laje.slice(16, 26), .16, -.5, .03, { aberta: 1, z: .05 }); fita(P.calcN.slice(0, 8), .16, -.4, .02, { aberta: 1 }); fita(P.calcP.slice(14).concat(P.calcP.slice(0, 5)), .16, -.4, .02, { aberta: 1 }); fita(P.calcS.slice(0, 6), .16, -.4, .02, { aberta: 1 }); fita(P.calcSul.slice(0, 6), .16, -.4, .03, { aberta: 1 }); fita(P.lote.slice(0, 5), .16, -.4, .05, { aberta: 1 }); fita(P.oesteC.slice(0, 7), .16, -.4, .03, { aberta: 1 });
    m.tinta('#c08a12', M.pintura, .7); fita([[3, -34.82], [5.6, -34.02], [8, -32.2], [9.12, -29.4], [7.8, -26.5]], .19, -.5, .045, { aberta: 1, z: .05 }); fita([[20.98, -20], [20.68, -25], [21.88, -30], [24.4, -33.7]], .19, -.4, .035, { aberta: 1 });
    m.tinta('#d9d8d0', M.reboco, .8); fita(P.cant1, .22, -.6, .16, { col: 1, z: .42 }); fita(P.cant2, .22, -.6, .16, { col: 1, z: .42 }); fita(P.cant3, .22, -.6, .16, { col: 1, z: .42 });
    fita([[-5.35, 9.6], [-15.2, 1.5], [-14.9, -1.4]], .24, -.5, .28, { aberta: 1, col: 1 }); fita([[-5.35, 9.6], [-5.45, 0], [-5.6, -6], [-6, -13.3]], .34, -.5, .42, { aberta: 1, z: .05, col: 1 }); fita([[-6, -13.4], [-10, -11.8]], .2, -.5, .12, { aberta: 1 }); fita([[-14.9, -1.9], [-10.7, -5.2], [-13.4, -8.8]], .2, -.9, .10, { aberta: 1, col: 1 }); fita([[-14.6, .9], [-13.2, 0]], .22, -.3, .2, { aberta: 1 }); fita([[-9.4, -3], [-5.8, -5.9]], .22, -.3, .28, { aberta: 1 });
    fita([[-6.6, -21.4], [-6.9, -30], [-16.4, -29.6]], .18, -.4, .14, { aberta: 1 }); fita([[-12.5, -17], [-6.5, -21.4]], .18, -.4, .14, { aberta: 1 }); fita([[-13.2, -17.2], [-13.4, -20], [-16.4, -29.5]], .16, -.4, .1, { aberta: 1 });
    fita([[-64, -2], [-58, -10], [-50, -22], [-40, -30], [-28, -29.3], [-20.4, -31]], .24, -.8, .42, { aberta: 1, col: 1 }); fita([[-62, 29.6], [-3.8, 28.4]], .22, -.6, .22, { aberta: 1, col: 1 });
    // muro de pedra e gradil do lado do poço
    m.tinta('#9a968c', M.pedra, .9); fita([[24.7, -32.6], [23.5, -26], [24.1, -21], [26.5, -14]], .3, -.7, .55, { aberta: 1, z: .1, col: 1 }); fita([[29.6, -6.2], [31.9, 0], [33.7, 6], [35.5, 11.2]], .32, -.7, .62, { aberta: 1, z: .1, col: 1 }); fita([[35.6, 11.4], [38.8, 22.8], [46, 22.7]], .3, -1.2, .02, { aberta: 1, z: .82 }); fita(P.redondo, .34, -.8, .14, { col: 1, z: .82 }); fita([[36, 11.4], [52, 11.4]], .3, -.8, .02, { aberta: 1, z: .82, col: 1 }); fita([[31, -24.8], [44, -24.9], [52, -25.3], [66, -24]], .26, -.4, .3, { aberta: 1, col: 1 });
    this.gradil(m, [[24.1, -21], [26.5, -14]], '#16181a', 1.0, .65); this.gradil(m, [[31.9, 0], [33.7, 6], [35.5, 11.2]], '#16181a', 1.0, .72); this.gradil(m, [[36.2, 12], [38.9, 22.6], [52, 22.4]], '#16181a', 1.05, .8, 1);
    this.gradil(m, [[-28.2, 11.9], [-20, 10.9], [-10, 10.9], [-8.4, 10.4], [-18.3, 2.3], [-18.8, -1]], '#0f4a2c', 1.05, null, 1); this.gradil(m, [[-14.9, -1.9], [-19, -5.2]], '#a01420', 1, null, 1); this.gradil(m, [[-29.4, -10], [-29, -1.4], [-28.6, 11]], '#0f4a2c', 1.05, null, 1); this.gradil(m, [[-26.6, 17], [-6, 16.4]], '#0f4a2c', .55, null, 1);
    this.estacao(m, tx); this.mobilia(m, tx); this.parque(m);
  }
  gradil(m, q, c, alt = 1, z0 = null, col = 0) { for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, n = Math.max(1, Math.round(L / 2)); for (let s = 0; s < n; s++) { const t0 = s / n, t1 = (s + 1) / n, p = [mix(a[0], b[0], t0), mix(a[1], b[1], t0)], r = [mix(a[0], b[0], t1), mix(a[1], b[1], t1)], za = z0 ?? this.h(...p), zb = z0 ?? this.h(...r), l = L / n; m.tinta(c, M.metal, .45, .3); m.tubo([[...p, za + alt], [...r, zb + alt]], .025, 5).tubo([[...p, za + .12], [...r, zb + .12]], .018, 4); m.em(...p, g, za).caixa(0, 0, 0, .06, .06, alt + .07); const k = Math.round(l / .13); for (let v = 1; v < k; v++) { const f = v / k; m.em(p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f, g, mix(za, zb, f) + .12).caixa(0, 0, 0, .018, .018, alt - .13); } m.em(); } if (col) m.em((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, g).bate(0, 0, L, .16).em(); } }
  estacao(m, tx) { // teleférico: galpão de telha, estrutura vermelha, bilheteria, quiosque, arco amarelo
    const z = .03; m.em(-19.9, -18, 54.6, z); const L = 14.6, V = 5.6; // eixo x ao longo do galpão, no rumo do cabo
    m.tinta('#8f1420', M.metal, .42, .2); for (const x of [-7, -3.6, 0, 3.6, 7]) for (const s of [-1, 1]) { m.caixa(x, s * 2.7, 0, .2, .2, 3.4).bate(x, s * 2.7, .3, .3); m.tubo([[x, s * 2.7, 3.4], [x, 0, 4.9]], .07, 5); m.tubo([[x, s * 2.7, 2.7], [x, s * 1.9, 3.75]], .05, 4); } for (const s of [-1, 1]) m.caixa(0, s * 2.7, 3.35, L, .16, .18); for (const x of [-7, -3.6, 0, 3.6, 7]) m.caixa(x, 0, 3.35, .12, 5.4, .14);
    m.tinta('#a65b47', M.telha, .7).duasAguas(0, 0, 3.5, L, V, 1.45, .45);
    m.tinta('#35205a', M.reboco, .8).caixa(-4.6, 2.5, 0, 5.2, .18, 3.3).bate(-4.6, 2.5, 5.2, .3).caixa(-7.1, 0, 0, .18, 5, 3.3).bate(-7.1, 0, .3, 5); m.tinta('#d79a12', M.reboco, .8).caixa(-4.6, -2.5, 0, 5.2, .18, 1.2).bate(-4.6, -2.5, 5.2, .3); m.tinta('#4b2f7c', M.pintura, .5).caixa(3.4, 0, .005, 7.4, 4.6, .02);
    m.tinta('#2a2c30', M.metal, .4, .7).cil(3.2, 0, 3.0, 3.22, 1.55, 1.55, 28).cil(3.2, 0, 2.2, 3.5, .16, .16, 10); m.tinta('#8f1420', M.metal, .42, .2).caixa(3.2, 0, 0, .5, .5, 2.4).bate(3.2, 0, .7, .7).caixa(3.2, 0, 3.26, 5.6, .24, .2); m.tinta('#fff2d6', M.luz, .5, 0, .10); for (const x of [-5, -1.6, 1.6, 5]) m.caixa(x, 0, 3.2, .9, .14, .06);
    // bilheteria
    m.em(-13.1, -13, 54.6, z).tinta('#e2a012', M.reboco, .8).caixa(0, 0, 0, 3, 2.5, 1.05, { col: 1 }).tinta('#7c1220', M.madeira, .7).caixa(0, 0, 1.05, 2.96, 2.46, .1).caixa(0, 0, 2.1, 3.04, 2.54, .4); for (const [a, b] of [[-1.45, -1.2], [1.45, -1.2], [-1.45, 1.2], [1.45, 1.2]]) m.caixa(a, b, 0, .14, .14, 2.5); m.tinta('#101216', M.loja, .1).caixa(0, 0, 1.12, 2.8, 2.3, 1).tinta('#a65b47', M.telha, .7).quatroAguas(0, 0, 2.5, 3, 2.5, .85, .5);
    // quiosque de quatro águas
    m.em(-24.9, -6.1, 14, z).tinta('#e0a51c', M.reboco, .8).caixa(0, 0, 0, 4.7, 3.9, 1.0, { col: 1 }).tinta('#141210', M.loja, .1).caixa(0, 0, 1.0, 4.5, 3.7, 1.35).tinta('#d3cec2', M.reboco, .8); for (const a of [-2.22, 2.22]) for (const b of [-1.82, 1.82]) m.caixa(a, b, 1.0, .34, .34, 1.7); m.caixa(-1.5, 1.86, 1.0, 1.4, .1, 1.4).caixa(0, 0, 2.3, 4.72, 3.92, .16).tinta('#5a5f64', M.metal, .4, .5); for (const a of [-1.2, -.2, .8]) for (const b of [-1.87, 1.87]) m.caixa(a, b, 1.0, .06, .06, 1.3); m.tinta('#a65b47', M.telha, .7).quatroAguas(0, 0, 2.7, 4.7, 3.9, 1.6, .75);
    // painel branco sobre a bilheteria
    m.em(-13.1, -13, 54.6, z).tinta('#1d1f22', M.metal, .5, .4); for (const a of [-2.3, -.2]) m.caixa(a, -1.55, 0, .1, .1, 5.0); for (const b of [3.25, 4.95]) m.caixa(-1.25, -1.45, b, 2.7, .3, .07); m.tinta('#e9eae8', M.pintura, .5).caixa(-1.25, -1.5, 3.32, 2.6, .12, 1.62); m.em();
    // arco amarelo da plataforma
    m.em(-12.6, -8, 144.6, z).tinta('#e3b008', M.metal, .4, .05); m.tubo([[-2.4, 0, 0], [-2.05, 0, 1.4], [-1.5, 0, 2.5], [-.75, 0, 2.95], [.75, 0, 2.95], [1.5, 0, 2.5], [2.05, 0, 1.4], [2.4, 0, 0]], .2, 8); m.tinta('#8f1420', M.metal, .5).caixa(-2.42, 0, 0, .7, .6, .35, { col: 1 }).caixa(2.42, 0, 0, .7, .6, .35, { col: 1 });
    // pino de boliche
    m.em(-14.6, -20.4, 0, .1).tinta('#8a8a86', M.concreto).cil(0, 0, 0, .5, .55, .55, 16, { col: 1 }).tinta('#ece8df', M.metal, .3).torno(0, 0, [[.30, .5], [.42, 1], [.50, 1.6], [.46, 2.1], [.30, 2.7], [.19, 3.1], [.20, 3.35], [.28, 3.65], [.27, 3.95], [.14, 4.18], [.001, 4.25]], 20).tinta('#c0182a', M.metal, .3).torno(0, 0, [[.225, 2.98], [.212, 3.04], [.2, 3.1]], 20);
    // torres e cabo do teleférico entram em vida.js
    m.em();
  }
  mobilia(m, tx) {
    const h = (x, y) => this.h(x, y), rel = tx.nova(256, 256, (x, w) => { x.fillStyle = '#f6f4ec'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.strokeStyle = x.fillStyle = '#111'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 122, 0, 7); x.stroke(); x.font = '700 26px Philosopher, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; 'XII I II III IV V VI VII VIII IX X XI'.split(' ').forEach((t, i) => { const a = i / 12 * 2 * Math.PI; x.fillText(t, Math.sin(a) * 96, -Math.cos(a) * 96); }); x.lineWidth = 9; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.sin(5.6) * 52, -Math.cos(5.6) * 52); x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(12, -82); x.stroke(); }), nf = tx.texto('Nova\nFriburgo', 220, 130, '#cfe0ee', '#1b4d88', '700 %px Philosopher, Georgia, serif');
    // relógio e termômetro
    m.em(8.6, 30.6, 0, .05).tinta('#7b7872', M.pedra).caixa(0, 0, 0, 1.3, 1.1, .5, { col: 1 }).tinta('#4a1a10', M.madeira, .6).caixa(-.36, 0, .5, .16, .3, 2.6).caixa(.36, 0, .5, .16, .3, 2.6).caixa(0, 0, 3, .95, .34, .18); for (const s of [-1, 1]) { m.em(8.6, 30.6, s > 0 ? 180 : 0, .05).tinta('#fff', M.texto, .5, 0, .25).quad([-.27, -.17, 2.4], [.27, -.17, 2.4], [.27, -.17, 2.9], [-.27, -.17, 2.9], nf).tinta('#eef0ee', M.pintura, .4).quad([-.13, -.12, .7], [.13, -.12, .7], [.13, -.12, 2.3], [-.13, -.12, 2.3]).tinta('#c01020', M.pintura, .4).quad([-.03, -.13, .8], [.03, -.13, .8], [.03, -.13, 1.75], [-.03, -.13, 1.75]).tinta('#fff', M.texto, .4, 0, .55).quad([-.44, -.12, 3.3], [.44, -.12, 3.3], [.44, -.12, 4.18], [-.44, -.12, 4.18], rel); } m.em(8.6, 30.6, 0, .05).tinta('#121212', M.metal, .4, .5).sup((u, v) => { const a = u * 2 * Math.PI, r = .5 + .05 * Math.cos(v * 2 * Math.PI); return [Math.cos(a) * r, Math.sin(v * 2 * Math.PI) * .12, 3.74 + Math.sin(a) * r]; }, 32, 8); m.cil(0, 0, 3.15, 3.3, .06, .06, 8).tinta('#c9a12c', M.metal, .4, .6).torno(0, 0, [[.2, 4.26], [.24, 4.36], [.2, 4.62], [.06, 4.72], [.001, 4.74]], 10, 1, .5);
    // ponto de táxi com telhadinho
    m.em(5.1, -19.8, 64, .05).tinta('#efe9da', M.reboco).caixa(0, 0, 0, 1.5, 1.4, 2.1, { col: 1 }).tinta('#ad6448', M.telha).duasAguas(0, 0, 2.1, 1.9, 1.7, .55, .3); const taxi = tx.texto('TÁXI', 160, 60, '#f0b90b', '#111'); m.tinta('#fff', M.texto, .5, 0, .2).quad([-.6, -.72, 1.55], [.6, -.72, 1.55], [.6, -.72, 1.95], [-.6, -.72, 1.95], taxi);
    // letras NF no canteiro
    for (const [a, b] of NF) { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; m.tinta('#c8713f', M.concreto, .85).em(x, y, Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD, h(x, y)).caixa(0, 0, -.2, Math.hypot(b[0] - a[0], b[1] - a[1]) + .36, .40, .34); } m.em();
    // bancos, lixeiras, banco amarelo do canteiro redondo
    const banco = (x, y, r, c = '#6d3b1f') => { const z = h(x, y); m.em(x, y, r, z).tinta('#33363a', M.metal, .5, .5); for (const s of [-.7, .7]) m.caixa(s, 0, 0, .07, .5, .42).caixa(s, .24, .42, .07, .06, .45); m.tinta(c, M.madeira, .6); for (const b of [-.18, -.02, .14]) m.caixa(0, b, .42, 1.8, .13, .04); for (const b of [.55, .74]) m.caixa(0, .26, b, 1.8, .04, .13); m.bate(0, 0, 1.8, .5).em(); }; for (const q of [[-13.5, 17.6, 180], [-24.5, 17.9, 180], [-36, 11.2, 0], [-44, 16.4, 180], [-13, -23, 100], [-9.5, -28.6, 0], [50.5, 1, -90], [49, 6.6, -45], [58, -7, 90], [34.5, -19, 150], [61.5, 17, 90, '#444'], [10.5, 45.6, 0]]) banco(...q);
    m.tinta('#d6a410', M.metal, .5).em(); for (let i = 0; i < 9; i++) { const a = (-100 + i * 15) * RAD, x = 42.3 + Math.cos(a) * 5.5, y = 2.1 + Math.sin(a) * 5.4; m.em(x, y, a / RAD + 90, .24).caixa(0, 0, .42, 1.5, .42, .06).caixa(0, 0, 0, .08, .3, .42); } m.em();
    for (const [x, y] of [[-4.4, 10.8], [-4.6, -12.6], [2.6, 27.6], [25.2, -18.8], [34.8, 8], [-26.8, 11.2], [9.2, -31.4], [1.4, 43.4]]) { const z = h(x, y); m.em(x, y, 0, z).tinta('#143c28', M.metal, .5, .2).cil(0, 0, .25, 1, .2, .25, 14).cil(0, 0, 0, .3, .04, .04, 6).bate(0, 0, .5, .5); } m.em();
    // postes da prefeitura: concreto, braço curvo e luminária
    const R = tx.texto('R. Mal. Floriano', 200, 44, '#0c4a9e', '#fff'); this.postes = []; const poste = (x, y, r, alt = 7.6, dois = 0) => { const z = h(x, y); m.em(x, y, r, z).tinta('#8d8b85', M.concreto, .9).cil(0, 0, 0, alt, .15, .10, 10, { col: 1 }); for (const s of dois ? [1, -1] : [1]) { m.tinta('#a9adb0', M.metal, .4, .7).tubo([[0, 0, alt - .5], [s * .5, 0, alt + .25], [s * 1.25, 0, alt + .55], [s * 1.9, 0, alt + .62]], .045, 6).caixa(s * 2.15, 0, alt + .56, .75, .26, .13).tinta('#fff0d8', M.luz, .4, 0, .85).caixa(s * 2.2, 0, alt + .535, .5, .2, .028, { fundo: 1 }); const [k, e] = [Math.cos(r * RAD), Math.sin(r * RAD)]; this.postes.push([x + s * 2.2 * k, y + s * 2.2 * e, z + alt + .5]); } m.em(); };
    this.fios = [[-62, 41.6], [-44, 41.9], [-26, 42], [-8, 42.1], [11.5, 42], [24, 34.6], [20.6, 20.5], [22, 8]]; for (const [x, y] of [[-58, 42.9], [-40, 42.9], [-22, 42.9]]) poste(x, y, -90); poste(10.6, 42.8, -90); poste(20.4, 26.6, 0); poste(29.6, 6.4, 162); poste(26, -6.6, 162); poste(22.2, -23.6, 180); poste(-24, -33, -90); poste(-44, -31.4, -120); poste(-59, -14.6, -140); poste(12.4, -41.8, 90); poste(-13, -43.9, 90); poste(40.6, 35.4, -90); poste(63.4, 9.8, -100, 7, 1); poste(-32.6, 10.9, 60, 7, 1); poste(-46.5, -4.5, 20, 7, 1); poste(-5.2, 17.6, 0, 7, 1); poste(-11.5, -27.6, 20, 7, 1); poste(50, -20.6, 80, 7, 1);
    // barraca da taxista e bancas
    m.em(-6.5, -49.4, 0, .02).tinta('#b9bcbf', M.zinco, .5, .4).caixa(0, 0, 0, 3, 4.6, 2.6, { col: 1 }).tinta('#2f5d8c', M.pintura).caixa(0, 0, 2.6, 3.4, 5, .16); m.em();
    const ban = tx.texto('BANCA', 220, 50, '#16365e', '#fff'); m.tinta('#fff', M.texto, .5, 0, .35).quad([-5.0, -51, 2.1], [-5.0, -48, 2.1], [-5.0, -48, 2.6], [-5.0, -51, 2.6], ban).tinta('#111', M.loja, .1).quad([-4.98, -51.2, .3], [-4.98, -47.8, .3], [-4.98, -47.8, 2], [-4.98, -51.2, 2]);
  }
  parque(m) { // balanço, escorregador e gangorra
    const z = this.h(-23.5, 4.5); m.em(-22, 3.6, 10, z).tinta('#b31c26', M.metal, .4, .2); for (const x of [-1.7, 1.7]) m.tubo([[x, -1, 0], [x, 0, 2.3]], .05, 6).tubo([[x, 1, 0], [x, 0, 2.3]], .05, 6); m.tubo([[-1.8, 0, 2.3], [1.8, 0, 2.3]], .05, 6).tinta('#2a4f9c', M.madeira, .6); for (const x of [-.8, .7]) m.caixa(x, 0, .5, .5, .22, .05).tubo([[x - .22, 0, .5], [x - .22, 0, 2.3]], .012, 4).tubo([[x + .22, 0, .5], [x + .22, 0, 2.3]], .012, 4); m.bate(0, 0, 3.6, 1.6);
    m.em(-24.6, 6.3, -20, z).tinta('#2a4f9c', M.metal, .4, .2).caixa(-1.4, 0, 1.4, .9, .8, .08); for (const a of [-1.8, -1]) for (const b of [-.36, .36]) m.caixa(a, b, 0, .07, .07, 2.3); m.tinta('#d9a514', M.metal, .3, .2).quad([-.95, -.3, 1.45], [1.5, -.3, .3], [1.5, .3, .3], [-.95, .3, 1.45]).tinta('#b31c26', M.metal, .4).tubo([[-.95, -.32, 1.6], [1.5, -.32, .42]], .04, 5).tubo([[-.95, .32, 1.6], [1.5, .32, .42]], .04, 5).bate(-.2, 0, 3.6, 1);
    const g = this.h(-16.8, 8.2); m.em(-16.8, 8.2, 30, g).tinta('#b31c26', M.metal, .4).cil(0, 0, 0, .6, .07, .07, 8).cil(0, 0, .55, .62, .8, .8, 20).tinta('#2a4f9c', M.metal, .4).sup((u, v) => { const a = u * 6.2832, b = v * 6.2832; return [Math.cos(a) * (.8 + .035 * Math.cos(b)), Math.sin(a) * (.8 + .035 * Math.cos(b)), .95 + .035 * Math.sin(b)]; }, 24, 6).bate(0, 0, 1.5, 1.5).em();
  }
}

// ---------- entorno: vale, morro atrás da igreja e montanhas por fractal
export const longe = (x, y) => {
  const r = Math.hypot(x, y), n1 = Math.min((x - 14) * .86 + (y - 80) * .5, (y - 52) * 1.1), n2 = y - 120, d = Math.max(n1, n2), v = suave(230, 900, r); let z = -.3;
  if (d > 0) z += 118 * (1 - Math.exp(-d * .62 / 118)) * (.82 + .36 * fbm(x * .012 + 9, y * .012, 4)) + Math.min(d * .12, 5) * (ruido(x * .07, y * .07) - .5) * 2;
  const pl = suave(115, 270, r); z += pl * 74 * Math.exp(-(((x + 430) / 190) ** 2 + ((y - 90) / 150) ** 2)) * (.8 + .4 * fbm(x * .013, y * .013, 4)); z += pl * 58 * Math.exp(-(((x - 330) / 150) ** 2 + ((y + 190) / 170) ** 2)) * (.8 + .4 * fbm(x * .013 + 4, y * .013, 4));
  z += v * 70 * fbm(x * .004 + 2, y * .004 + 8, 5); const f = suave(700, 2300, r); if (f > 0) z += f * 760 * cristas(x * .00092 + 3.1, y * .00092 + 1.7, 6) * (.55 + .45 * fbm(x * .0005, y * .0005 + 5, 3)); return z;
};
export const mata = (x, y) => { const z = longe(x, y); return suave(3, 9, z); };
export function terrenoLonge() {
  const nr = 92, na = 220, p = [], mt = [], I = []; for (let j = 0; j <= nr; j++) { const t = j / nr, r = 46 + 60 * t + 5200 * Math.pow(t, 3.6); for (let i = 0; i <= na; i++) { const a = i / na * 2 * Math.PI, x = Math.cos(a) * r, y = Math.sin(a) * r, z = longe(x, y); p.push(x, z, -y); mt.push(mata(x, y)); if (i && j) { const n = j * (na + 1) + i; I.push(n - na - 2, n - 1, n, n - na - 2, n, n - na - 1); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('mata', new T.Float32BufferAttribute(mt, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
