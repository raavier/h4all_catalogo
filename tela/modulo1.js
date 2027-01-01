// O que só o Módulo 1 tem na tela: escolher a nave, o stack do Freighter, os isótopos, a promoção e os elevadores.
import { el, par } from './util.js';
import { plural, num } from '../motor/voo.js';
import { cupulaTxt } from '../motor/m1.js';

export const tem = P => !!P.config.modulos?.includes(1);
/** Com que nave você vai mexer: só aparece quando há mais de uma. */
export function escolheNave(P, ops, nao, acao) {
  if (!P.naves) return null; const sim = ops('nave'), n = nao('nave'), atual = n.find(o => o.sel) ?? null, todas = P.naves(); if (!todas.some(x => x.nave !== 'foguete')) return null; const livre = todas.filter(x => !x.motivo).length;
  return el('section', { id: 'naves' }, el('h3', {}, 'Qual nave você move?'), el('p', { class: 'peq' }, livre ? 'Cada nave se move uma vez por ano, na ordem que você quiser. O mapa mostra o alcance da escolhida.' : 'Todas as naves já se moveram este ano.'),
    !P.naveMoveu && P.naveP && !atual && el('div', { class: 'rota sim' }, el('b', {}, `Escolhida: ${P.naveNome.replace(/^[oa] /, '')}`), ` em ${P.nome(P.no)}`), sim.map(({ o, i }) => el('button', { class: 'op', 'data-nave': o.nave, onclick: () => acao(i) }, el('b', {}, o.texto), el('small', {}, `Em ${P.nome(o.de)}${o.nave === 'cubo' && P.fabricas.has(o.de) ? `. Ao sair, a fábrica daqui acaba, até pousar em outra Claim sua` : ''}`))),
    n.length > 0 && el('details', {}, el('summary', {}, `Naves que não podem se mover, e por quê (${n.length})`), n.map(o => el('div', { class: 'nao' }, el('b', {}, o.texto), el('br'), el('small', {}, `${P.nome(o.de)}: ${o.motivo} (${o.regra})`)))));
}
export function selosFrete(P) {
  const f = P.frete.f, j = P.carga(); return [el('span', { class: 'selo' + (j === f.carga ? ' ruim' : '') }, 'Carga ', el('b', {}, `${j} de ${f.carga}`)), P.frota && el('span', { class: 'selo bom' }, 'promovido'), P.grande != null && el('span', { class: 'selo bom' }, 'é a fábrica daqui')];
}
export const textoFrete = P => `O Freighter não usa combustível: anda ${P.powersat ? '2 burns' : '1 burn'} por ano e depois desliza. ${P.frete.f.soFabrica ? 'Só recebe carga numa fábrica sua.' : 'Recebe carga em qualquer lugar.'}`;
export const EFEITO = {
  promover: o => 'Vira o lado roxo, mais forte, e para sempre. Uma carta roxa não pode ser vendida.', isotopo: () => 'O combustível dos GW Thrusters: só 1 tanque por operação. Não se mistura com água.', elevador: () => 'Epic Hazard: 1 dado, e só o 1 falha; ou FINAO. Cartas e tanques passam de graça entre as pontas, e a fábrica ligada vale o dobro do preço no fim.',
};
export const PARA = { gw: 'É um **motor gigante**. Nasce numa fábrica, queima só isótopo, e o afterburn soma muito thrust de uma vez.', freighter: 'É um **cargueiro** com stack próprio: anda 1 burn por ano, sem combustível, além do foguete. Traz os produtos das fábricas para LEO.' };
/** O que os números de uma face do módulo querem dizer. */
export function lado(c, l) {
  const f = c[l], x = []; if (f.carga != null) x.push(`**Limite de carga ${f.carga}.** Quanto peso ele leva, sem contar a massa dele.${f.soFabrica ? ' **Factory Loading Only:** só recebe carga numa fábrica sua.' : ''}${f.pivo ? ` Vira em até ${plural(f.pivo, 'Hohmann', 'Hohmanns')} por ano, de graça.` : ''}`);
  if (f.tri?.cor === 'iso') x.push(`**Só queima isótopo** de tipo ${c.esp}, feito nas suas fábricas de tipo ${c.esp}, 1 tanque por operação.${f.tri.mais ? ` O afterburn gasta 1 passo e soma **${f.tri.mais}** de thrust naquele movimento, e ainda dá 1 therm de frio.` : ''} Os suportes dele não mudam o thrust nem o consumo.`);
  if (l !== 'r') x.push(`**Para promover:** uma colônia sua ${cupulaTxt(c.cupula)}. A operação Promote vira a carta para o roxo.`); else if (c.tipo === 'freighter') x.push('**Frota:** com este lado em jogo, todas as suas fábricas viram Mobile Factories e podem voar como ele.'); else x.push('**Terawatt:** entra e sai dos cometas sinódicos em qualquer season.');
  return x;
}
export const resumo = f => [f.carga != null && `leva ${f.carga}${f.soFabrica ? ', só carrega em fábrica' : ''}`, f.pivo && f.carga != null && `${plural(f.pivo, 'virada grátis', 'viradas grátis')}`, f.tri?.mais && `afterburn +${f.tri.mais}`].filter(Boolean);
export const regraFrete = (P, n) => n.m?.estelar ? `${plural(num(n.net), 'burn', 'burns')} por ano${n.ab ? ', com o afterburn' : ''}, sem gastar o isótopo do cofre${n.ab ? ' além de 1' : ''}. Vira em até 3 Hohmanns por ano, de graça. Não recebe o push do Powersat (4D3d).` : `${plural(num(n.net), 'burn', 'burns')} por ano, sem combustível. Pousa e decola sozinho só em sites de tamanho ${n.ergue} ou menor; nos maiores, usa a ajuda de uma fábrica, se não houver lander burn, ou desce por um aerobrake (1B4b).`;
export const AJUDA = [
  ['Módulo 1: o Freighter', ['Um segundo veículo, com stack próprio. Anda **1 burn por ano** sem gastar combustível, e desliza o resto. Ganha 1 com Powersat, e flybys valem. Nasce numa fábrica, pela operação ET Production.', 'Com este módulo **não existe Delivery**: quem traz os produtos a LEO é ele, ou o foguete.']],
  ['Módulo 1: Mobile Factories', ['Promova o Freighter numa colônia do tipo que a carta pede, e **todas as suas fábricas podem voar**. A fábrica só existe em cima de uma Claim sua: saiu, acabou; pousou em outra Claim, recomeça. Uma com colônia não sai mais.']],
  ['Módulo 1: GW e TW Thrusters', ['Motores enormes, que só queimam **isótopo**. O tipo do isótopo é a letra da carta, e só fábricas dessa letra o fazem, 1 tanque por ano. O afterburn soma muito thrust: serve para pousar e decolar de mundos grandes.']],
  ['Módulo 1: elevadores', ['Luna, Marte, Saturno, Urano, Netuno, Pluto, Charon e Haumea têm um **Space Elevator** possível. Fábrica numa ponta, cubo seu na outra e um Epic Hazard: só o 1 falha.', 'Depois, cartas e tanques sobem e descem de graça, e as fábricas ligadas valem o dobro do preço no fim.']],
  ['Módulo 1: o que ainda falta', ['Levar uma Mobile Factory como carga dentro de outra nave ainda não dá no app; no manual, dá (1B6a).']],
];
