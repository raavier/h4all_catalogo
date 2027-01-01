// Procurar no mapa: a lupa, a busca pelo nome e os filtros que destacam lugares. Só tela: nada daqui entra na partida.
// Cada jogo diz o que sabe em `tela.busca()`: a água, o alcance, os filtros só dele e como abrir o cartão de um lugar.
import { $, el, poe, rico, par } from './util.js';
import { Q } from './quadro.js';
import { ZONAS } from '../motor/mapa.js';
import { pulaViagem } from './viagem.js';

const LETRAS = ['C', 'M', 'S', 'D', 'V', 'H'], MUITOS = 30;
let aberta = false, texto = '', ligados = new Set(), foco = null, tudo = false, mais = false, dona = null, achados = [], grupos = [], I = null;

// ---------- pelo nome ----------
const limpa = s => s.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** O mapa escreve em inglês; quem procura pode escrever em português. */
const OUTROS = { mars: 'marte', luna: 'lua', earth: 'terra', mercury: 'mercurio', saturn: 'saturno', uranus: 'urano', neptune: 'netuno', pluto: 'plutao', comet: 'cometa', icarus: 'icaro', eureka: 'eureca', leo: 'terra' };
const indices = new WeakMap();
function indice(M) { if (!indices.has(M)) indices.set(M, M.nos.filter(n => n.site || n.nome).map(n => { const nome = limpa(M.nome(n.id)); return { no: n.id, nome, tudo: ` ${nome} ${nome.split(' ').map(p => OUTROS[p]).filter(Boolean).join(' ')}`, site: !!n.site }; })); return indices.get(M); }
/** Os lugares com nome que combinam com o que foi escrito: primeiro os que começam assim, e os sites antes dos outros. */
export function procura(M, t) {
  const ps = limpa(t).split(' ').filter(Boolean); if (!ps.length) return []; const q = ps.join(' '), nota = x => (x.nome.startsWith(q) ? 0 : x.tudo.includes(' ' + q) ? 1 : 2) * 2 + !x.site;
  return indice(M).filter(x => ps.every(p => x.tudo.includes(p))).sort((a, b) => nota(a) - nota(b) || a.nome.localeCompare(b.nome)).map(x => x.no);
}

// ---------- filtros ----------
/** Os filtros deste jogo, em grupos. Dentro de um grupo `ou`, basta um; entre grupos, e nos outros, tem de valer tudo. */
export function montaGrupos(M, I) {
  const site = no => M.nos[no].site, zonas = [...new Set(M.nos.filter(n => n.site).map(n => n.z))].sort((a, b) => a - b), q = I.ano ? 'ano' : 'turno';
  return [
    { t: 'Letra do site', ou: true, ops: LETRAS.map(l => ({ k: 'letra' + l, t: l, curto: `letra ${l}`, f: no => site(no)?.tipo === l })) },
    { t: 'Só lugares que', ops: [...(I.tem ?? []), { k: 'agua', t: 'têm água', curto: 'com água', f: no => I.agua(no) > 0 }, { k: 'chega', t: `dá para chegar neste ${q}`, curto: `chega neste ${q}`, motivo: I.semMover, f: no => !!I.A?.has(no) },
      { k: 'seguro', t: 'têm caminho sem perigo', curto: 'sem perigo', motivo: I.semRota, f: (no, on) => on('chega') ? !!I.A?.get(no)?.some(r => !r.perigos) : I.seguro(no) }] },
    ...(I.missao?.length ? [{ t: I.missao.length > 1 ? 'Servem para a missão' : 'Servem para a minha missão', ou: true, ops: I.missao }] : []),
    { t: 'Zona', ou: true, mais: true, ops: zonas.map(z => ({ k: 'zona' + z, t: ZONAS[z], curto: `zona ${ZONAS[z]}`, f: no => M.nos[no].z === z })) },
    ...(I.tracos?.length ? [{ t: 'Características', mais: true, ops: I.tracos }] : []),
  ];
}
/** Os lugares que passam por todos os filtros ligados. Um filtro parado, com motivo, não conta. */
export function filtra(M, grupos, tem) {
  const vale = o => tem(o.k) && !o.motivo, usados = grupos.map(g => ({ ou: g.ou, ops: g.ops.filter(vale) })).filter(g => g.ops.length); if (!usados.length) return null;
  const on = k => usados.some(g => g.ops.some(o => o.k === k)), fora = usados.some(g => g.ops.some(o => o.fora)); // só a missão procura fora dos sites
  return M.nos.filter(n => (n.site || fora) && usados.every(g => g.ou ? g.ops.some(o => o.f(n.id, on)) : g.ops.every(o => o.f(n.id, on)))).map(n => n.id);
}
const todos = () => grupos.flatMap(g => g.ops), ativos = () => todos().filter(o => ligados.has(o.k) && !o.motivo);
const lugares = n => `${n} ${n === 1 ? 'lugar' : 'lugares'}`;

// ---------- na tela ----------
const svg = (t, p, ...f) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in p) e.setAttribute(k, p[k]); e.append(...f); return e; };
const lupa = () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, fill: 'none', stroke: 'currentColor', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'aria-hidden': 'true' }, svg('circle', { cx: 10, cy: 10, r: 6.5 }), svg('path', { d: 'M15 15l6 6' }));
export function montaBusca() {
  $('#cam').prepend(el('button', { id: 'lupa', 'aria-label': 'Procurar no mapa', title: 'Procurar um lugar pelo nome ou por filtros', 'aria-expanded': 'false', onclick: () => aberta ? fechaBusca() : abre() }, lupa()));
  $('#mapaBox').append(el('div', { id: 'busca', hidden: true }, el('div', { class: 'linha' }, el('input', { id: 'nomeLugar', type: 'search', placeholder: 'Nome do lugar', 'aria-label': 'Nome do lugar', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search',
    oninput: e => { texto = e.target.value; pintaNomes(); }, onkeydown: e => { if (e.key === 'Enter') { const l = procura(Q.tela.P.M, texto); if (l.length) vai(l[0]); } if (e.key === 'Escape') { e.stopPropagation(); fechaBusca(); } } }), el('button', { class: 'x', 'aria-label': 'Fechar a busca', onclick: fechaBusca }, '✕')), el('div', { id: 'nomes' })), el('div', { id: 'filtroLigado', hidden: true }));
  $('#acoes').before(el('div', { id: 'filtros', hidden: true })); $('#acoes').addEventListener('click', fechaBusca, true);
}
function abre() { pulaViagem(); aberta = true; $('#aviso').hidden = true; refaz(); mostra(); if (matchMedia('(hover:hover)').matches) $('#nomeLugar').focus(); }
export function fechaBusca() { if (!aberta) return false; aberta = false; texto = ''; mostra(); return true; }
function mostra() { $('#busca').hidden = $('#filtros').hidden = !aberta; $('#painel').classList.toggle('buscando', aberta); $('#lupa').setAttribute('aria-expanded', aberta); $('#nomeLugar').value = texto; if (aberta) { pintaNomes(); $('#filtros').scrollTop = 0; } pintaFiltros(); }
/** Um lugar na lista: a letra, onde fica e em quanto tempo se chega. */
function linha(no) {
  const M = Q.tela.P.M, s = M.nos[no].site, r = I.rota(no), u = I.ano ? ['ano', 'anos'] : ['turno', 'turnos'];
  return el('button', { class: 'op', 'data-achou': no, onclick: () => vai(no) }, el('b', {}, M.nome(no)), el('small', {}, [s ? `letra ${s.tipo}` : M.tipo(no), M.onde(no), s && (I.agua(no) ? `${I.agua(no)} ${I.agua(no) === 1 ? 'gota' : 'gotas'}` : 'sem água'), I.extra?.(no), no === I.de ? 'a nave está aqui' : r ? r.turnos <= 1 ? `chega neste ${u[0]}` : `chega em ${r.turnos} ${u[1]}` : null].filter(Boolean).join(' · ')));
}
function pintaNomes() {
  const l = aberta && texto.trim() ? procura(Q.tela.P.M, texto) : null;
  poe($('#nomes'), l && (l.length ? l.slice(0, MUITOS).map(linha) : par(`Nenhum lugar tem “${texto.trim()}” no nome. Confira a grafia: o mapa usa os nomes em inglês.`)), l?.length > MUITOS && el('p', { class: 'peq' }, `E mais ${l.length - MUITOS}. Escreva mais letras.`)); $('#nomes').hidden = !l; $('#nomes').scrollTop = 0;
}
/** Escolher um resultado: enquadra o lugar e a nave, destaca e abre o cartão, como um toque no mapa. */
function vai(no) { const t = Q.tela; fechaBusca(); foco = no; const abriu = t.busca().mostra(no); enquadra([no]); realca(); if (!abriu) $('#corpo').scrollTop = 0; }
const limpaFiltros = () => { ligados = new Set(); refaz(); pintaFiltros(); };
/** Põe estes lugares e a nave na parte do mapa que nenhum botão cobre. */
const enquadra = nos => Q.mapa.enquadra([...nos, Q.tela.P.no], { margem: [aberta ? 76 : 24, $('#cam').offsetWidth + 24, aberta || $('#filtroLigado').hidden ? 44 : 94, 24] });
/** Ao ligar um filtro, mostra os mais próximos se nenhum estiver à vista. */
function troca(k) { ligados.has(k) ? ligados.delete(k) : ligados.add(k); tudo = false; foco = null; refaz(); pintaFiltros(); mostraPerto(); }
function mostraPerto() { const m = Q.mapa; if (achados?.length && !achados.some(n => { const [x, y] = m.tela(m.pos[n]); return x > 20 && y > 70 && x < m.l - 70 && y < m.a - 40; })) enquadra(achados.slice(0, 6)); }
function refaz() { I = Q.tela.busca(); grupos = montaGrupos(Q.tela.P.M, I); const l = filtra(Q.tela.P.M, grupos, k => ligados.has(k)); const t = new Map(l?.map(no => [no, no === I.de ? 0 : I.rota(no)?.turnos ?? 99])); achados = l && l.sort((a, b) => t.get(a) - t.get(b) || Q.tela.P.M.nome(a).localeCompare(Q.tela.P.M.nome(b))); realca(); }
function realca() { Q.mapa.realce = { nos: achados && new Set(achados), foco }; Q.mapa.pede(); }
function pintaFiltros() {
  const at = ativos(), c = $('#filtroLigado'); c.hidden = aberta || !at.length;
  if (!c.hidden) poe(c, el('button', { class: 'cresce', id: 'verFiltro', 'aria-label': `Filtro ligado: ${lugares(achados.length)}. Ver a lista`, onclick: abre }, el('b', {}, lugares(achados.length)), ` · ${at.map(o => o.curto ?? o.t).join(', ')}`), el('button', { class: 'x', id: 'tiraFiltro', 'aria-label': 'Limpar os filtros', title: 'Limpar os filtros', onclick: limpaFiltros }, '✕'));
  if (!aberta) return; const f = $('#filtros'), alto = f.scrollTop, foi = document.activeElement?.dataset?.f;
  const chip = o => el('button', { class: 'chip', 'data-f': o.k, 'aria-pressed': String(ligados.has(o.k) && !o.motivo), disabled: !!o.motivo, title: o.motivo, onclick: () => troca(o.k) }, o.t);
  const grupo = g => { const notas = g.ops.filter(o => o.motivo || (o.nota && ligados.has(o.k))); return el('section', {}, el('h3', {}, g.t), el('div', { class: 'chips', role: 'group', 'aria-label': g.t }, g.ops.map(chip)), notas.map(o => el('p', { class: 'peq' }, rico(o.motivo ? `**${o.t}** não dá agora: ${o.motivo}` : o.nota)))); };
  const extras = grupos.filter(g => g.mais), usaMais = mais || extras.some(g => g.ops.some(o => ligados.has(o.k)));
  poe(f, el('div', { class: 'conta', role: 'status' }, el('b', { class: 'cresce' }, !at.length ? 'Destacar lugares no mapa' : achados.length ? `${lugares(achados.length)} no mapa` : 'Nenhum lugar tem tudo isso'), at.length > 0 && el('button', { id: 'limpaFiltros', onclick: limpaFiltros }, 'Limpar filtros')),
    !at.length && el('p', { class: 'peq' }, 'Ligue um ou mais filtros: o mapa escurece e só o que combina fica aceso. Para ir a um lugar pelo nome, escreva no campo em cima do mapa.'), grupos.filter(g => !g.mais).map(grupo),
    el('details', { open: usaMais, ontoggle: e => { mais = e.target.open; } }, el('summary', {}, `Mais filtros: ${extras.map(g => g.t.toLowerCase()).join(' e ')}`), extras.map(grupo)),
    at.length > 0 && achados.length > 0 && el('section', { id: 'achados' }, el('h3', {}, 'Os lugares, do mais perto ao mais longe'), achados.slice(0, tudo ? undefined : MUITOS).map(linha), !tudo && achados.length > MUITOS && el('button', { class: 'op', onclick: () => { tudo = true; pintaFiltros(); } }, `Mostrar os outros ${achados.length - MUITOS}`)));
  f.scrollTop = alto; if (foi) f.querySelector(`[data-f="${foi}"]`)?.focus({ preventScroll: true });
}
/** Liga só estes filtros, a pedido de outra parte da tela, e mostra a lista. */
export function ligaFiltros(ks) { ligados = new Set(ks); foco = null; tudo = false; abre(); mostraPerto(); }
/** Outra partida na tela: começa sem busca nem filtro. */
export function trocaJogo() { if (dona === Q.id) return; dona = Q.id; ligados = new Set(); foco = null; achados = null; grupos = []; tudo = mais = false; aberta = false; texto = ''; Q.mapa.realce = null; mostra(); }
/** A partida andou: o que combina pode ter mudado. */
export function atualizaBusca() { if (!Q.tela || dona !== Q.id || !(aberta || ligados.size)) return; refaz(); if (aberta) pintaNomes(); pintaFiltros(); }
/** Um toque no mapa: tira o destaque da busca e, se foi num lugar, dá a vez ao cartão dele. */
export function tocaMapa(no) { if (no !== foco && foco != null) { foco = null; realca(); } if (no != null) fechaBusca(); Q.tela?.toque(no); }
