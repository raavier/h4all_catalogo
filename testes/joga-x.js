// Partidas ao acaso com o Exodus completo (Módulos 1, 2 e 4 com Futures). A cada passo confere cartas, isótopos, melhorias e textos.
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { novaCore } from '../motor/core.js';
import { AUM } from '../motor/exodo.js';
import { conselho } from '../motor/guia.js';
import { imperioX, semeiaX } from './imperio-x.js';

const RAROS = ['descartar', 'alijar', 'fogg', 'decom', 'virar', 'vender', 'parar', 'desiste', 'trocar', 'fim', 'desancorar', 'crime', 'nao', 'falta', 'ft', 'esvaziar', 'encher', 'carta', 'terra'], GOSTA = ['cumprir', 'aceita', 'implantar', 'chip', 'isotopo', 'deposita', 'decolar', 'futuro', 'cambio', 'promover', 'filho', 'escavar', 'rival', 'queima', 'bolsa', 'nave'];
const SELO = /undefined|NaN|null|\[object/;
export const novaX = (x = {}) => novaCore({ cenario: 'ceo', crew: [DADOS.rfg.crews[1].id, 'f'], semente: 9, modulos: [1, 2, 4], futuros: true, ...x });
/** Uma partida: `rico` é o império pronto; `passos`, o limite. Devolve o que aconteceu nela. */
export function jogaX(s, rico, passos = 500) {
  const c = novaX({ cenario: s % 2 ? 'ceo' : 'altruismo', crew: [DADOS.rfg.crews[s % 6].id, s % 4 < 2 ? 'f' : 'v'], semente: s * 131 + 3, extra: 40 }), P = criaCore(DADOS, c); if (rico) { imperioX(P, s); if (s % 4) { semeiaX(P, s); P.it = P.jogo(); P.ano = 0; P.avanca(); } }
  let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; }, base = id => id.replace(/v$/, ''), conta = () => [...P.mao, ...P.filaC, ...P.filaS, ...P.mesa, ...Object.values(P.baralhos).flat(), ...Object.values(P.baralhosC).flat(), ...P.cumpridos, ...(P.saiu?.cartas ?? []), ...(P.contrato && !P.ondeC ? [P.contrato.id] : []), ...Object.values(P.p).filter(Boolean).flatMap(x => x.cartas.map(y => y.id))].map(base), total = conta().length, viu = new Set();
  while (!P.fim && n++ < passos) {
    const g = Object.groupBy(P.pedido.opcoes.map((o, i) => [o.k, i]), x => x[0]), ks = Object.keys(g).filter(k => !RAROS.includes(k) || ac(8) === 0), gosto = Object.keys(g).filter(k => GOSTA.includes(k)), k = (gosto.length && ac(3) === 0 ? gosto[ac(gosto.length)] : ks[ac(ks.length)]) ?? Object.keys(g)[0], i = g[k][ac(g[k].length)][1], o = P.pedido.opcoes[i], log = P.log.length; viu.add(k); if (o.f) viu.add('f:' + o.f); if (o.iso && o.k === 'finao') viu.add('finaoiso'); if (o.graca) viu.add('g:' + o.graca);
    if (ac(rico ? 9 : 25) === 0) { const a = conselho(P); assert(!a || (P.pedido.opcoes[a.i] && a.pq.every(t => typeof t === 'string') && !SELO.test([a.t, ...a.pq].join())), `conselho em ${P.pedido.k}, partida ${s}, jogada ${n}: ${JSON.stringify(a)}`); }
    const em = `${s}${rico ? ' rica' : ''} jogada ${n}, ano ${P.ano}: ${o.texto}`; try { P.responder(i); } catch (e) { e.message = `${em}: ${e.message}`; throw e; }
    const l = conta(); assert(l.length === total && new Set(l).size === total, `cartas ${l.length} de ${total}: ${em}`); for (const v of [P.aquas, P.cofre, P.esp]) assert(v >= 0 && Number.isInteger(v), `conta ${v}: ${em}`);
    for (const k in P.p) { const q = P.p[k]; if (q) { assert(k === 'leo' || q.cartas.length || q.ft || q.iso, `stack vazio ${k}: ${em}`); assert(q.ft >= 0 && (q.iso ?? 0) >= 0, `tanque ${k}: ${em}`); if (q.wet !== undefined) assert(Number.isFinite(q.wet) && q.wet >= (P.mov ? 0 : P.secoDe(q)) - 1e-6, `Wet Mass de ${k} ${q.wet} ${P.secoDe(q)}: ${em}`); } }
    if (P.pedido?.k === 'turno') {
      for (const a of AUM) if (P.chips[a] && !P.saiu?.cartas.includes(P.chips[a].id)) assert(P.emJogo().some(x => x.c.id === P.chips[a].id), `melhoria ${a} solta: ${em}`); assert(!P.filho || P.chips.heart?.lado === 1, `filho sem pai: ${em}`); assert(P.emJogo().length <= P.vagasColono, `gente demais: ${em}`); assert(!P.voando || (P.p.estelar && P.anarquia), `nave estelar: ${em}`); assert(!P.banco || P.isoNo != null, `isobank sem lugar: ${em}`);
      const fora = P.emJogo().filter(x => P.deFora(x.c.id)).length; if (!P.emancipados) assert(!(fora && P.emJogo().length > fora), `earthborn e spaceborn juntos: ${em}`); if (P.contrato) assert(P.dividaC >= 0 && P.cc.regra[P.contrato.etapa] && (!P.contrato.falhou || !P.ondeC), `contrato: ${em}`);
    }
    const t = (P.pedido ? [P.pedido.texto, ...[...P.pedido.opcoes, ...(P.pedido.nao || [])].map(o => o.texto + (o.motivo ?? '') + (o.motivo !== undefined ? o.regra : ''))].join() : '') + P.log.slice(log).map(x => x.t), ruim = t.search(SELO); assert(ruim < 0, `${em}: ${t.slice(Math.max(0, ruim - 60), ruim + 20)}`); for (const x of P.log.slice(log)) if (x.k === 'cumpriu' && /Contrato cumprido/.test(x.t)) viu.add('contrato');
    if (P.saiu) viu.add('saiu'); if (P.naufragou) viu.add('naufragou'); if (P.emancipados) viu.add('emancipados'); if (P.wunder) viu.add('wunder'); if (P.banco?.bernal) viu.add('isobanker');
  }
  const q = P.placar(); assert(Number.isInteger(q.total) && q.total === q.l.reduce((a, x) => a + x.vp, 0), 'placar'); assert(!SELO.test(JSON.stringify([q.l.map(x => [x.nome, x.como]), P.pedidos ? P.meusFuturos().map(f => f.pede.map(p => p.t + (p.agora ?? ''))) : ''])), 'texto do placar'); return { P, c, viu, n };
}
