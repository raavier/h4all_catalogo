import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Core, novaCore } from '../motor/core.js';
import { conselho } from '../motor/guia.js';
/** O conselheiro joga, com um lance ao acaso de vez em quando: é o que um aprendiz faria. */
export function joga(s, acaso, anos = 48) {
  const c = novaCore({ crew: [DADOS.rfg.crews[s % 6].id, s % 12 < 6 ? 'f' : 'v'], semente: s * 31 + 5 }), P = new Core(DADOS, c); let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; };
  while (!P.fim && P.ano <= anos && n++ < 900) {
    const o = P.pedido.opcoes, a = conselho(P); assert(a && o[a.i], `${s}, ano ${P.ano}: sem conselho em ${P.pedido.k}`); const t = [a.t, ...a.pq].join(); assert(!/undefined|NaN|null|\[object/.test(t), t); P.responder(ac(100) < acaso ? ac(o.length) : a.i);
    const u = P.log.slice(-4).map(l => l.t).join(); assert(!/undefined|NaN|null|\[object/.test(u), u); assert(P.aquas >= 0);
  }
  assert(n < 900, `${s}: andou em círculos`); assert.deepEqual(new Core(DADOS, c, P.respostas).log, P.log); return P;
}
test('o conselheiro joga o Core até o fim, constrói fábricas e passa pelas quatro reuniões', () => { const l = [9, 10].map(s => joga(s, 0)); assert(l.some(P => P.ano === 48 && !P.demitido), l.map(P => `${P.ano}/${P.placar().total}`).join()); assert(l.some(P => P.fabricas.size >= 2)); });
test('com lances ao acaso no meio, nada quebra', () => { const viu = new Set(); for (const s of [2, 6, 7]) for (const l of joga(s, 12).log) viu.add(l.k); assert(viu.has('passo')); });
