import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Campanha } from '../motor/campanha.js';

test('partidas ao acaso: 240 sem quebrar, sem sumir carta, e se refazem iguais', () => {
  for (let s = 0; s < 240; s++) {
    const c = { jogo: 'rfg', versao: 1, cenario: s % 2 ? 'marte' : 'felicidade', crew: [DADOS.rfg.crews[s % 6].id, s % 4 < 2 ? 'f' : 'v'], semente: s * 77 + 1 }, P = new Campanha(DADOS, c); let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; };
    while (!P.fim && n++ < 700) { const g = Object.groupBy(P.pedido.opcoes.map((o, i) => [o.k, i]), x => x[0]), ks = Object.keys(g).filter(k => !['descartar', 'alijar', 'fogg', 'decom'].includes(k) || ac(12) === 0), k = ks[ac(ks.length)]; P.responder(g[k][ac(g[k].length)][1]);
      const f = P.p.foguete, l = [...P.mao, ...Object.values(P.baralhos).flat(), ...Object.values(P.p).filter(Boolean).flatMap(x => x.cartas.map(y => y.id))]; if (f) assert(f.wet >= P.seco && Number.isFinite(f.wet), P.ultima); assert(l.length === 37 && new Set(l).size === 37, 'cartas: ' + P.ultima); assert(P.aquas >= 0); const t = (P.pedido ? [...P.pedido.opcoes, ...(P.pedido.nao || [])].map(o => o.texto + (o.motivo ?? '') + (o.texto && o.motivo !== undefined ? o.regra : '')).join() : '') + P.log.slice(-3).map(x => x.t); assert(!/undefined|NaN|null/.test(t), t.match(/.{30}(undefined|NaN|null)/)?.[0]); }
    if (s % 12 === 0) assert.deepEqual(new Campanha(DADOS, c, P.respostas).log, P.log); }
});
