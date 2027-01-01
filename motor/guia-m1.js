// O conselheiro do Módulo 1: o Freighter leva produtos a LEO, promover e construir elevadores. Devolve null quando não tem nada a dizer.
import { viagens, plural } from './voo.js';

/** As viagens da nave escolhida: o Freighter não gasta combustível, só anos. */
const voa = (P, x = {}) => viagens(P.M, P.motoresNave(), P.ligavelNave, P.ctx, P.regras, { maxTurnos: 16, ...x });
export const vendavel = (P, c) => c.lado === 'v' && P.carta.get(c.id).esp !== 'any' && P.carta.get(c.id).tipo !== 'freighter';
/** Vale produzir aqui? Só se o Freighter está na fábrica e a carta cabe nele. */
export const levaria = (P, no, id) => P.p.cargueiro?.no === no && P.cabe('cargueiro', P.carta.get(id).v.massa, no, { id });

export function emMovimento(P, { o, i, diz }, mem) {
  const V = mem.alvoF != null ? voa(P, { alvo: mem.alvoF, agora: P.estado() }).para(mem.alvoF) : null, p = V?.passos[0];
  return (p?.turno === 1 && diz(i(x => x.rota === p.rota && x.para === p.no), `Siga para ${P.nome(p.no)}`, 'É o caminho do Freighter.')) || diz(i('parar'), 'Pare aqui', 'No ano que vem ele anda de novo.') || diz(0, o[0].texto, 'Num lander burn não se para.');
}
export function conselhoM1(P, { o, i, diz }, mem) {
  const s = P.p.cargueiro, resta = P.cen.max - P.ano, el = i('elevador'), pr = i('promover');
  if (el >= 0 && P.aquas >= P.finao) return diz(el, o[el].texto, 'A fábrica ligada passa a valer o dobro do preço no fim, e as Claims das pontas ficam suas.', `Você tem ${plural(P.aquas, 'Aqua', 'Aquas')}: dá para pagar o FINAO e não depender do dado.`);
  if (pr >= 0) return diz(pr, o[pr].texto, P.ehFrete(o[pr].id) ? 'Com a frota, toda fábrica pode voar: dá para fundar outras em Claims que você já tem.' : 'O lado roxo é melhor em tudo.');
  const fz = P.minha('freighter')?.mao ? o.findIndex(x => x.k === 'produzir' && P.ehFrete(x.id)) : -1; if (fz >= 0 && resta > 8) return diz(fz, o[fz].texto, 'O Freighter leva os produtos desta fábrica a LEO, sem gastar combustível e sem ocupar o foguete.');
  if (!s) return null; const pretas = s.cartas.filter(c => vendavel(P, c));
  if (s.no === P.porto && pretas.length) return diz(i(x => x.k === 'carta' && x.de === 'cargueiro' && x.para === 'leo' && x.id === pretas[0].id), `Descarregue ${P.face(pretas[0]).nome} ${P.home ? 'em casa' : 'em LEO'}`, `Ali ela se vende por ${P.preco(P.carta.get(pretas[0].id).esp)} Aquas.`);
  const carrega = o.findIndex(x => x.k === 'carta' && x.para === 'cargueiro' && x.no == null && P.fabricas.has(s.no) && vendavel(P, P.p[x.de].cartas.find(c => c.id === x.id))); if (carrega >= 0) return diz(carrega, o[carrega].texto, 'O Freighter leva até LEO, onde ela vale dinheiro.');
  if (P.freteMoveu || (P.grande != null && P.colonias.has(P.grande))) return null; const fab = [...P.fabricas.keys()].filter(no => no !== s.no && P.mao.some(id => P.carta.get(id).esp === P.M.nos[no].site.tipo));
  const quer = pretas.length ? [P.porto] : P.fabricas.has(s.no) ? [] : fab; if (!quer.length) return null; const nave = i(x => x.k === 'nave' && x.nave === 'cargueiro');
  if (P.nave !== 'cargueiro') { if (mem.semRota === `${s.no}:${quer}`) return null; return diz(nave, 'Escolha o Freighter', pretas.length ? 'Ele tem produto para levar a LEO.' : 'Ele pode buscar mais produtos na sua fábrica.'); }
  const V = voa(P), l = quer.map(no => ({ no, r: V.resumo(no) })).filter(x => x.r && x.r.turnos < resta - 1).sort((a, b) => a.r.turnos - b.r.turnos)[0]; if (!l) { mem.semRota = `${s.no}:${quer}`; const j = i(x => x.k === 'nave' && x.nave === 'foguete'); return j >= 0 ? diz(j, 'Volte para o foguete', 'O Freighter não chega a tempo a lugar nenhum útil.') : null; }
  mem.alvoF = l.no; const p = V.para(l.no).passos[0]; return p.turno === 1 ? diz(i(x => x.k === 'passo' && x.rota === p.rota && x.para === p.no), `Mova o Freighter rumo a ${P.nome(l.no)}`, `Chega em ${plural(l.r.turnos, 'ano', 'anos')}, sem gastar combustível. ${pretas.length ? `Leva ${pretas.map(c => P.face(c).nome).join(', ')}.` : ''}`.trim()) : null;
}
