// O conselheiro do Exodus completo: melhorias, isobank, filas, filhos e a nave estelar. Devolve null quando não tem nada a dizer.
import { plural, viagens } from './voo.js';
import { dureza } from './guia-m4.js';
import { AUM, ESTELAR, MINIMO } from './exodo.js';

const isos = n => plural(n, 'isótopo', 'isótopos'), resta = P => (P.fimEstelar ?? P.cen.max) - P.ano, MAX = 18;
/** Quanto interessa cada melhoria, e por quê. */
function gosto(P, x) {
  const t = { goo: [3, 'Ajuda a fabricar e a tirar água onde ele está.'], warden: [x.lado === 2 ? 4 : 3, 'Ele passa a prospectar sozinho.'], heart: x.lado === 1 ? [resta(P) >= 14 ? 6 : 0, 'O filho leva 10 anos para crescer: quanto antes, melhor. E ele herda todas as melhorias.'] : [3.5, 'Mais 1 delegado muda de lugar a cada Fundraise.'], jar: [x.lado === 1 ? 4.5 : 3.5, x.lado === 1 ? 'Ele deixa de pesar na nave.' : 'O FINAO passa a poder sair de qualquer tanque seu.'], battery: [3, 'Um gerador ou reator a menos para lançar.'], engine: [x.lado === 1 ? 5 : 3, 'Cada reabastecimento rende mais.'] }[x.a];
  return { v: t[0] + Math.min(3, P.chipsDe(x.id).length) + (P.carta.get(x.id).robo ? -1 : 0), pq: t[1] };
}
/** As perguntas que só o Exodus completo faz. */
export function perguntaX(P, { o, i, diz }, mem) {
  const k = P.pedido.k, q = o.find(x => !x.passa)?.k, nao = o.findIndex(x => x.passa);
  if (k === 'mover' && P.nave === ESTELAR) {
    const g = mem.rotaX?.shift(), jg = g ? i(x => x.k === 'passo' && x.rota === g.rota && x.para === g.no) : -1; if (jg >= 0) return diz(jg, `Siga para ${P.nome(g.no)}`, 'É o caminho da nave estelar até a saída do mapa.'); if (mem.rotaX) { mem.rotaX = null; const j = i('parar'); if (j >= 0) return diz(j, 'Pare aqui', 'No ano que vem ela anda de novo.'); }
    const r = saida(P), p = r?.passos[0]; return (p?.turno === 1 && diz(i(x => x.rota === p.rota && x.para === p.no), `Siga para ${P.nome(p.no)}`, 'É o caminho da nave estelar até a saída do mapa.')) || diz(i('parar'), 'Pare aqui', 'No ano que vem ela anda de novo.') || diz(0, o[0].texto, 'É o único caminho.'); }
  if (q === 'chip') {
    const l = o.map((x, j) => ({ x, j })).filter(({ x }) => x.k === 'chip' && !x.de).map(e => ({ ...e, ...gosto(P, e.x) })).sort((a, b) => b.v - a.v), m = l[0]; return m && m.v > 0 ? diz(m.j, m.x.texto, m.pq, 'Junte as melhorias num Colonist só: na partida da nave estelar, cada uma dele vale 1 VP. E promover pede várias no mesmo lugar.') : diz(nao, o[nao].texto, 'As outras melhorias já estão em uso, e mudá-las de dono não compensa.');
  }
  if (q === 'fila') return diz(i(x => x.k === 'fila' && !x.fora), 'Chame um earthborn', P.pedido.perde?.length ? 'Um spaceborn faria você perder os earthborns que já tem.' : 'Earthborns podem ter filhos, e não fecham a outra fila. Spaceborns e Robots trazem o sindicato.');
  if (q === 'filho') { const j = Math.max(0, i(x => /já promovido/.test(x.texto))); return diz(j, o[j].texto, 'Ele assume o lugar do pai com todas as melhorias.'); }
  if (q === 'robo') { const ts = new Set([...P.fabricas.keys()].map(n => P.M.nos[n].site.tipo)), j = Math.max(0, i(x => ['any', ...ts].includes(P.carta.get(x.id).esp))); return diz(j, o[j].texto, ts.has(P.carta.get(o[j].id).esp) ? 'Você já tem uma fábrica desse tipo: dá para construí-lo.' : 'Um Robot na mão só entra em jogo por uma fábrica do tipo dele.'); }
  if (q === 'vira') { const l = o.map((x, j) => [+x.texto.match(/para (\d+)/)?.[1] || 0, j]).sort((a, b) => b[0] - a[0])[0]; return diz(l[1], o[l[1]].texto, 'É a glória que mais ganha.'); }
  if (q === 'scan') return diz(P.banco ? 0 : nao, o[P.banco ? 0 : nao].texto, 'No isobank ele conta para a partida da nave estelar.'); if (q === 'bolsa') { const tem = new Set(P.mao.map(id => P.carta.get(id).tipo)), j = Math.max(0, i(x => x.k === 'bolsa' && !tem.has(x.tipo))); return diz(j, o[j].texto, 'É de graça, e desse tipo você ainda não tem nenhuma.'); }
  if (q === 'paga8') { const j = P.aquas >= 14 ? i('paga8') : i('vai'); return diz(j, o[j].texto, j === i('vai') ? 'Ele só volta para perto da Terra, com as melhorias.' : 'Sobra dinheiro, e ele continua no lugar certo.'); } if (q === 'vai') return diz(0, o[0].texto, 'Ele volta para perto da Terra, com as melhorias.');
  if (['fundo', 'troca', 'descartar'].includes(q) && k === 'guardar' && nao >= 0) return diz(nao, o[nao].texto, 'Não há ganho claro em mexer nisso agora.'); if (['promove', 'cubo', 'erguer'].includes(q)) return diz(0, o[0].texto, 'É um presente do contrato: fique com o que ajuda sempre.');
  if (k !== 'alvos' && (q === 'dispensa' || q === 'alvo')) { if (nao >= 0) return diz(nao, o[nao].texto, 'Quem está em jogo ainda ajuda.'); const l = o.map((x, j) => [P.chipsDe(x.id).length * 3 + (P.emJogo().find(y => y.c.id === x.id)?.c.lado === 'r' ? 2 : 0), j]).sort((a, b) => a[0] - b[0])[0]; return o[0].d ? null : diz(l[1], o[l[1]].texto, 'É quem menos faz falta: tem menos melhorias.'); }
  if (k === 'guardar' && !o.some(x => x.d)) return diz(nao >= 0 ? nao : 0, o[nao >= 0 ? nao : 0].texto, nao >= 0 ? 'Não há ganho claro em mexer nisso agora.' : 'As opções se equivalem.');
  return o.every(x => x.passa) ? diz(0, o[0].texto, 'Não há o que escolher aqui.') : null;
}
/** O risco pesa mais que o tempo: a radiação pode levar o gerador, e a nave ficaria parada. */
const peso = r => r.turnos + r.perigos * 2 + r.rad * 5;
/** O melhor caminho da nave estelar até uma das saídas do mapa, mesmo que outra nave esteja escolhida ou que ela ainda não tenha partido. */
function saida(P, queima = P.queima) {
  const g = P._guia ??= {}, k = `${P.respostas.length}${queima}`; if (g.saida?.k === k) return g.saida.r; const antes = [P.sel, P.p.estelar, P.queima]; let m = null;
  try { P.sel = ESTELAR; P.queima = queima; if (!P.p.estelar) { const no = P.isoNo, tw = P.gwEm(no, true), ids = tw ? [tw.c.id, ...P.suportesDe(tw.k, tw.c.id)] : []; P.p.estelar = { no, cartas: tw ? P.p[tw.k].cartas.filter(c => ids.includes(c.id)) : [], ft: 0 }; } P._mot = null; const V = viagens(P.M, P.motoresNave(), P.ligavelNave, P.ctx, P.regras, { agora: P.mov ? P.estado() : null, maxTurnos: 10 }); for (const n of P.M.nos) { if (!P.naSaida(n.id)) continue; const r = V.para(n.id); if (r && (!m || peso(r) < peso(m))) m = r; } } finally { [P.sel, P.p.estelar, P.queima] = antes; P._mot = null; }
  g.saida = { k, r: m }; return m;
}
/** O que fazer no ano. */
export function conselhoX(P, { o, i, diz }, mem) {
  const s = P.p.estelar, cu = i('cumprir'); if (cu >= 0) return null;
  if (s && !s.partida && !P.estelarMoveu) {
    const r = saida(P), prazo = P.fimEstelar - P.ano + 1; if (P.sel !== ESTELAR && (r || saida(P, true))) { const j = i(x => x.k === 'nave' && x.nave === ESTELAR); if (j >= 0) return diz(j, 'Escolha a nave estelar', `Ela precisa sair do mapa até o fim do ano ${P.fimEstelar}.`); }
    else if (P.sel === ESTELAR) { const mais = !P.queima && P.isototal > MINIMO && (!r || r.turnos > prazo - 2) && saida(P, true), q = mais && (!r || mais.turnos < r.turnos) ? i(x => x.k === 'queima' && !x.sim) : -1; if (q >= 0) return diz(q, o[q].texto, r ? `Sem afterburn ela chega em ${plural(r.turnos, 'ano', 'anos')}, e faltam ${prazo}.` : 'Com net thrust 1 ela não chega a nenhuma saída.'); const p = r?.passos[0], j = p ? i(x => x.k === 'passo' && x.rota === p.rota && x.para === p.no) : -1; if (j >= 0) { mem.rotaX = r.passos.filter(x => x.turno === 1).slice(1); return diz(j, 'Voe rumo à saída', `Chega em ${plural(r.turnos, 'ano', 'anos')}, contando este. O prazo é o ano ${P.fimEstelar}.`); } }
  }
  const dec = i('decolar'); if (dec >= 0 && !P.cen.ceo && P.isototal >= MAX + 1 && saida(P, false)?.turnos <= 7 && (saida(P, false).rad <= 3 || resta(P) <= 24)) return diz(dec, o[dec].texto, `O isobank tem ${isos(P.isototal)}, e a vitória pede ${MAX} na saída do mapa.`, `Ela terá 9 anos para sair. ${P.discos > 1 ? 'Os outros Seniority Disks saem do jogo.' : ''}`);
  const im = o.findIndex(x => x.k === 'implantar' && P.implantes(x.no).some(y => !y.de && gosto(P, y).v > 0)); if (im >= 0) return diz(im, o[im].texto, 'Melhorias abrem a promoção do Colonist, do Freighter, da Bernal e do GW Thruster.', o[im].livre ? 'E desta vez é ação livre.' : null);
  const pr = i('promover'); if (pr >= 0) return diz(pr, o[pr].texto, 'O lado roxo é melhor em tudo.');
  const de = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'deposita').sort((a, b) => b[0].n - a[0].n)[0]; if (de) return diz(de[1], de[0].texto, `No cofre ele paga FINAO, e conta para a partida: com ${MINIMO} ela já é possível, e com ${MAX} vale o máximo.`);
  const ve = i(x => x.k === 'cambio' && x.vende); if (ve >= 0 && P.aquas < 10) return diz(ve, o[ve].texto, 'Falta dinheiro, e ele não serve parado em LEO.'); const co = i(x => x.k === 'cambio' && !x.vende); if (co >= 0 && P.isobanqueiro && P.aquas >= 18) return diz(co, o[co].texto, 'Sobra dinheiro, e cada isótopo no cofre aproxima a nave estelar da próxima faixa de VP.');
  if (!P.operou && P.isototal < MAX + 2) { const l = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'isotopo' && (!P.monetizado || P.lados(x.no).includes(P.isoNo))).sort((a, b) => b[0].n - a[0].n)[0]; if (l) return diz(l[1], l[0].texto, P.monetizado ? `O isobank tem ${isos(P.isototal)}. A partida da nave estelar pede ${MINIMO}, e vale mais com 12 e com ${MAX}.` : 'O primeiro isótopo funda o isobank, abre o baralho Exodus e vira os contratos para o lado dourado. O FINAO passa a custar 1 isótopo.'); }
  if (!P.operou && !P.contrato && !P.exodusFeito && !P.semContrato('EX') && resta(P) >= 8) { const id = P.baralhosC.EX[0], j = i('renda'), d = id && dureza(P, P.carta.get(id), mem.vai); if (id && j >= 0 && d.d <= 4.5) return diz(j, 'Fundraise: busque um contrato Exodus', `**${P.carta.get(id).f.nome}** está no alto do baralho Exodus, que não depende da lei: ${d.pq}.`, P.cen.ceo ? 'O conselho quer um contrato Exodus cumprido antes do fim.' : 'Sem um contrato Exodus cumprido, a nave estelar não parte.'); }
  return null;
}
/** Com que melhorias ela contaria: usado pelas telas. */
export const faltaChip = P => AUM.filter(a => P.temIcone(a) && !P.chips[a]);
