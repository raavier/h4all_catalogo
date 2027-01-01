// A tela inicial: continuar, começar e aprender.
/* global sair, S, imagem */
import { $, el, poe, janela, par } from './util.js';
import { RITMOS, VERSAO, NIVEIS, novaConfig as novaSD } from '../motor/diamonds.js';
import { CENARIOS, VERSAO as VERSAO_C, NIVEIS as NIVEIS_C, novaConfig as novaC } from '../motor/campanha.js';
import { CENARIOS_CORE, VERSAO_CORE, novaCore } from '../motor/core.js';
import { AJUDA as AJUDA_K } from './core.js';
import { todas, apaga } from '../partidas.js';
import { NOVIDADES } from '../novidades.js';
import { AJUDA } from './textos.js';
import { AJUDA as AJUDA_C } from './textos-campanha.js';
const FUTUROS = [['Módulos 1, 2 e 4', 'Terawatt, Colonization e Exodus, ligados em cada partida.']];
const escolha = { jogo: 'sd', cenario: 'marte', cenarioCore: 'ceo', crew: 'CQ042f', modo: 'sail', nave: 'electric', ritmo: 'livre' };
const nomeModo = c => c.modo === 'sail' ? 'Solar Sail' : { electric: 'Electric Rocket', laser: 'Laser Rocket', nuclear: 'Nuclear Rocket' }[c.nave];
const antiga = c => c.versao !== (c.jogo === 'core' ? VERSAO_CORE : c.jogo === 'rfg' ? VERSAO_C : VERSAO);
const nomeJogo = (c, D) => c.jogo === 'core' ? `Core · ${CENARIOS_CORE[c.cenario].nome}` : c.jogo === 'rfg' ? `Race for Glory · ${CENARIOS[c.cenario].nome}` : `Space Diamonds · ${nomeModo(c)}`, nomeCrew = (c, D) => D.rfg.crews.find(x => x.id === c.crew[0])[c.crew[1]].nome;
const config = () => escolha.jogo === 'core' ? novaCore({ cenario: escolha.cenarioCore, crew: [escolha.crew.slice(0, -1), escolha.crew.at(-1)] }) : escolha.jogo === 'rfg' ? novaC({ cenario: escolha.cenario, crew: [escolha.crew.slice(0, -1), escolha.crew.at(-1)] }) : novaSD(escolha.modo, { nave: escolha.modo === 'rocket' ? escolha.nave : undefined, ritmo: escolha.ritmo });
export function inicio({ D, comeca, abre }) {
  const ps = todas(), vivas = ps.filter(p => !p.fim), fins = ps.filter(p => p.fim);
  const grupo = (chave, ops) => el('div', { class: 'ops duas', role: 'group' }, ops.map(([v, t, s]) => el('button', { 'aria-pressed': String(escolha[chave] === v), 'data-op': v, onclick: () => { escolha[chave] = v; inicio({ D, comeca, abre }); } }, el('b', {}, t), el('small', {}, s))));
  const quando = t => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  poe($('#vInicio'),
    el('header', {}, el('img', { src: 'icone.svg', alt: '' }), el('div', {}, el('h1', {}, 'Foguete 4 All'), el('small', {}, 'High Frontier, para aprender jogando sozinho'))),
    vivas.length > 0 && el('section', {}, el('h2', {}, 'Continuar'), vivas.map(p => el('div', { class: 'linha' }, el('button', { class: 'cresce jogo', onclick: () => abre(p.id), disabled: antiga(p.config) }, el('h3', {}, nomeJogo(p.config)), el('small', {}, antiga(p.config) ? 'Feita numa versão antiga das regras: não abre mais.' : `${p.resumo} · ${quando(p.mexido)}`)), el('button', { class: 'x', 'aria-label': 'Apagar esta partida', onclick: () => confirma('Apagar a partida?', 'Ela some deste aparelho e não volta.', 'Apagar', () => { apaga(p.id); inicio({ D, comeca, abre }); }) }, '✕')))),
    el('section', {}, el('h2', {}, 'Nova partida'), grupo('jogo', [['sd', 'Space Diamonds', 'O jogo de entrada: andar pelo mapa, pegar fichas e voltar a LEO.'], ['rfg', 'Race for Glory', 'O passo seguinte: pesquisar, montar o foguete, prospectar e construir fábricas.'], ['core', 'Core', 'O jogo completo: suportes, eventos do Sol e um conselho que cobra resultados.']]),
      escolha.jogo === 'sd' ? [el('h3', {}, 'Nave'), grupo('modo', [['sail', 'Sail', 'Comece por aqui. Sem combustível; fraca longe do Sol.'], ['rocket', 'Foguete', 'Mais rápido e vai até Ceres, mas é preciso cuidar da água.']]),
        escolha.modo === 'rocket' && [el('h3', {}, 'Foguete'), grupo('nave', [['electric', 'Electric 3 · 1', 'Lento e econômico: 1 passo por burn.'], ['laser', 'Laser 4 · 2', 'O meio-termo: 2 passos por burn.'], ['nuclear', 'Nuclear 5 · 3', 'Forte e beberrão: 3 passos por burn.']])],
        el('h3', {}, 'Ritmo'), grupo('ritmo', Object.entries(RITMOS).map(([k, r]) => [k, r.nome, r.texto + (r.turno ? ` Volta no turno ${r.turno[escolha.modo]}.` : '')]))]
        : [el('h3', {}, 'Cenário'), escolha.jogo === 'core' ? grupo('cenarioCore', Object.entries(CENARIOS_CORE).map(([k, c]) => [k, c.nome, c.texto])) : grupo('cenario', Object.entries(CENARIOS).map(([k, c]) => [k, c.nome, c.texto])), el('h3', {}, 'Crew: quem você comanda'), el('div', { class: 'crews', role: 'group' }, D.rfg.crews.flatMap(c => ['f', 'v'].map(l => { const k = c.id + l, h = D.rfg.hab[c[l].hab]; return el('button', { 'aria-pressed': String(escolha.crew === k), 'data-op': k, onclick: () => { escolha.crew = k; inicio({ D, comeca, abre }); } }, imagem(c[l].img, 'p', { alt: '' }), el('span', {}, el('b', {}, c[l].nome), el('small', {}, `${h[0]}: ${escolha.jogo === 'core' && h[3] ? h[3] : h[1]}${h[2] === false && escolha.jogo !== 'core' ? ' Sozinho, não muda nada.' : ''}${c[l].tri ? '' : ' Esta Crew não tem motor próprio.'}`))); })))],
      el('button', { class: 'pri', id: 'comecar', onclick: () => comeca(config()) }, 'Começar')),
    el('section', {}, el('h2', {}, 'Depois deste'), el('div', { class: 'jogos' }, FUTUROS.map(([t, s]) => el('div', { class: 'jogo longe' }, el('h3', {}, t), el('small', {}, s + ' Em construção.'))))),
    fins.length > 0 && el('section', {}, el('h2', {}, 'Terminadas'), fins.slice(0, 12).map(p => el('div', { class: 'linha' }, el('button', { class: 'cresce jogo', onclick: () => abre(p.id), disabled: antiga(p.config) }, el('h3', {}, `${p.fim.total} VP · ${p.fim.nivel}`), el('small', {}, `${p.config.jogo !== undefined && p.config.jogo !== 'sd' && p.config.crew ? `${nomeJogo(p.config)}, ${nomeCrew(p.config, D)}` : `${nomeJogo(p.config)}, ${RITMOS[p.config.ritmo].nome.toLowerCase()} · ${p.fim.voltou ? `voltou no turno ${p.fim.voltou}` : 'não voltou a LEO'}`} · ${quando(p.mexido)}`))))),
    el('section', { class: 'linha' }, el('button', { onclick: () => comoSeJoga(escolha.jogo) }, 'Como se joga'), el('button', { onclick: novidades }, 'Novidades'), typeof sair === 'function' && S.login !== 'local' && el('button', { onclick: () => sair() }, 'Sair')),
    S.login !== 'local' && el('p', { class: 'peq' }, `Você entrou como ${S.login}. As partidas ficam só neste aparelho, por enquanto.`));
}
export function confirma(titulo, texto, sim, faz) { const d = janela(titulo, par(texto), el('div', { class: 'linha' }, el('button', { class: 'pri cresce', onclick: () => { d.close(); faz(); } }, sim), el('button', { class: 'cresce', onclick: () => d.close() }, 'Cancelar'))); }
const GUIA = { core: ['Core', AJUDA_K, CENARIOS_CORE, 'As do CEO Solitaire e a meta do Altruism são do manual.'], rfg: ['Race for Glory', AJUDA_C, CENARIOS, 'As de In Pursuit of Happiness são do manual. As de Race to Mars são nossas, medidas com partidas automáticas.'], sd: ['Space Diamonds', AJUDA, null, 'São nossas, medidas com partidas automáticas.'] };
export const comoSeJoga = jogo => { const [nome, ajuda, cen, nota] = GUIA[jogo] ?? GUIA.sd; return janela(`Como se joga: ${nome}`, ajuda.map(([t, l]) => [el('h3', {}, t), l.map(par)]), el('h3', {}, 'Faixas de pontos'), el('p', { class: 'peq' }, nota), Object.entries(cen ? NIVEIS_C : NIVEIS).filter(([m]) => !cen || cen[m]).map(([m, l]) => el('p', {}, el('b', {}, `${cen ? cen[m].nome : m === 'sail' ? 'Sail' : 'Foguete'}: `), l.map(([n, t]) => `${n}+ ${t}`).join(' · ')))); };
export const novidades = () => janela('Novidades', NOVIDADES.map(n => [el('h3', {}, `Versão ${n.v} · ${n.data.split('-').reverse().join('/')}`), ['novo', 'melhor', 'corrigido'].filter(k => n[k]).map(k => [el('b', {}, { novo: 'Novo', melhor: 'Melhorou', corrigido: 'Corrigido' }[k]), el('ul', {}, n[k].map(x => el('li', {}, x)))])]));
