// Ordena os pontos da praça de trás para a frente (roda fora da tela principal).
let P = null, n = 0, B = null;
onmessage = e => {
  const m = e.data;
  if (m.pos) { P = m.pos; n = P.length / 3; B = new Uint16Array(n); return; }
  const [a, b, c, d] = m.v, near = -.5; let lo = 1e9, hi = -1e9; const f = m.f, D = m.d || (globalThis.D = globalThis.D?.length === n ? globalThis.D : new Float32Array(n));
  for (let i = 0, j = 0; i < n; i++, j += 3) { const z = a * P[j] + b * P[j + 1] + c * P[j + 2] + d; D[i] = z; if (z < near) { if (z < lo) lo = z; if (z > hi) hi = z; } }
  // profundidade em escala logarítmica: mais precisão perto da câmera
  const L = Math.log(-hi), K = 65534 / Math.max(Math.log(-lo) - L, 1e-6), h = new Uint32Array(65537); let k = 0;
  for (let i = 0; i < n; i++) { const z = D[i]; if (z < near) { const q = 65534 - ((Math.log(-z) - L) * K | 0); B[i] = q; h[q + 1]++; k++; } else B[i] = 65535; }
  for (let i = 0; i < 65536; i++) h[i + 1] += h[i]; const o = m.o && m.o.length === n ? m.o : new Uint32Array(n);
  for (let i = 0; i < n; i++) if (B[i] !== 65535) o[h[B[i]]++] = i;
  postMessage({ o, k, id: m.id }, [o.buffer]);
};
