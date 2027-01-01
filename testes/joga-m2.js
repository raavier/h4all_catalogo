import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { imperio2, imperio3 } from './imperio2.js';
import { imperioF } from './imperio-f.js';
import { novaCore } from '../motor/core.js';

const RAROS = ['descartar', 'alijar', 'fogg', 'decom', 'virar', 'vender', 'parar', 'desiste', 'trocar', 'fim', 'desancorar', 'crime', 'inspirar'];
/** `fut`: joga com Futures, a partir de uma posição em que aquele Future está pronto. */
export function joga(s, rica, modulos = [2], fut) {
  const c = novaCore({ cenario: s % 2 ? 'ceo' : 'altruismo', crew: [DADOS.rfg.crews[s % 6].id, s % 4 < 2 ? 'f' : 'v'], semente: s * 77 + 1, extra: 40, modulos, ...(fut ? { futuros: true } : {}) }), P = criaCore(DADOS, c); if (fut) imperioF(P, fut); else if (rica) (rica === 2 ? imperio3 : imperio2)(P, s); let r = s * 991 + 7, n = 0; const ac = m => { r = (r * 1103515245 + 12345) & 0x7fffffff; return (r >> 8) % m; }, conta = () => [...P.mao, ...P.filaC, ...Object.values(P.baralhos).flat(), ...Object.values(P.p).filter(Boolean).flatMap(x => x.cartas.map(y => y.id))], total = conta().length, viu = new Set();
  while (!P.fim && n++ < 600) {
    const g = Object.groupBy(P.pedido.opcoes.map((o, i) => [o.k, i]), x => x[0]), ks = Object.keys(g).filter(k => !RAROS.includes(k) || ac(8) === 0), k = (fut && g.futuro && ac(2) ? 'futuro' : ks[ac(ks.length)]) ?? Object.keys(g)[0], o = P.pedido.opcoes[g[k][ac(g[k].length)][1]]; viu.add(k); if (o.graca) viu.add(o.graca); if (o.oficio) viu.add('oficio'); P.responder(P.pedido.opcoes.indexOf(o));
    const l = conta(), em = `${s}${rica ? ' rica' : ''}${fut ? ` ${fut}` : ''} [${modulos}] ${P.ultima}`; assert(l.length === total && new Set(l).size === total, `cartas ${l.length} de ${total}: ${em}`); assert(P.aquas >= 0 && Number.isInteger(P.aquas), `Aquas ${P.aquas}: ${em}`);
    for (const k in P.p) { const q = P.p[k]; if (!q) continue; assert(k === 'leo' || q.cartas.length || q.ft || q.iso, `stack vazio ${k}: ${em}`); if (q.wet !== undefined) assert(Number.isFinite(q.wet) && q.wet >= (P.mov ? 0 : P.secoDe(q)), `Wet Mass de ${k}: ${em}`); if (k.startsWith('bernal')) { const b = q.cartas.filter(c => P.ehBernal(c)); assert(b.length === 1, `${k} com ${b.length} Bernals: ${em}`); assert((q.wet === undefined) === !!b[0].ancora, `tanque e âncora: ${em}`); } else if (k === 'orbita') assert(!q.cartas.some(c => P.ehBernal(c)), `Bernal fora do lugar, ${k}: ${em}`); }
    assert(P.minhasBernais().length <= 2, `Bernals demais: ${em}`); if (!P.pedido || P.pedido.k === 'acao') assert(P.emJogo().length <= P.vagasColono, `Colonists demais: ${em}`); assert(P.home || P.p.leo.no === P.M.leo, `banco fora de casa: ${em}`);
    const t = (P.pedido ? [...P.pedido.opcoes, ...(P.pedido.nao || [])].map(o => o.texto + (o.motivo ?? '') + (o.motivo !== undefined ? o.regra : '')).join() : '') + P.log.slice(-3).map(x => x.t), ruim = t.search(/undefined|NaN|null|\[object/); assert(ruim < 0, `${em}: ${t.slice(Math.max(0, ruim - 60), ruim + 20)}`);
  }
  P.placar(); return { P, c, viu, n };
}
