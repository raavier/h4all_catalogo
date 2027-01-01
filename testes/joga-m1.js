import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { imperio } from './imperio.js';
import { novaCore } from '../motor/core.js';

export function joga(s, rica) {
  const c = novaCore({ cenario: s % 2 ? 'ceo' : 'altruismo', crew: [DADOS.rfg.crews[s % 6].id, s % 4 < 2 ? 'f' : 'v'], semente: s * 77 + 1, extra: 40, modulos: [1] }), P = criaCore(DADOS, c); if (rica) imperio(P, s); let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; }, conta = () => [...P.mao, ...Object.values(P.baralhos).flat(), ...Object.values(P.p).filter(Boolean).flatMap(x => x.cartas.map(y => y.id))], total = conta().length, viu = new Set();
  while (!P.fim && n++ < 700) {
    const g = Object.groupBy(P.pedido.opcoes.map((o, i) => [o.k, i]), x => x[0]), ks = Object.keys(g).filter(k => !['descartar', 'alijar', 'fogg', 'decom', 'virar', 'vender', 'parar', 'desiste', 'trocar', 'fim'].includes(k) || ac(8) === 0), k = ks[ac(ks.length)] ?? Object.keys(g)[0]; viu.add(k); P.responder(g[k][ac(g[k].length)][1]);
    const l = conta(), f = P.p.foguete, q = P.p.cargueiro; assert(l.length === total && new Set(l).size === total, `${s}: cartas ${l.length} de ${total}: ${P.ultima}`); if (f) assert(f.wet >= (P.mov ? 0 : P.seco) && Number.isFinite(f.wet), `${s}: ${P.ultima}`); assert(P.aquas >= 0, P.ultima); for (const k in P.p) assert(k === 'leo' || !P.p[k] || P.p[k].cartas.length || P.p[k].ft || P.p[k].iso, `stack vazio ${k}: ${P.ultima}`);
    if (q) { assert(q.cartas.filter(c => P.ehFrete(c)).length === 1, `${s}: Freighter sem a carta: ${P.ultima}`); assert(P.carga() <= P.frete.f.carga, `${s}: carga demais: ${P.ultima}`); } if (P.grande != null && !P.mov) assert(q?.no === P.grande && P.fabricas.has(P.grande), `${s}: cubo grande fora do lugar: ${P.ultima}`); for (const c of P.fabricas.keys()) assert(P.claims.has(c), `${s}: fábrica sem Claim: ${P.ultima}`);
    const t = (P.pedido ? [...P.pedido.opcoes, ...(P.pedido.nao || [])].map(o => o.texto + (o.motivo ?? '') + (o.motivo !== undefined ? o.regra : '')).join() : '') + P.log.slice(-3).map(x => x.t); const ruim = t.search(/undefined|NaN|null|\[object/); assert(ruim < 0, t.slice(Math.max(0, ruim - 60), ruim + 20));
  }
  return { P, c, viu };
}
