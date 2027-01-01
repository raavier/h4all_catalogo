// Partidas ao acaso com o Módulo 4, sozinho ou com os outros. A cada passo confere cartas, cubos, dinheiro e textos.
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { novaCore } from '../motor/core.js';
import { imperio } from './imperio.js';
import { imperio4 } from './imperio4.js';
import { imperio2 } from './imperio2.js';

const RAROS = ['descartar', 'alijar', 'fogg', 'decom', 'virar', 'vender', 'parar', 'desiste', 'trocar', 'fim', 'desancorar', 'crime', 'nao', 'falta', 'ft', 'esvaziar', 'encher'], GOSTA = ['cumprir', 'aceita', 'lobby', 'quitar', 'insight', 'tophat', 'regime', 'seguro', 'renda'];
/** Põe na mão do jogador um contrato, já no foguete, e leva o foguete a um lugar que serve. */
export function semeia(P, s) {
  const l = DADOS.m4.cartas, c = l[s % 36], b = P.baralhosC[c.baralho]; b.splice(b.indexOf(c.id), 1); P.contrato = { id: c.id, b: c.baralho, fim: P.ano + 6, pago: 0, lancado: true, etapa: 0, visto: [], site: null, decolou: false, falhou: false }; const f = P.p.foguete; if (f) P.ajusta(() => f.cartas.push({ id: c.id, lado: 'f' })); else P.p.leo.cartas.push({ id: c.id, lado: 'f' });
  for (const x of l) if (x.id !== c.id && (s * 7 + l.indexOf(x) * 5) % 6 === 0) { const q = P.baralhosC[x.baralho]; q.splice(q.indexOf(x.id), 1); P.cumpridos.push(x.id); }
  if (f && s % 2) { const p = c.regra[0], no = P.M.nos.find(n => P.serveC(p, n.id) && !n.pouso)?.id; if (no != null) { f.no = no; P.andou = [{ no, fly: false }]; } P.contrato.site = null; } P.ligaSozinho();
}
export function joga(s, modulos, rica) {
  const c = novaCore({ cenario: s % 2 ? 'ceo' : 'altruismo', crew: [DADOS.rfg.crews[s % 6].id, s % 4 < 2 ? 'f' : 'v'], semente: s * 131 + 3, extra: 40, modulos }), P = criaCore(DADOS, c); if (rica) { (modulos.includes(2) ? imperio2 : modulos.includes(1) ? imperio : imperio4)(P, s); semeia(P, s); const a = P.ano; P.it = P.jogo(); P.ano = a - 1; P.avanca(); }
  let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; }, conta = () => [...P.mao, ...(P.filaC ?? []), ...Object.values(P.baralhos).flat(), ...Object.values(P.baralhosC).flat(), ...P.cumpridos, ...(P.contrato && !P.ondeC ? [P.contrato.id] : []), ...Object.values(P.p).filter(Boolean).flatMap(x => x.cartas.map(y => y.id))], total = conta().length, viu = new Set();
  while (!P.fim && n++ < 700) {
    const g = Object.groupBy(P.pedido.opcoes.map((o, i) => [o.k, i]), x => x[0]), ks = Object.keys(g).filter(k => !RAROS.includes(k) || ac(8) === 0), gosto = Object.keys(g).filter(k => GOSTA.includes(k)), k = (gosto.length && ac(3) === 0 ? gosto[ac(gosto.length)] : ks[ac(ks.length)]) ?? Object.keys(g)[0], o = P.pedido.opcoes[g[k][ac(g[k].length)][1]]; viu.add(k); if (o.via) viu.add('via'); if (o.livre && k === 'boost') viu.add('boostlivre'); if (o.lei) viu.add('leipesquisa'); P.responder(P.pedido.opcoes.indexOf(o));
    const l = conta(), em = `${s}${rica ? ' rica' : ''} [${modulos}] ${P.ultima}`; assert(l.length === total && new Set(l).size === total, `cartas ${l.length} de ${total}: ${em}`); assert(P.aquas >= 0 && Number.isInteger(P.aquas), `Aquas ${P.aquas}: ${em}`);
    for (const i in P.deleg) assert(P.deleg[i] >= 0, `delegados em ${i}: ${em}`); if (P.pedido?.k === 'turno') { assert(P.reserva >= 0 || !P.totalDeleg, `cubos ${P.cubos} + ${P.totalDeleg}: ${em}`); const m = Math.max(...Object.values(P.deleg)); assert(m ? P.deleg[P.lei] === m : P.lei === 'centrist', `lei ${P.lei} ${JSON.stringify(P.deleg)}: ${em}`); }
    if (P.contrato) { assert(P.dividaC >= 0 && P.cc.regra[P.contrato.etapa], `contrato: ${em}`); assert(!P.contrato.falhou || !P.ondeC, `contrato em falta no mapa: ${em}`); }
    for (const k in P.p) { const q = P.p[k]; if (q) { assert(k === 'leo' || q.cartas.length || q.ft || q.iso, `stack vazio ${k}: ${em}`); if (q.wet !== undefined) assert(Number.isFinite(q.wet) && q.wet >= (P.mov ? 0 : P.secoDe(q)), `Wet Mass de ${k}: ${em}`); } }
    const t = (P.pedido ? [P.pedido.texto, ...[...P.pedido.opcoes, ...(P.pedido.nao || [])].map(o => o.texto + (o.motivo ?? '') + (o.motivo !== undefined ? o.regra : ''))].join() : '') + P.log.slice(-4).map(x => x.t), ruim = t.search(/undefined|NaN|null|\[object/); assert(ruim < 0, `${em}: ${t.slice(Math.max(0, ruim - 60), ruim + 20)}`);
  }
  const q = P.placar(); assert(Number.isInteger(q.total) && q.total === q.l.reduce((a, x) => a + x.vp, 0), 'placar'); return { P, c, viu, n };
}
