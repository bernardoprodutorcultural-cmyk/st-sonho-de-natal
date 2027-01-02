// Leva montagens do editor do Claude para o site da Alternativa Cultural e recebe do outro lado.
// O pacote vai no próprio endereço, depois do #: não passa por nenhum servidor no caminho.
export const SITE = 'https://alternativacultural.app.br/mapas/praca-do-suspiro/', LIMITE = 14000;
const passa = async (b, T, f) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T(f))).arrayBuffer());
const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const de64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const empacotar = async o => 'S1' + b64(await passa(new TextEncoder().encode(JSON.stringify(o)), CompressionStream, 'deflate-raw'));
const txt = (v, n) => String(v ?? '').slice(0, n), num = (v, p = 0) => Number.isFinite(+v) && v !== null && v !== '' ? +v : p, ID = /^[\w-]{1,40}$/;
// lê e confere: só passa o que o editor conhece
export async function desempacotar(t) {
  t = String(t).trim().replace(/^.*#receber=/, ''); if (!t.startsWith('S1') || t.length > 2e7) throw Error('formato'); const o = JSON.parse(new TextDecoder().decode(await passa(de64(t.slice(2)), DecompressionStream, 'deflate-raw'))); if (!Array.isArray(o.m) || o.m.length > 60) throw Error('formato');
  const item = i => { const q = { t: txt(i.t, 50), x: num(i.x), y: num(i.y), r: num(i.r), s: num(i.s, 1) || 1 }; for (const k of ['h', 'c', 'L', 'P', 'A', 'prop']) if (i[k] !== undefined) q[k] = num(i[k]); if (i.tr) q.tr = 1; if (i.luz === false) q.luz = false; if (i.txt) q.txt = txt(i.txt, 90); if (i.nm) q.nm = txt(i.nm, 50); if (/^#[0-9a-f]{6}$/i.test(i.cor)) q.cor = i.cor; if (ID.test(i.g)) q.g = i.g; if (ID.test(i.img)) q.img = i.img; if (Array.isArray(i.k)) q.k = i.k.slice(0, 3).map(v => num(v, 1)); return q; };
  return { m: o.m.filter(m => ID.test(m.id) && Array.isArray(m.itens)).map(m => ({ id: m.id, nome: txt(m.nome, 60) || 'Montagem', em: num(m.em), camadas: (Array.isArray(m.camadas) ? m.camadas : []).map(c => txt(c, 30)), itens: m.itens.slice(0, 1500).map(item) })), p: (Array.isArray(o.p) ? o.p : []).filter(p => ID.test(p.id) && p.receita && typeof p.receita === 'object').slice(0, 200), i: Object.fromEntries(Object.entries(o.i || {}).filter(([k, v]) => ID.test(k) && /^data:image\/(webp|png|jpeg);base64,/.test(v))) };
}
