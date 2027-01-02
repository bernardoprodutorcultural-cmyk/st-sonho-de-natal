export const VER = self.__m3dSite ? '?v=20270102' : ''; // no site, obriga o navegador a buscar os arquivos pesados novos
// Tamanho de uma peça em cada direção: s é o geral; k = [profundidade, largura, altura] muda uma medida só.
export const esc = it => { const s = it.s || 1, k = it.k; return k ? [s * k[0], s * k[1], s * k[2]] : [s, s, s]; };
export const arruma = it => { // guarda do jeito mais simples e descarta valor inválido
  if (it.k !== undefined) { const k = it.k; if (!Array.isArray(k) || k.length !== 3 || k.some(v => !Number.isFinite(v) || v < .02 || v > 50)) delete it.k; else if (Math.max(...k) - Math.min(...k) < 5e-4) { it.s = Math.round((it.s || 1) * k[0] * 1e4) / 1e4; delete it.k; } else it.k = k.map(v => Math.round(v * 1e4) / 1e4); } return it;
};
