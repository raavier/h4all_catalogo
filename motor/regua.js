// A régua de combustível (Fuel Strip). As massas ficam em 36 avos: assim 1/9, 1/6 e 1/4 são números inteiros e nada se arredonda.
export const U = 36;
const f = (i, n = 0, d = 1) => i * U + n * U / d;
/** Linha preta: cada passo gasto leva à casa seguinte. */
const PRETA = new Map(), liga = (...l) => l.forEach((v, i) => { if (i) PRETA.set(l[i - 1], v); });
liga(f(32), f(30), f(28), f(26), f(24), f(23)); liga(f(31), f(29), f(27), f(25), f(23));
liga(...Array.from({ length: 13 }, (_, i) => f(23 - i)));
liga(f(11), f(10, 1, 2), f(10), f(9, 1, 2), f(9), f(8, 1, 2), f(8), f(7, 1, 2), f(7), f(6, 1, 2), f(6), f(5, 2, 3), f(5, 1, 3), f(5), f(4, 2, 3), f(4, 1, 3), f(4), f(3, 3, 4), f(3, 1, 2), f(3, 1, 4), f(3), f(2, 5, 6), f(2, 2, 3), f(2, 1, 2), f(2, 1, 3), f(2, 1, 6), f(2), ...[8, 7, 6, 5, 4, 3, 2, 1].map(n => f(1, n, 9)), f(1));
/** Linha vermelha tracejada: cada tanque posto leva à casa seguinte. */
const VERMELHA = new Map(); for (let i = 1; i < 32; i++) VERMELHA.set(f(i), f(i + 1));
for (const [a, b] of [[f(1, 1, 9), f(2, 1, 6)], [f(1, 2, 9), f(2, 1, 6)], [f(1, 3, 9), f(2, 1, 3)], [f(1, 4, 9), f(2, 1, 2)], [f(1, 5, 9), f(2, 1, 2)], [f(1, 6, 9), f(2, 2, 3)], [f(1, 7, 9), f(2, 5, 6)], [f(1, 8, 9), f(2, 5, 6)],
  [f(2, 1, 6), f(3, 1, 4)], [f(2, 1, 3), f(3, 1, 4)], [f(2, 1, 2), f(3, 1, 2)], [f(2, 2, 3), f(3, 3, 4)], [f(2, 5, 6), f(3, 3, 4)], [f(3, 1, 4), f(4, 1, 3)], [f(3, 1, 2), f(4, 2, 3)], [f(3, 3, 4), f(4, 2, 3)],
  [f(4, 1, 3), f(5, 1, 3)], [f(4, 2, 3), f(5, 2, 3)], [f(5, 1, 3), f(6)], [f(5, 2, 3), f(6, 1, 2)], [f(6, 1, 2), f(7, 1, 2)], [f(7, 1, 2), f(8, 1, 2)], [f(8, 1, 2), f(9, 1, 2)], [f(9, 1, 2), f(10, 1, 2)], [f(10, 1, 2), f(11)]]) VERMELHA.set(a, b);
export const MAX_WET = f(32), CASAS = [...PRETA.keys(), f(1)].sort((a, b) => a - b);

/** Gasta `n` passos a partir de `wet`. Devolve a casa nova, ou null se passaria da Dry Mass. */
export function gasta(wet, dry, n) { for (; n > 0; n--) { const v = PRETA.get(wet); if (v === undefined || v < dry) return null; wet = v; } return wet; }
/** Quantos passos ainda há entre a Wet e a Dry Mass. */
export function passos(wet, dry) { let n = 0; for (;;) { const v = PRETA.get(wet); if (v === undefined || v < dry) return n; wet = v; n++; } }
/** Põe `n` tanques; para em 32. Devolve { wet, postos }. */
export function abastece(wet, n) { let postos = 0; while (postos < n && VERMELHA.has(wet)) { wet = VERMELHA.get(wet); postos++; } return { wet, postos }; }
/** A classe de peso e o que ela muda no net thrust. */
export const CLASSES = [['wisp', 2, f(2)], ['probe', 1, f(4, 2, 3)], ['scout', 0, f(8, 1, 2)], ['transport', -1, f(17)], ['tug', -2, Infinity]].map(([nome, mod, ate]) => ({ nome, mod, ate }));
export const classe = wet => CLASSES.find(c => wet < c.ate);
const FR = [[18, '½'], [12, '⅓'], [24, '⅔'], [9, '¼'], [27, '¾'], [6, '⅙'], [30, '⅚'], [4, '⅑'], [8, '²⁄₉'], [16, '⁴⁄₉'], [20, '⁵⁄₉'], [28, '⁷⁄₉'], [32, '⁸⁄₉']];
export const escreve = v => `${Math.floor(v / U)}${v % U ? FR.find(x => x[0] === v % U)[1] : ''}`;
/** Tira `n` tanques pela linha vermelha, pelo caminho de baixo quando há dois. Devolve a casa nova, ou null se não dá. */
export function alivia(wet, n) { for (; n > 0; n--) { const v = [...VERMELHA].filter(([, b]) => b === wet).map(([a]) => a); if (!v.length) return null; wet = Math.min(...v); } return wet; }
