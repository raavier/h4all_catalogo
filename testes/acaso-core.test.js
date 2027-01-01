import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Core, TIPOS_CORE } from '../motor/core.js';
const N = DADOS.core.cartas.length, MEIO = TIPOS_CORE.reduce((a, t) => a + Math.floor(DADOS.core.cartas.filter(c => c.tipo === t).length / 2), 0) + 1;
/** Uma partida ao acaso, com mais vontade de pesquisar, lançar e voar. Confere a contagem de cartas e os textos a cada passo. */
export function joga(s, extra) {
  const c = { jogo: 'core', versao: 1, cenario: s % 3 ? 'ceo' : 'altruismo', crew: [DADOS.rfg.crews[s % 6].id, s % 4 < 2 ? 'f' : 'v'], semente: s * 77 + 1, extra, modulos: [] }, P = new Core(DADOS, c); let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; };
  while (!P.fim && n++ < 900) {
    const g = Object.groupBy(P.pedido.opcoes.map((o, i) => [o.k, i]), x => x[0]), ks = Object.keys(g).filter(k => !['descartar', 'alijar', 'fogg', 'decom', 'virar', 'vender', 'parar', 'desiste', 'trocar'].includes(k) || ac(10) === 0), k = ks[ac(ks.length)] ?? Object.keys(g)[0]; P.responder(g[k][ac(g[k].length)][1]);
    const f = P.p.foguete, l = [...P.mao, ...Object.values(P.baralhos).flat(), ...Object.values(P.p).filter(Boolean).flatMap(x => x.cartas.map(y => y.id))]; if (f) assert(f.wet >= (P.mov ? 0 : P.seco) && Number.isFinite(f.wet), `${s}: ${P.ultima}`); assert(l.length === MEIO && new Set(l).size === MEIO, `cartas ${l.length}: ${P.ultima}`); assert(P.aquas >= 0, P.ultima); for (const k in P.p) assert(k === 'leo' || !P.p[k] || P.p[k].cartas.length || P.p[k].ft, 'stack vazio: ' + P.ultima);
    const t = (P.pedido ? [...P.pedido.opcoes, ...(P.pedido.nao || [])].map(o => o.texto + (o.motivo ?? '') + (o.motivo !== undefined ? o.regra : '')).join() : '') + P.log.slice(-3).map(x => x.t); const ruim = t.search(/undefined|NaN|null|\[object/); assert(ruim < 0, t.slice(Math.max(0, ruim - 60), ruim + 20));
  }
  return { P, c };
}
test('Core ao acaso: 60 pobres e 90 ricas, sem quebrar, e se refazem iguais', () => {
  assert.equal(N, 77); const viu = new Set(); for (let s = 0; s < 150; s++) { const { P, c } = joga(s, s < 60 ? 0 : 60); for (const l of P.log) viu.add(l.k); if (s % 10 === 0) { assert.deepEqual(new Core(DADOS, c, P.respostas).log, P.log); } }
  for (const k of ['evento', 'conselho', 'dano', 'passo', 'perigo', 'disco']) assert(viu.has(k), 'nunca aconteceu: ' + k);
});
