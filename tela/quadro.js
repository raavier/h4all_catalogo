// O que as telas dos jogos têm em comum: o mapa, o aviso, o menu, o diário e quem está na tela agora.
/* global urlImagem */
import { $, el, poe, par, rico, janela } from './util.js';
import { MapaTela, corCusto } from './mapa.js';
import { novidades, guardada } from './inicio.js';
import { envia } from '../partidas.js';
import { pulaViagem } from './viagem.js';
import { montaBusca, trocaJogo, tocaMapa, fechaBusca } from './busca.js';

/** D: os dados; mapa: o canvas; tela: o jogo aberto, com { P, toque, paira, perto, pinta, busca }; inicio: volta à tela inicial; id: o da partida aberta. */
export const Q = { D: null, mapa: null, tela: null, inicio: null, id: null, verAlcance: true };
export function mostra(qual) { pulaViagem(); for (const id of ['carga', 'vInicio', 'vJogo']) $('#' + id).hidden = id !== qual; if (qual !== 'vJogo') { $('#flutua').hidden = true; Q.tela = null; } }
export function abreMapa(tela) {
  Q.tela = tela; mostra('vJogo'); aviso(null);
  if (!Q.mapa) { Q.mapa = new MapaTela($('#mapa'), tela.P.M, Q.D.mapa.img, urlImagem, { toque: n => { if (Q.tela) tocaMapa(n); }, paira: (n, e) => Q.tela?.paira(n, e) }); globalThis.__jogo = { get P() { return Q.tela?.P; }, mapa: Q.mapa, toque: n => tocaMapa(n) }; } else Q.mapa.mede();
  trocaJogo();
  return Q.mapa;
}
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const conta = (n, um, v) => `${n} ${n === 1 ? um : v}`;
export const chega = t => t <= 1 ? 'dá para chegar neste turno' : t === 2 ? 'chega no próximo turno' : `chega em ${t} turnos, contando este`;
/** A legenda dos anéis. Tocar nela explica as cores, que são do app, e os ícones, que são do tabuleiro. */
export function legenda(liga, cinto) {
  const l = $('#legenda'); l.hidden = !liga; if (!liga) return; const anel = i => { const b = el('i'); b.style.borderColor = corCusto(i); return b; };
  poe(l, el('button', { id: 'verLegenda', 'aria-label': 'Anéis: quantos burns da nave se gasta para chegar. Toque para ver a explicação', onclick: () => explicaLegenda(anel, cinto) }, ['0', '1', '2', '3+'].map((t, i) => el('span', {}, anel(i), t)), el('span', {}, 'burns da nave'), el('span', {}, el('i', { class: 't' }), 'perigo'), el('b', {}, '?')));
}
const explicaLegenda = (anel, cinto) => janela('As cores e os ícones do mapa', el('h3', {}, 'Do app: os anéis coloridos'), par('Os anéis **não estão no tabuleiro**. Eles dizem quantos **burns da nave** você gasta para chegar ali agora, pelo caminho mais barato. Os bônus de flyby ficam de fora: o que eles pagam não conta.'), el('ul', { class: 'cores' }, ['verde: nenhum', 'azul: 1', 'roxo: 2', 'vermelho: 3 ou mais'].map((t, i) => el('li', {}, anel(i), t)), el('li', {}, el('i', { class: 't' }), 'tracejado: há perigo no caminho')), par('O botão ⌖ esconde e mostra os anéis. Com um lugar escolhido, as etiquetas **−1**, **−2 virada** e **+2** mostram onde a rota gasta e onde ganha.'),
  el('h3', {}, 'Do tabuleiro: o que custa burn'), par('**Bolinha rosa**: entrar custa 1 burn.'), par('**Esquina sem ícone** (Hohmann): passar reto é de graça; **virar custa 2 burns**, mesmo sem bolinha rosa. Virar é sair por uma linha que não é a continuação daquela por onde você entrou. A cor da linha não importa.'), par('**Ícone redondo** (Lagrange): entrar e virar são de graça.'), par('**Planeta com número** (flyby): entrar dá bonus burns, que valem só naquele movimento.'), par('Quem começa a andar parado numa esquina sai para qualquer lado sem pagar a virada.'), par(cinto));
/** O botão que anda o trecho deste turno de um plano mais longo: diz até onde a nave vai agora e quanto falta. */
export const botaoPlano = (P, passos, turnos, destino, [um, varios], faz) => el('button', { class: 'pri cresce', id: 'plano', onclick: faz }, el('span', {}, `Ir até ${P.nome(passos.at(-1).no)}`), turnos > 1 && el('small', {}, `1º de ${turnos} ${varios} até ${P.nome(destino)}`));
/** No cartão de um lugar: tocar não move nada. */
export const soMostra = nave => el('p', { class: 'somostra' }, rico(`Tocar no mapa só mostra o plano. ${nave} só anda com o botão rosa **Ir**, embaixo.`));
export const dado = n => el('span', { class: 'dado', role: 'img', 'aria-label': `dado ${n}` }, '⚀⚁⚂⚃⚄⚅'[n - 1] + ' ');
const FORTES = ['dano', 'cumpriu', 'ficha', 'podevoltar', 'rival', 'gloria', 'disco'];
export function aviso(l) { const a = $('#aviso'); l = l?.filter(x => x.k !== 'turno' || l.length === 1); a.hidden = !l?.length; if (l?.length) { poe(a, l.slice(-8).map(x => el('p', { class: FORTES.includes(x.k) ? 'forte' : '' }, x.dado ? dado(x.dado) : '', rico(x.t))), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: () => { a.hidden = true; } }, '✕')); a.scrollTop = a.scrollHeight; } }
export function pil(k, valor, nome, abre, classe = '') { return el('button', { class: 'pil ' + classe, 'data-pil': k, onclick: abre }, el('span', { class: 'num' }, valor), el('small', {}, nome)); }
export const diario = P => janela('Diário da partida', el('div', { class: 'diario' }, [...P.log].map(l => l.k === 'turno' ? el('p', { class: 'turno' }, l.t) : el('p', {}, l.t))));
export function menu(P, ajuda) { const d = janela('Menu', el('div', { class: 'ops' }, el('button', { onclick: () => { d.close(); Q.inicio(); } }, el('b', {}, 'Tela inicial: suas outras partidas'), el('small', {}, 'As partidas abertas ficam lá, em “Continuar”. Esta fica guardada no ponto em que está.'), el('small', { id: 'guardadaMenu' }, guardada())), el('button', { id: 'copiaId', onclick: e => copiaEndereco(e.currentTarget) }, el('b', {}, 'ID desta partida: ', el('span', { class: 'id' }, Q.id)), el('small', {}, 'Toque para copiar o endereço. Com ele, quem ajuda você lê tudo o que aconteceu e como ela está agora.')), el('button', { onclick: ajuda }, 'Como se joga'), el('button', { onclick: () => diario(P) }, 'Diário da partida'), el('button', { onclick: novidades }, 'Novidades'), el('button', { onclick: () => relato(P) }, el('b', {}, 'Copiar a partida para relatar um problema'), el('small', {}, 'Copia um texto com a partida até aqui, para colar numa mensagem')))); }
/** O endereço de uma partida: abre direto nela, e traz o ID. */
export const endereco = id => `${location.origin}${location.pathname}#p/${id}`;
async function copiaEndereco(b) { envia(); const t = endereco(Q.id); try { await navigator.clipboard.writeText(t); poe(b, el('b', {}, 'Endereço copiado'), el('small', {}, t)); } catch { janela('Copie este endereço', el('textarea', { rows: 3, readonly: true }, t)); } }
async function relato(P) { const t = JSON.stringify({ config: P.config, respostas: P.respostas, pedido: P.pedido?.texto, log: P.log.slice(-12).map(l => l.t), versao: $('#versao')?.textContent }); try { await navigator.clipboard.writeText(t); janela('Copiado', par('Cole numa mensagem e diga o que aconteceu e o que você esperava.')); } catch { janela('Copie este texto', el('textarea', { rows: 8, readonly: true }, t)); } }
/** Enquadra só se algum destes espaços estiver fora da tela. */
export function garante(nos, b = 10) { const m = Q.mapa; if (nos.some(n => { const [x, y] = m.tela(m.pos[n]); return x < b || y < b || x > m.l - b || y > m.a - b; })) m.enquadra(nos); }
/** O balão do mouse. */
export function balao(e, ...f) { const b = $('#flutua'); if (!f.length) { b.hidden = true; return; } poe(b, f); b.hidden = false; const r = b.getBoundingClientRect(); b.style.left = Math.min(innerWidth - r.width - 8, e.clientX + 16) + 'px'; b.style.top = (e.clientY + r.height + 24 > innerHeight ? e.clientY - r.height - 14 : e.clientY + 18) + 'px'; }
export function camera() {
  montaBusca();
  $('#cam').onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c, m = Q.mapa; if (c === 'mais') m.zoom(1.6); if (c === 'menos') m.zoom(1 / 1.6); if (c === 'nave') m.enquadra(Q.tela.perto()); if (c === 'tudo') m.voa({ x: Q.D.mapa.img.w / 2, y: Q.D.mapa.img.h / 2, s: m.minimo }); if (c === 'alcance') { Q.verAlcance = !Q.verAlcance; e.target.closest('button').setAttribute('aria-pressed', Q.verAlcance); Q.tela.pinta(); } };
  $('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && Q.tela && !$('#dlg').open && !fechaBusca()) tocaMapa(null); });
}
