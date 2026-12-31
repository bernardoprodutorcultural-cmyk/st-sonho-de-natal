// Banco de peças: nome, categoria e preparo de cada item. As medidas vêm dos arquivos 3D (dados.json).
import { VILA } from './vila.js';
export const POVOS = ['Suíça', 'Alemanha', 'Portugal', 'Itália', 'Espanha', 'Áustria', 'Hungria', 'Líbano', 'Japão', 'Pan-Africano'];
export const LOJAS = ['Chocolates', 'Queijos', 'Flores', 'Artesanato', 'Brinquedos', 'Oficina dos Duendes'];

export const CATEGORIAS = [
  ['povos', 'Vila dos 10 Povos'],
  ['chales', 'Chalés e barracas'],
  ['arvores', 'Árvores e presentes'],
  ['luz', 'Luzes e pórticos'],
  ['pers', 'Personagens'],
  ['foto', 'Letreiros e fotos'],
  ['rua', 'Palco, público e apoio'],
  ['minhas', 'Minhas peças'],
];

// id do arquivo 3D: [nome, categoria, extras]. vao: dá para passar por baixo; sc: tamanho inicial.
export const PECAS = {
  tunel: ['Túnel Caminho das Origens', 'povos', { vao: 1 }],
  arvore: ['Árvore dos 10 Povos', 'povos'],
  casa: ['Casa do Papai Noel', 'povos'],
  presepio: ['Presépio', 'povos'],
  trenocabo: ['Trenó no cabo do teleférico', 'povos', { cabo: 1 }],
  carrossel: ['Carrossel', 'povos'],
  poco: ['Poço dos Desejos', 'povos'],
  portal: ['Portal Vila do Poço', 'povos', { vao: 1 }],
  urso: ['Urso de luz', 'povos'],
  globo: ['Bola gigante com castelo', 'povos'],
  ...Object.fromEntries(Object.entries(VILA).map(([k, v], i) => [k, [v.nome, 'povos', { nova: i + 1 }]])),
  ...Object.fromEntries(POVOS.map((p, i) => ['chale' + i, ['Chalé ' + p, 'chales']])),
  ...Object.fromEntries(LOJAS.map((p, i) => ['loja' + i, [i === 5 ? p : 'Chalé ' + p, 'chales', { sc: i === 5 ? 2.15 : i > 2 ? 1.3 : 1.2 }]])),
  barraca: ['Barraca listrada', 'chales'],
  menor: ['Árvore de 5,7 m', 'arvores'],
  conegrande: ['Árvore de luz 11 m', 'arvores'],
  cone: ['Árvore de luz 5,5 m', 'arvores'],
  conemedio: ['Árvore de luz 4,3 m', 'arvores'],
  presverm: ['Presente vermelho', 'arvores'],
  presouro: ['Presente dourado', 'arvores'],
  presverde: ['Presente verde', 'arvores'],
  bolas: ['Trio de bolas de Natal', 'arvores'],
  vaso: ['Floreira de bico-de-papagaio', 'arvores'],
  arcorua: ['Arco sobre a rua', 'luz', { vao: 1 }],
  caminho: ['Caminho de arcos', 'luz', { vao: 1 }],
  teto: ['Teto de luz 6 × 6 m', 'luz', { vao: 1 }],
  varal: ['Varal de lâmpadas', 'luz', { vao: 1 }],
  esfera: ['Esfera de luz', 'luz'],
  estrela: ['Estrela de chão', 'luz'],
  cometa: ['Estrela cadente', 'luz'],
  floco: ['Floco de neve', 'luz'],
  sinos: ['Arco dos sinos', 'luz', { vao: 1 }],
  velas: ['Trio de velas', 'luz'],
  poste: ['Poste com guirlanda', 'luz'],
  treno: ['Trenó no chão', 'pers'],
  rena: ['Rena de luz', 'pers', { sc: 1.2 }],
  renapasto: ['Rena pastando', 'pers', { sc: 1.1 }],
  filhote: ['Filhote de rena', 'pers'],
  neve: ['Boneco de neve', 'pers'],
  soldado: ['Soldadinho quebra-nozes', 'pers'],
  anjo: ['Anjo de luz', 'pers'],
  trem: ['Trem de Natal', 'pers'],
  letnf: ['Letreiro Nova Friburgo', 'foto'],
  letnatal: ['Letreiro Natal', 'foto'],
  letfeliz: ['Letreiro Feliz Natal', 'foto'],
  moldura: ['Moldura para foto', 'foto'],
  coracao: ['Coração com banco', 'foto'],
  correio: ['Correio do Papai Noel', 'foto'],
  bengalas: ['Bengalas doces', 'foto'],
  palco: ['Palco 8 × 6 m', 'rua'],
  mesa: ['Mesa com guarda-sol', 'rua'],
  tapete: ['Tapete com balizadores', 'rua', { vao: 1 }],
  cerca: ['Cerca com luz (4 m)', 'rua'],
  gente: ['Grupo de pessoas (escala)', 'rua', { vao: 1, oculta: 1 }],
  letreiro: ['Letreiro com seu texto', 'minhas', { feita: 1 }],
  imagem: ['Peça a partir de foto', 'minhas', { feita: 1 }],
  volume: ['Volume com suas medidas', 'minhas', { feita: 1 }],
};

// Luzes presas a árvores e telhados reais: ligam e desligam, mas não saem do lugar.
export const CAMADAS = {
  copasC: 'Árvores da esplanada',
  copasA: 'Árvores do jardim',
  copasB: 'Árvores do lado do poço',
  contorno: 'Contorno dos canteiros',
  telhado: 'Telhado da estação',
  canteiros: 'Flores nos canteiros',
};

const g = a => Math.round(a * 1800 / Math.PI) / 10;
const P = (t, x, y, r = 0, s = 1, h) => ({ t, x, y, r: g(r), s, ...(h === undefined ? {} : { h }) });
const u = (s, n = 0) => [30 + .33 * s + .944 * n, -10.9 + .944 * s - .33 * n];
const dir = Math.atan2(-.33, .944), ld = Math.atan2(.292, -.956);

export const PROJETO = {
  id: 'projeto', nome: 'Projeto dos 10 Povos', fixo: true, camadas: Object.keys(CAMADAS),
  itens: [
    P('tunel', -1.3, -33.2), P('urso', -5.15, -20.7, .22), P('globo', -10.6, -19.6), P('menor', 2.15, -16.7),
    ...[2.5, -1.55, -5.6, -9.65, -13.72].map((y, i) => P('chale' + i, -3, y, -.02)),
    ...[1.2, 5.4, 9.6, 13.8, 18].map((s, i) => P('chale' + [9, 8, 7, 6, 5][i], 6 - .956 * 1.75 + .292 * s, -11.6 + .292 * 1.75 + .956 * s, ld)),
    P('arvore', 16.5, 24.2), P('casa', .6, 20.7, -Math.PI / 2 + .03), P('presepio', -15.6, 21.7, -.667),
    { t: 'trenocabo', x: 0, y: 0, r: 0, s: 1, c: 14 },
    P('presverm', -12.5, -17.6, .25, 1.08), P('presverm', -6.95, -22.3, -.3, .79), P('presouro', -8.9, -21.9, .5, .83), P('presverm', 5.6, -24.6, .2, 1.04, .6),
    P('presverm', 11.6, 21.2, .5, 1.33), P('presouro', 12.2, 23.4, .1, 1.04), P('presverm', 10.6, 23.2, -.4, .83),
    ...[[-6, -31.5], [2.2, -32.4], [-7.9, -30.6], [1.75, -20.4], [-4.7, 6.6], [-4.35, 14.6], [7.6, 13.6], [18.6, 22.9], [-7.6, 18.9], [-19.6, 16.4]].map(q => P('poste', ...q)),
    P('carrossel', 47.2, -11.4, .2), P('poco', 51.6, -11.6, .35),
    P('loja0', ...u(-5.9), dir, 1.2), P('loja1', ...u(-1.1), dir, 1.2), P('loja2', ...u(3.7), dir, 1.2), P('portal', ...u(11.2, .2), dir + Math.PI),
    P('loja3', 32.6, -28.6, 1.25, 1.3), P('loja4', 38.7, -27.4, 1.45, 1.3), P('loja5', 55.6, 17, Math.PI, 2.15),
    P('presverm', 55.6, -14.8, .4, 1.04), P('presouro', 56.9, -13.6, .4, .83), P('presverm', 43.4, -17.6, .4, .92),
    P('rena', 44.6, 17.4, 2.9, 1.35), P('rena', 46.6, 20.6, 2.5, 1.25), P('renapasto', 42, 20.2, 3.3, 1.05), P('filhote', 44.4, 14.6, 3),
    P('esfera', 41.2, 16.2, 0, .92), P('esfera', 48.6, 15, 0, 1.25), P('esfera', 47.8, 23), P('esfera', 40.8, 22.8, 0, .75),
    P('cone', 50.6, 22.6), P('conemedio', 49.8, 13.9),
    ...[[10.2, -11.7, 25.2, -16.1], [14.9, 2.2, 29.9, -2.2], [20.4, 15.2, 35, 10.9]].map(([a, b, c, d]) => P('arcorua', (a + c) / 2, (b + d) / 2, Math.atan2(d - b, c - a), 1, .5)),
    P('rena', -6.6, 7.6, -.5, 1.1), P('renapasto', -8.5, -3.3, .35, .85), P('filhote', -9.6, -6, .9, .93),
    P('esfera', -6.4, -1.6, 0, .7), P('esfera', -7, -10.6, 0, .83), P('esfera', -11.2, .6, 0, .75), P('esfera', -9, -27.6, 0, .92), P('esfera', -13.6, -20.2), P('esfera', -15.2, -25.5, 0, .75),
    P('caminho', -11.1, 14.3, -.05), P('caminho', -20.3, 13.9, .08), P('caminho', -29.3, 11.8, .33),
    P('rena', -49.5, -3.5, .2, 1.6), P('renapasto', -46.8, -7.5, .6, 1.4), P('rena', -52.5, -8.4, -.2, 1.15), P('rena', -20.5, 9.4, -.9, 1.2), P('filhote', -17.2, 8.6, -.6, 1.07),
    P('cone', -55, -3, 0, 1.13), P('cone', -46.5, 2.6, 0, .91), P('conemedio', -43.8, -3), P('cone', -26, 10.2), P('cone', -52.6, -14), P('conemedio', -46, -14.5, 0, 1.12), P('cone', -30, -29.6), P('conemedio', -36, -29.9),
    P('esfera', -50.5, .4, 0, 1.17), P('esfera', -44.6, -10.2), P('esfera', -56, -9, 0, .92), P('esfera', -41.5, -8, 0, 1.17), P('esfera', -22.6, 6.8, 0, .83), P('esfera', -24.5, -28.6), P('esfera', -19.4, -26.8, 0, .83), P('esfera', -41.4, -30),
  ],
};

export const VISTAS = {
  entrada: 'Entrada a pé', vila: 'Vila de perto', arvore: 'Árvore e praça',
  '0009_900': 'Praça inteira', '0009_350': 'Esplanada e jardim', '0009_20': 'Esplanada de perto', '0002_820': 'Jardim e estação',
  '0002_330': 'Canteiro NF', '0002_1500': 'Do lado do poço', '0002_1800': 'Vila do Poço', '0002_2100': 'Vista do alto',
};
