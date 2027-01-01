// O conselheiro do Módulo 4: que lei buscar, que contrato aceitar, como levá-lo junto do foguete e o que fazer com a dívida.
import { plural } from './voo.js';
import { TODAS, IDEO, vizinhas } from './politica.js';
import { PARES } from './m4.js';

const aquas = n => plural(n, 'Aqua', 'Aquas'), nome = i => IDEO[i].nome;
/** Quão difícil é cumprir: 0 é fácil, acima de 3 é melhor não aceitar. E a razão. */
export function dureza(P, c, vai) {
  const p = c.regra[0]; let d = (c.regra.length - 1) * 1.3 + c.f.massa * .3, pq; if (p.isobanco) return P.isoNo != null ? { d: 2.5 + c.f.massa * .2, pq: 'é só levar a carta até o isobank' } : { d: 6, pq: 'ele pede um isobank, e ainda não há nenhum' }; if (p.cintos || p.anel || p.esporte || p.chipjack) return { d: 6, pq: 'ele pede uma façanha difícil de planejar' }; for (const k of ['aum', 'buggy', 'gw', 'nascido']) if (c.regra.some(x => x[k])) d += 1.5; if (p.flybys || p.entra != null || p.trecho || p.espaco != null) return { d: 6, pq: 'o caminho que ele pede é difícil de planejar' }; if (p.planta) return { d: 6, pq: 'ele pede uma usina inteira num site já perdido' };
  if (p.colonia) return P.colonias.size >= (c.regra.filter(x => x.colonia).length) ? { d: 1.5, pq: 'você já tem a colônia que ele pede' } : { d: 6, pq: 'ele pede uma colônia que você não tem' }; if (vai) { const l = vai.filter(n => P.serveC(p, n)).length; if (P._guia?.meta != null && P.serveC(p, P._guia.meta)) return { d: d - 2, pq: `${P.nome(P._guia.meta)}, o destino do foguete que você está montando, serve` }; return l ? { d: d + .5, pq: `${l === 1 ? 'um site que serve está' : `${l} sites que servem estão`} ao alcance do foguete que você está montando` } : { d: d + 5, pq: 'o foguete que você está montando não chega a um site que sirva' }; }
  const l = P.M.nos.filter(n => !n.pouso && P.serveC(p, n.id) && n.z <= 3).length; d += 3; if (l >= 6) pq = `${l} sites até a zona de Marte servem`; else if (l) { d += 2.6; pq = l === 1 ? 'só um site por perto serve' : `só ${l} sites por perto servem`; } else { d += 5; pq = 'nenhum site até a zona de Marte serve'; }
  return { d, pq };
}
const serve = (P, id, vai) => { const c = P.carta.get(id); return !P.semEste(id) && dureza(P, c, vai).d <= 3.2; }, resta = P => (P.fimEstelar ?? P.cen.max) - P.ano;
/** Os baralhos cuja carta de cima vale a pena. */
const bons = P => P.contrato || resta(P) < 8 ? [] : Object.keys(PARES).filter(b => P.baralhosC[b][0] && serve(P, P.baralhosC[b][0], P._guia?.vai));
/** Quanto vale ter esta lei ativa agora. */
function vale(P, i) {
  const r = resta(P), b = !P.contrato && Object.keys(PARES).find(b => PARES[b].includes(i)), abre = b && r >= 8 ? bons(P).includes(b) ? 3 : 1 : 0; return { equality: 2, individuality: 1.4, freedom: 1, unity: .8, authority: .5, honor: P.desfiles > 1 ? 1.5 : -.4, centrist: .6 }[i] * Math.min(1, r / 10) + abre + P.vpDaLei(i) * (r <= 12 ? 1 : .15);
}
/** A lei que sairia desta mudança, pelo voto de quem escolhe bem. */
const resultado = (P, d) => { const n = i => P.deleg[i] + (d[i] ?? 0), m = Math.max(...TODAS.map(n)); return m ? TODAS.filter(i => n(i) === m).sort((a, b) => vale(P, b) - vale(P, a))[0] : 'centrist'; };
const alvo = P => [...TODAS].sort((a, b) => vale(P, b) - vale(P, a))[0], passos = (a, b) => a === b ? 0 : vizinhas(a).includes(b) ? 1 : 2;
/** Por que esta lei: o motivo que mais pesa. */
function porque(P, i) { const b = !P.contrato && Object.keys(PARES).find(b => PARES[b].includes(i)); if (b && bons(P).includes(b)) return `A lei de ${nome(i)} abre o baralho de ${P.carta.get(P.baralhosC[b][0]).f.nome}, que dá para cumprir e adianta ${aquas(P.carta.get(P.baralhosC[b][0]).adianta)}.`; if (resta(P) <= 12 && P.vpDaLei(i)) return `No fim, a lei de ${nome(i)} daria ${P.vpDaLei(i)} VP com o que você tem hoje.`; return `A lei de ${nome(i)}: ${IDEO[i].faz}`; }

/** As perguntas que só este módulo faz. */
export function perguntaM4(P, { o, i, diz }, mem) {
  const k = P.pedido.k; if (k === 'perigo') { const j = i('tophat'); return j >= 0 ? diz(j, o[j].texto, 'É de graça, e sem risco. Uma vez por ano.') : null; } if (k !== 'politica' && k !== 'contrato') return null; const q = o.find(x => !x.passa)?.k, nao = o.findIndex(x => x.passa);
  if (['poe', 'muda', 'lei', 'tiraDeleg'].includes(q)) {
    const t = alvo(P), nota = x => { const d = x.k === 'poe' ? { [x.i]: 1 } : x.k === 'muda' ? { [x.de]: -1, [x.i]: 1 } : x.k === 'tiraDeleg' ? { [x.i]: -1 } : {}, l = x.k === 'lei' ? x.i : resultado(P, d); return vale(P, l) * 2 + (x.k === 'poe' ? 1 - passos(x.i, t) * .3 : x.k === 'muda' ? (passos(x.de, t) - passos(x.i, t)) * .3 : x.k === 'tiraDeleg' ? passos(x.i, t) * .2 : 0) + (x.passa && q === 'muda' ? .05 : 0); };
    const j = o.map((x, j) => [nota(x), j]).sort((a, b) => b[0] - a[0])[0][1], x = o[j], l = x.k === 'lei' ? x.i : resultado(P, x.k === 'poe' ? { [x.i]: 1 } : x.k === 'muda' ? { [x.de]: -1, [x.i]: 1 } : {}); return diz(j, x.texto, x.passa ? 'Os delegados já estão onde interessa.' : porque(P, l), x.k === 'poe' ? 'E cada delegado vale 1 VP no fim.' : null);
  }
  if (q === 'aceita' || q === 'troca') {
    const l = o.map((x, j) => ({ x, j })).filter(({ x }) => x.k === 'aceita').map(({ x, j }) => ({ x, j, c: P.carta.get(x.id), ...dureza(P, P.carta.get(x.id), mem.vai) })).sort((a, b) => a.d - a.c.vp * .4 - a.c.adianta * .1 - (b.d - b.c.vp * .4 - b.c.adianta * .1)), m = l[0];
    if (m && m.d <= 3.2 && resta(P) >= 8) return diz(m.j, m.x.texto, `Dá para cumprir: ${m.pq}. Vale ${m.c.vp} VP, e o dinheiro já paga o foguete.`, 'Leve a carta junto com o robonaut e a refinery: a viagem é a mesma.'); const j = i('troca'); if (j >= 0 && resta(P) >= 8) return diz(j, o[j].texto, `Este é difícil: ${m?.pq ?? 'ninguém embarcaria'}. O próximo pode ser melhor.`);
    return diz(nao, 'Nenhum agora', m ? resta(P) < 8 ? 'Não há tempo para cumprir, e a dívida custaria VP.' : `Difícil demais: ${m.pq}. Uma dívida custa 1 VP por Aqua.` : 'Ninguém embarcaria.');
  }
  if (q === 'paga') { const j = i('paga'), c = P.contrato; return P.aquas >= P.multaC ? diz(j, o[j].texto, 'O contrato continua vivo por mais um ano, e a dívida diminui.') : diz(i('falta'), 'Deixe em falta', 'A carta nem saiu do chão. A dívida continua podendo ser paga, sem pressa.'); }
  if (q === 'falta') return diz(i('falta'), o[i('falta')].texto, 'Sem dinheiro, não há escolha.'); if (q === 'seguro') return diz(i('seguro'), 'Use o seguro', 'Ele devolve mais do que custa.'); if (q === 'paga4') return diz(i('paga4'), o[i('paga4')].texto, 'Uma colônia vale VP e ajuda nos próximos passos.'); if (q === 'perdeColonia') return diz(0, o[0].texto, 'É a única saída.');
  if (q === 'regime') { const r = P.pedido, pesa = Math.max(0, ...P.p.leo.cartas.filter(c => c.lado === 'f' && c.id !== P.crew.id && !P.ehContrato(c)).map(c => P.face(c).massa)); return r.evento === 4 && pesa >= 4 ? diz(i('regime'), 'Troque o evento', 'A explosão levaria uma carta pesada que você já pagou para lançar.') : diz(nao, 'Deixe acontecer', 'Um delegado vale 1 VP. Guarde-o para um evento que doa mais.'); }
  if (q === 'disco') { const l = [...TODAS].sort((a, b) => P.vpDaLei(b) - P.vpDaLei(a) || passos(a, P.lei) - passos(b, P.lei)), j = i(x => x.i === l[0]); return diz(j, `Ponha em ${nome(l[0])}`, P.vpDaLei(l[0]) ? `Hoje ela daria ${P.vpDaLei(l[0])} VP no fim: é a que mais paga o que você tem.` : 'Nada dá VP ainda. Some ao que já é a lei ativa.'); }
  if (q === 'vender') { const usa = new Set([...(mem.nave?.xs ?? []).map(x => x.id), ...(mem.casa?.usa ?? [])]), j = i(x => x.k === 'vender' && !usa.has(x.id)); return j >= 0 ? diz(j, o[j].texto, 'O plano não usa esta carta, e a segunda venda é de graça.') : diz(nao, 'Só a primeira', 'As outras fazem parte do plano.'); } return null;
}
/** As ações livres e o Fundraise que traz contrato. */
export function conselhoM4(P, { o, i, diz }, mem) {
  const cu = i('cumprir'), c = P.contrato; if (cu >= 0) return diz(cu, o[cu].texto, P.ultimaC ? 'Está tudo certo. Entregar é ação livre, e abre a vaga para outro contrato.' : 'Esta parte está pronta. Anunciar é ação livre.', P.passoC.inex ? 'Faça antes de prospectar: o contrato pede o site ainda inexplorado.' : null);
  const q = i('quitar'); if (q >= 0 && (resta(P) <= 3 || P.aquas - o[q].n >= 8)) return diz(q, o[q].texto, 'Cada Aqua paga tira 1 VP de prejuízo.'); const j = i('renda'), rr = P.cen.ceo && P.reuniao, fv = rr?.kpi ? rr.kpi - P.vpConselho : 0; if (j >= 0 && !P.operou && fv > 0 && P.reserva > 0 && fv <= Math.min(P.reserva, rr.ano - P.ano + 1)) return diz(j, 'Fundraise: ponha mais um delegado', `O conselho cobra ${rr.kpi} VP no fim do ano ${rr.ano}, e faltam ${fv}. Cada delegado vale 1 VP na hora.`);
  if (c || P.operou || P.anarquia || resta(P) < 9) return null; const l = bons(P); if (j < 0 || !l.length) return null;
  const abre = l.find(b => !P.semContrato(b) || PARES[b].some(a => resultado(P, { [P.ideoMinha]: 1 }) === a) || TODAS.some(a => P.deleg[a] && PARES[b].some(z => P.deleg[z] + 1 >= Math.max(...TODAS.map(y => P.deleg[y]))))), x = abre && P.carta.get(P.baralhosC[abre][0]); return x ? diz(j, 'Fundraise: busque um contrato', `**${x.f.nome}** está no alto do baralho, adianta ${aquas(x.adianta)} e é viável: ${dureza(P, x, mem.vai).pq}.`, `Para abrir esse baralho, a lei ativa precisa ser ${PARES[abre].map(nome).join(' ou ')}. O Fundraise também põe e move delegados.`) : null;
}
/** O contrato como carga do próximo foguete: a carta, se está em casa e dá para levar, ou null. */
export function cargaC(P) { const c = P.contrato; if (!c || c.falhou || !P.passoC.site) return null; const k = P.ondeC, x = { id: c.id, lado: 'f', onde: k ?? 'mao' }; return !k || k === 'leo' || (k === 'foguete' && P.p.foguete.no === P.porto) ? x : null; }
/** O que um site vale a mais para quem leva o contrato. */
export function valorC(P, no, faces) { const c = P.contrato; if (!c || c.falhou || !faces.some(f => f.tipo === 'contrato') || !P.serveC(P.passoC, no)) return null; const m = P.cc.regra.length > 1; return { v: P.cc.vp * (m ? .7 : 1) + 6, pq: `${m ? 'cumpre uma parte' : 'cumpre'} o contrato ${P.cc.f.nome}, de ${P.cc.vp} VP` }; }
