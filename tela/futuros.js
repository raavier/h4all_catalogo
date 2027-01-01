// O que os Futures têm na tela: a lista do que falta para cada um, as estrelas, os lugares que servem e a última reunião.
import { el, par, janela } from './util.js';
import * as X from './exodo.js';
import { plural } from '../motor/voo.js';
import { serveF, temLugar, NO_LAB, minuscula } from '../motor/futuros.js';

export const tem = P => !!P.config.futuros;
const vale = t => t.vp ? `${t.vp} VP` : t.fim;
const lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? '';
/** As condições, uma por linha, com ✓ no que já está cumprido. */
const condicoes = q => el('ul', { class: 'checa' }, q.map(x => el('li', { class: x.ok ? 'certa' : '' }, el('span', { 'aria-label': x.ok ? 'cumprido' : 'falta' }, x.ok ? '✓' : '○'), el('span', {}, x.t, x.agora && el('small', {}, ` — ${x.agora}`)))));
/** Os lugares do mapa que servem, para quem quer planejar a viagem. */
function lugares(P, f, vai) {
  const l = P.M.nos.filter(n => serveF(P, f, n.id)); if (!temLugar(f)) return null; if (l.length > 14) return el('p', { class: 'peq' }, `${NO_LAB.includes(f) ? 'Dirtsides que servem' : 'Lugares que servem'}: ${l.length} no mapa. Toque num site: ele diz se serve.`);
  return el('p', { class: 'peq' }, `${NO_LAB.includes(f) ? 'Dirtsides que servem: ' : 'Lugares que servem: '}`, l.flatMap((n, i) => [i ? ', ' : '', el('button', { class: 'link', onclick: () => { document.querySelector('#dlg').close(); vai(n.id); } }, P.nome(n.id))]), '.');
}
/** O Future no lado roxo de uma carta: o que pede, o que dá e como está. */
export function naCarta(P, c, vai) {
  const f = c.r?.futuro; if (!f) return null; const t = P.textoF?.(f) ?? P.dados.futuros[f]; if (!tem(P)) return el('section', { class: 'futuro' }, el('h3', {}, `Future: ${t.nome}`), par('Os Futures são um modo à parte: ligue-os na tela inicial, com os Módulos 1 e 2. Nesta partida, o texto em azul da carta não conta.'));
  if (t.fora) return el('section', { class: 'futuro' }, el('h3', {}, `Future: ${t.nome}`), par(t.efeito)); const ok = P.feito_(f);
  return el('section', { class: 'futuro' }, el('h3', {}, `Future: ${t.nome}, ${vale(t)}`), ok ? par('**Cumprido.** Cada Future só acontece uma vez por partida.') : [par('Com tudo isto ao mesmo tempo, tentar é uma operação: 1 dado, e só o 1 falha; ou FINAO.'), condicoes(P.pedidos(c.id)), lugares(P, f, vai)], par(`**O que muda depois:** ${t.efeito} (${t.regra})`), t.fim && t.vp && par(t.fim));
}
/** A caixa da aba O ano. */
export function quadro(P, abre) {
  if (!tem(P)) return null; const l = P.meusFuturos().filter(x => !P.textoF(x.f).fora && !x.feito).sort((a, b) => a.faltam - b.faltam), e = P.estrelas;
  return el('section', { id: 'futuros' }, el('h3', {}, `Futures: ${plural(e.length, 'estrela', 'estrelas')}`), e.length > 0 && par(`Cumpridos: ${e.map(x => `**${P.textoF(x.f).nome}** (${P.valeF(x.f, x.id)} VP)`).join(', ')}.`), !e.length && P.cen.ceo && !P.completo && par('Na última reunião, no ano 84, o conselho cobra **um Future cumprido** em vez de VP. Comece a preparar o seu cedo.'),
    l.slice(0, 4).map(x => { const t = P.textoF(x.f), q = x.pede.find(y => !y.ok); return el('button', { class: 'op', 'data-futuro': x.f, onclick: () => abre(x.id) }, el('b', {}, `${t.nome}: ${x.pede.length - x.faltam} de ${x.pede.length}`), el('small', {}, `${P.carta.get(x.id).r.nome}. ${q ? `Falta: ${minuscula(q.t)}.` : 'Está pronto: é uma operação.'}`)); }),
    l.length === 0 && el('p', { class: 'peq' }, 'Os Futures estão no lado roxo dos GW Thrusters, dos Freighters e dos Colonists. Você ainda não tem nenhuma dessas cartas.'), el('button', { class: 'link', id: 'todosFuturos', onclick: () => todos(P, abre) }, 'Ver todos os Futures'));
}
/** Todos os Futures do jogo, com a carta de cada um. */
export function todos(P, abre) {
  const meus = new Map(P.meusFuturos().map(x => [x.id, x])), por = ['gw', 'freighter', 'colonist'].map(t => [t, [...P.carta.values()].filter(c => c.tipo === t && c.r?.futuro)]);
  return janela('Todos os Futures', par('São feitos únicos, um por carta roxa. Para tentar, a carta precisa estar **promovida e funcionando**, com um **Human** no mesmo lugar. Cada um só se cumpre uma vez.'), por.map(([t, l]) => [el('h3', {}, { gw: 'TW Thrusters', freighter: 'Freighters promovidos', colonist: 'Colonists promovidos' }[t]), l.filter(c => !P.textoF(c.r.futuro).fora).map(c => { const f = P.textoF(c.r.futuro), m = meus.get(c.id); return el('button', { class: 'op', onclick: () => abre(c.id) }, el('b', {}, `${m ? P.feito_(c.r.futuro) ? '★ ' : '● ' : ''}${f.nome}: ${vale(f)}`), el('small', {}, `${c.r.nome}. Pede: ${f.req.map(minuscula).join('; ')}.`)); })]), el('p', { class: 'peq' }, '★ cumprido · ● você tem a carta'));
}
/** O que dizer de um lugar do mapa: a que Futures seus ele serve. */
export function oLugar(P, no) {
  if (!tem(P)) return null; const l = P.meusFuturos().filter(x => !x.feito && !P.textoF(x.f).fora && serveF(P, x.f, no)); if (!l.length) return null;
  return el('section', { id: 'futuroAqui' }, el('h3', {}, 'Futures'), l.map(x => par(`Serve ao Future **${P.textoF(x.f).nome}**, de ${P.carta.get(x.id).r.nome}${NO_LAB.includes(x.f) ? ': uma fábrica aqui pode ser o Dirtside que ele pede, com a Bernal ancorada no espaço ao lado.' : '.'}`)));
}
export const EFEITO = { futuro: o => 'Epic Hazard: 1 dado, e só o 1 falha; ou FINAO. Se falhar, perde-se o Human que tentou, e a carta fica.', inspirar: () => 'Troca as cartas de cima dos baralhos antes de você pesquisar.' };
export const PERGUNTA = { quem: 'Só quem tenta corre o risco. Com o FINAO, ninguém corre.' };
/** O texto da reunião que cobra um Future. */
export const ultima = P => P.completo ? X.ultima(P) : P.estrelas.length ? `A última reunião, no fim do ano **${P.reuniao.ano}**, cobra um Future cumprido, e você já tem: **${lista(P.estrelas.map(e => P.textoF(e.f).nome))}**. Está a salvo. Agora o que conta são os VP.` : `A última reunião, no fim do ano **${P.reuniao.ano}**, não cobra VP: cobra **um Future cumprido**. Você ainda não tem nenhum.`;
export const AJUDA = [
  ['Futures: o que são', ['Feitos enormes, que dão uma **estrela** e mudam o jogo. Cada um está no lado roxo de um GW Thruster, Freighter ou Colonist. Por isso pedem os **Módulos 1 e 2** juntos, e **84 anos** em vez de 48.']],
  ['Futures: como cumprir', ['Primeiro promova a carta. Depois leve-a ao lugar que ela pede, com um **Human** junto: Crew, Colonist, uma colônia ou uma Bernal ancorada. Aí tentar é uma operação: 1 dado, e só o 1 falha; ou FINAO.', 'Se falhar, perde-se o Human que tentou. A carta do Future fica, e dá para tentar de novo.', 'A tela mostra, para cada carta sua, o que já está certo e o que falta. **O que faço agora?** manda tentar quando tudo está pronto, mas a viagem até lá quem planeja é você.']],
  ['Futures: os pontos', ['A maioria das estrelas vale para sempre, mesmo que a carta se perca. As que dizem **no fim** só valem se tudo ainda estiver no lugar no último ano.']],
  ['Futures: o conselho da empresa', ['São 7 reuniões. Da segunda à sexta, ele cobra **8, 18, 30, 44 e 60 VP**. Na sétima, cobra **um Future cumprido**. Depois contam os pontos: 78 já é Good.']],
  ['Futures: o que adaptamos', ['O manual pede também o Módulo 0, de política, mas o CEO Solitaire aceita só o 1 e o 2. O Supreme Cult e outros 15 dependem do Módulo 4: só aparecem com os três módulos ligados. A guerra de independência não muda nada para quem joga sozinho.']],
];
