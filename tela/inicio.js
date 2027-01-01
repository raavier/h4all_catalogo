// A tela inicial: continuar, começar e aprender.
/* global sair, S */
import { $, el, poe, janela, par } from './util.js';
import { RITMOS, VERSAO, NIVEIS } from '../motor/diamonds.js';
import { todas, apaga } from '../partidas.js';
import { NOVIDADES } from '../novidades.js';
import { AJUDA } from './textos.js';
const FUTUROS = [['Race for Glory', 'A corrida espacial, com as primeiras cartas.'], ['Core · CEO Solitaire', 'O jogo completo, sozinho contra o conselho.'], ['Módulos 1, 2 e 4', 'Terawatt, Colonization e Exodus, ligados em cada partida.']];
const escolha = { modo: 'sail', nave: 'electric', ritmo: 'livre' };
const nomeModo = c => c.modo === 'sail' ? 'Solar Sail' : { electric: 'Electric Rocket', laser: 'Laser Rocket', nuclear: 'Nuclear Rocket' }[c.nave];
export function inicio({ comeca, abre }) {
  const ps = todas(), vivas = ps.filter(p => !p.fim), fins = ps.filter(p => p.fim);
  const grupo = (chave, ops) => el('div', { class: 'ops duas', role: 'group' }, ops.map(([v, t, s]) => el('button', { 'aria-pressed': String(escolha[chave] === v), 'data-op': v, onclick: () => { escolha[chave] = v; inicio({ comeca, abre }); } }, el('b', {}, t), el('small', {}, s))));
  const quando = t => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  poe($('#vInicio'),
    el('header', {}, el('img', { src: 'icone.svg', alt: '' }), el('div', {}, el('h1', {}, 'Foguete 4 All'), el('small', {}, 'High Frontier, para aprender jogando sozinho'))),
    vivas.length > 0 && el('section', {}, el('h2', {}, 'Continuar'), vivas.map(p => el('div', { class: 'linha' }, el('button', { class: 'cresce jogo', onclick: () => abre(p.id), disabled: p.config.versao !== VERSAO }, el('h3', {}, `Space Diamonds · ${nomeModo(p.config)}`), el('small', {}, p.config.versao !== VERSAO ? 'Feita numa versão antiga das regras: não abre mais.' : `${p.resumo} · ${quando(p.mexido)}`)), el('button', { class: 'x', 'aria-label': 'Apagar esta partida', onclick: () => confirma('Apagar a partida?', 'Ela some deste aparelho e não volta.', 'Apagar', () => { apaga(p.id); inicio({ comeca, abre }); }) }, '✕')))),
    el('section', {}, el('h2', {}, 'Nova partida: Space Diamonds'), el('p', { class: 'peq' }, 'O jogo de entrada: aprenda a andar pelo mapa, pegue fichas e volte a LEO.'),
      el('h3', {}, 'Nave'), grupo('modo', [['sail', 'Sail', 'Comece por aqui. Sem combustível; fraca longe do Sol.'], ['rocket', 'Foguete', 'Mais rápido e vai até Ceres, mas é preciso cuidar da água.']]),
      escolha.modo === 'rocket' && [el('h3', {}, 'Foguete'), grupo('nave', [['electric', 'Electric 3 · 1', 'Lento e econômico: 1 passo por burn.'], ['laser', 'Laser 4 · 2', 'O meio-termo: 2 passos por burn.'], ['nuclear', 'Nuclear 5 · 3', 'Forte e beberrão: 3 passos por burn.']])],
      el('h3', {}, 'Ritmo'), grupo('ritmo', Object.entries(RITMOS).map(([k, r]) => [k, r.nome, r.texto + (r.turno ? ` Volta no turno ${r.turno[escolha.modo]}.` : '')])),
      el('button', { class: 'pri', id: 'comecar', onclick: () => comeca({ ...escolha }) }, 'Começar')),
    el('section', {}, el('h2', {}, 'Depois deste'), el('div', { class: 'jogos' }, FUTUROS.map(([t, s]) => el('div', { class: 'jogo longe' }, el('h3', {}, t), el('small', {}, s + ' Em construção.'))))),
    fins.length > 0 && el('section', {}, el('h2', {}, 'Terminadas'), fins.slice(0, 12).map(p => el('div', { class: 'linha' }, el('button', { class: 'cresce jogo', onclick: () => abre(p.id), disabled: p.config.versao !== VERSAO }, el('h3', {}, `${p.fim.total} VP · ${p.fim.nivel}`), el('small', {}, `${nomeModo(p.config)}, ${RITMOS[p.config.ritmo].nome.toLowerCase()} · ${p.fim.voltou ? `voltou no turno ${p.fim.voltou}` : 'não voltou a LEO'} · ${quando(p.mexido)}`))))),
    el('section', { class: 'linha' }, el('button', { onclick: comoSeJoga }, 'Como se joga'), el('button', { onclick: novidades }, 'Novidades'), typeof sair === 'function' && S.login !== 'local' && el('button', { onclick: () => sair() }, 'Sair')),
    S.login !== 'local' && el('p', { class: 'peq' }, `Você entrou como ${S.login}. As partidas ficam só neste aparelho, por enquanto.`));
}
export function confirma(titulo, texto, sim, faz) { const d = janela(titulo, par(texto), el('div', { class: 'linha' }, el('button', { class: 'pri cresce', onclick: () => { d.close(); faz(); } }, sim), el('button', { class: 'cresce', onclick: () => d.close() }, 'Cancelar'))); }
export const comoSeJoga = () => janela('Como se joga', AJUDA.map(([t, l]) => [el('h3', {}, t), l.map(par)]), el('h3', {}, 'Faixas de pontos'), el('p', { class: 'peq' }, 'São nossas, medidas com partidas automáticas.'), Object.entries(NIVEIS).map(([m, l]) => el('p', {}, el('b', {}, m === 'sail' ? 'Sail: ' : 'Foguete: '), l.map(([n, t]) => `${n}+ ${t}`).join(' · '))));
export const novidades = () => janela('Novidades', NOVIDADES.map(n => [el('h3', {}, `Versão ${n.v} · ${n.data.split('-').reverse().join('/')}`), ['novo', 'melhor', 'corrigido'].filter(k => n[k]).map(k => [el('b', {}, { novo: 'Novo', melhor: 'Melhorou', corrigido: 'Corrigido' }[k]), el('ul', {}, n[k].map(x => el('li', {}, x)))])]));
