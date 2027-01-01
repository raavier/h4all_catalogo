// A tela da partida. Mostra o pedido do motor, devolve a opção escolhida e explica cada lugar do mapa.
/* global Conta, S, lerCatalogo, urlImagem, imagem */
import { $, el, poe, rico, par, janela } from './tela/util.js';
import { MapaTela, corCusto } from './tela/mapa.js';
import * as T from './tela/textos.js';
import { inicio, comoSeJoga, novidades, confirma } from './tela/inicio.js';
import { Diamonds, novaConfig, TIPOS } from './motor/diamonds.js';
import { alcance, viagens, BURNS } from './motor/viagem.js';
import { destinos } from './motor/dica.js';
import { CASAS, escreve } from './motor/regua.js';
import { salva, uma, novoId } from './partidas.js';

let D, P, reg, mapa, sel = null, rotaN = 0, alvo = null, verAlcance = true, grupos = [], A = null, V = null, ocupado = false, dicas = null;
const conta = (n, um, v) => `${n} ${n === 1 ? um : v}`, op = k => P.pedido?.opcoes.findIndex(o => o.k === k) ?? -1;
const podeMover = () => !P.fim && (P.pedido.k === 'mover' || (P.pedido.k === 'turno' && !P.moveu));

// ---------- abrir, guardar, responder ----------
function mostra(qual) { for (const id of ['carga', 'vInicio', 'vJogo']) $('#' + id).hidden = id !== qual; if (qual !== 'vJogo') $('#flutua').hidden = true; }
function telaInicio() { P = null; mostra('vInicio'); scrollTo(0, 0); inicio({ comeca: c => abre({ id: novoId(), config: novaConfig(c.modo, { nave: c.modo === 'rocket' ? c.nave : undefined, ritmo: c.ritmo }), respostas: [], criado: Date.now() }, true), abre: id => abre(uma(id)) }); }
function abre(r, nova) {
  P = new Diamonds(D, r.config, r.respostas); reg = r; sel = alvo = dicas = null; grupos = []; mostra('vJogo'); aviso(null);
  if (!mapa) { mapa = new MapaTela($('#mapa'), P.M, D.mapa.img, urlImagem, { toque, paira }); globalThis.__jogo = { get P() { return P; }, mapa, toque }; } else mapa.mede();
  renova(); mapa.enquadra(perto(), { ja: true }); if (nova) { grava(); abertura(); } else if (P.fim) fim();
}
function grava() { const p = P.fim && { total: P.fim.total, nivel: P.fim.nivel.nome, voltou: P.fim.voltou }; salva({ ...reg, respostas: [...P.respostas], resumo: `turno ${P.turno}, ${conta(P.fichas.length, 'ficha', 'fichas')}, ${P.nome(P.no)}`, fim: p || null }); }
/** O que enquadrar: a nave e o que ela alcança de perto. */
const perto = () => { const l = [P.no]; if (A) { const s = [...A].filter(([n]) => P.fichasMapa.has(n)).sort((a, b) => a[1][0].gastos - b[1][0].gastos).slice(0, 8).map(x => x[0]); l.push(...s); } return l; };
function responde(i) { const n = P.log.length; P.responder(i); return P.log.slice(n); }
function acao(i) { if (i < 0 || ocupado) return; grupos.push(P.respostas.length); const novas = responde(i); if (novas.some(l => l.k === 'turno')) sel = null; depois(novas); }
function depois(novas) { grava(); dicas = null; renova(); aviso(novas); if (P.fim) fim(); }
function desfaz() { let g = grupos.pop() ?? P.respostas.length - 1; while (g >= P.respostas.length && grupos.length) g = grupos.pop(); g = Math.max(P.limite, Math.min(g, P.respostas.length - 1)); if (!P.podeDesfazer) return; P.reinicia(P.respostas.slice(0, g)); grava(); aviso(null); dicas = null; renova(); }
/** Anda a rota inteira, um espaço por vez; para se um perigo danificar a nave. A meio caminho, o lugar escolhido vira o destino. */
async function segue(passos) {
  if (ocupado) return; ocupado = true; grupos.push(P.respostas.length); const novas = [], calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; aviso(null);
  for (const p of passos) { const i = P.pedido.opcoes.findIndex(o => o.k === 'passo' && o.rota === p.rota && o.para === p.no); if (i < 0) break; const l = responde(i); novas.push(...l); mapa.cena = { ...mapa.cena, nave: { no: P.no, tipo: P.nave.tipo }, alcance: null, sel: null }; mapa.pede(); if (!calmo) await new Promise(r => setTimeout(r, 110)); if (P.fim || P.pedido.k !== 'mover' || l.some(x => x.k === 'dano')) break; }
  ocupado = false; if (sel != null && sel !== P.no) alvo = sel; sel = null; if (alvo === P.no || P.fim) alvo = null; depois(novas.filter(l => l.k !== 'passo' || /burn|bônus|combust/.test(l.t)));
}

// ---------- o que aparece ----------
function renova() {
  const e = P.fim ? null : P.estado; A = podeMover() ? alcancaEste(e) : null; V = P.fim ? null : viagens(P.M, P.nave, e, { volta: P.podeVoltar, podeMover: podeMover() }); rotaN = 0; topo(); painel(); pintaMapa();
}
/** O alcance, com a vela de emergência incluída: ela leva a qualquer vizinho. */
function alcancaEste(e) { const a = alcance(P.M, P.nave, e, { volta: P.podeVoltar }), em = P.pedido.opcoes.filter(o => o.emerg); if (em.length && P.foguete) a.clear(); for (const o of em) if (!a.has(o.para)) a.set(o.para, [{ gastos: 0, bonus: 0, perigos: P.M.nos[o.para].perigo ? 1 : 0, wet: P.wet, emerg: true, passos: [{ no: o.para, rota: o.rota }] }]); return a; }
function pintaMapa() {
  const c = { nave: { no: P.no, tipo: P.nave.tipo }, sel, alvo, rotas: [], fichas: [...P.fichasMapa].map(([no, f]) => [no, { letra: f.esp, gotas: P.vistas.get(no), escolhida: P.pedido?.alvos?.includes(no) }]) };
  if (A && verAlcance) c.alcance = [...A].map(([no, l]) => [no, l[0]]);
  const r = sel != null && A?.get(sel)?.[rotaN]; if (r) c.rotas = [{ de: P.no, passos: r.passos }]; else { const t = sel ?? alvo, v = t != null && V?.para(t); if (v) c.rotas = [{ de: P.no, passos: v.passos.map(p => ({ ...p, turno: p.turno + P.turno - 1 })) }]; }
  mapa.cena = c; mapa.pede();
  poe($('#legenda'), c.alcance && ['0', '1', '2', '3+'].map((t, i) => { const b = el('i'); b.style.borderColor = corCusto(i); return el('span', {}, b, t); }), c.alcance && el('span', {}, 'burns'), c.alcance && el('span', {}, el('i', { class: 't' }), 'perigo')); $('#legenda').hidden = !c.alcance;
}
function pil(k, valor, nome, abre, classe = '') { return el('button', { class: 'pil ' + classe, 'data-pil': k, onclick: abre }, el('span', { class: 'num' }, valor), el('small', {}, nome)); }
function topo() {
  const e = P.fim ? null : P.estado, n = P.thrust, rest = P.turnoRival && P.turnoRival + 3 - P.turno, pl = P.placar();
  poe($('#topo'), el('button', { id: 'menu', 'aria-label': 'Menu', onclick: menu }, '☰'),
    pil('turno', P.turnoRival ? `${P.turno}/${P.turno > P.turnoRival ? P.turnoRival + 3 : P.turnoRival}` : P.turno, P.turnoRival ? (P.turno > P.turnoRival ? 'últimos turnos' : 'rival volta') : 'turno', () => janela('O relógio', par(P.turnoRival ? `O rival volta a LEO no turno **${P.turnoRival}**. Depois disso há mais 3 turnos, e o jogo acaba no fim do turno **${P.turnoRival + 3}**${rest >= 0 ? `: faltam ${rest}` : ''}.` : 'Você escolheu jogar sem pressa: o jogo só acaba quando você voltar a LEO com 4 fichas ou mais.'), P.turnoRival && par('Voltar até o turno do rival vale 4 VP. Depois dele, 3 VP.')), rest !== null && rest <= 3 ? 'alerta' : ''),
    pil('thrust', P.moveu ? 'já moveu' : P.mov ? `${e.burns + e.bonus} de ${n.total}` : `${e ? e.burns + e.bonus : n.total}`, P.mov ? 'burns restantes' : 'net thrust', () => janela('Net thrust: quantos burns você tem', T.contaThrust(P).map(par), P.mov && par(`Neste movimento restam **${BURNS(P.mov.burns)}**${P.mov.bonus ? ` e **${P.mov.bonus} de bônus**` : ''}.`))),
    P.foguete && pil('agua', `${P.passos}`, `combustível · wet ${escreve(P.wet)}`, () => janela('A régua de combustível', regua(), T.contaCombustivel(P).map(par)), P.passos < P.nave.consumo * 2 ? 'alerta' : ''),
    pil('fichas', `${P.fichas.length}/4`, P.podeVoltar ? 'pode voltar' : 'fichas', () => minhasFichas()), pil('vp', pl.total, 'VP agora', () => pontos('Seus pontos agora')));
}
function regua() { const s = P.seco; return el('div', { class: 'regua', 'aria-label': 'Casas da régua' }, CASAS.filter(c => c <= Math.max(P.wet, 288) + 72).map(c => el('span', { class: c === P.wet ? 'wet' : c === s ? 'dry' : c > s && c < P.wet ? 'cheio' : '' }, escreve(c)))); }
function pontos(t, ...mais) { const p = P.placar(); return janela(t, el('table', {}, el('tbody', {}, el('tr', {}, el('td', {}, `Fichas (${P.fichas.length})`), el('td', {}, p.fichas)), p.missoes.map(m => el('tr', {}, el('td', {}, `${m.ok ? '✓' : '○'} ${m.nome}${m.ok ? '' : `, vale ${m.vp}`}`), el('td', {}, m.ok ? m.vp : 0))), el('tr', {}, el('td', {}, P.voltou ? `Volta a LEO no turno ${P.voltou}` : 'Volta a LEO'), el('td', {}, p.corrida)), el('tr', {}, el('td', {}, el('b', {}, 'Total')), el('td', {}, el('b', {}, p.total))))), mais); }
const fotoFicha = f => [imagem(f.img, 'p', { alt: '' }), el('small', {}, TIPOS[f.tipo]), el('b', {}, `${f.vp} VP`)];
function minhasFichas() { janela('Suas fichas', P.fichas.length ? el('div', { class: 'fichas' }, P.fichas.map(f => el('span', {}, fotoFicha(f)))) : par('Nenhuma ainda. Pouse num site e use a operação Discovery.'), par('Com **4 ou mais**, você pode voltar a LEO. Num dado de perigo com 1, perde metade delas.'), P.foguete ? par('Fichas com gotas viram água; isofuel vira 2 bonus burns. Gastar tira os VP.') : par('Isofuel vira 2 bonus burns. Gastar tira os VP.')); }
function menu() { const d = janela('Menu', el('div', { class: 'ops' }, el('button', { onclick: () => { d.close(); telaInicio(); } }, el('b', {}, 'Tela inicial'), el('small', {}, 'A partida fica guardada')), el('button', { onclick: comoSeJoga }, 'Como se joga'), el('button', { onclick: diario }, 'Diário da partida'), el('button', { onclick: novidades }, 'Novidades'), el('button', { onclick: relato }, el('b', {}, 'Copiar a partida para relatar um problema'), el('small', {}, 'Copia um texto com a partida até aqui, para colar numa mensagem')))); }
async function relato() { const t = JSON.stringify({ config: P.config, respostas: P.respostas, pedido: P.pedido?.texto, log: P.log.slice(-12).map(l => l.t), versao: document.querySelector('#versao')?.textContent }); try { await navigator.clipboard.writeText(t); janela('Copiado', par('Cole numa mensagem e diga o que aconteceu e o que você esperava.')); } catch { janela('Copie este texto', el('textarea', { rows: 8, readonly: true }, t)); } }
const diario = () => janela('Diário da partida', el('div', { class: 'diario' }, [...P.log].map(l => l.k === 'turno' ? el('p', { class: 'turno' }, l.t) : el('p', {}, l.t))));
function aviso(l) { const a = $('#aviso'); l = l?.filter(x => x.k !== 'turno' || l.length === 1); a.hidden = !l?.length; if (l?.length) { poe(a, l.slice(-8).map(x => el('p', { class: ['dano', 'cumpriu', 'ficha', 'podevoltar', 'rival'].includes(x.k) ? 'forte' : '' }, x.dado ? el('span', { class: 'dado', role: 'img', 'aria-label': `dado ${x.dado}` }, '⚀⚁⚂⚃⚄⚅'[x.dado - 1] + ' ') : '', x.t)), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: () => { a.hidden = true; } }, '✕')); a.scrollTop = a.scrollHeight; } }

// ---------- o painel ----------
function painel() {
  const c = $('#corpo'), k = P.pedido?.k; c.scrollTop = 0;
  if (P.fim) poe(c, resumoFim()); else if (k === 'perder') poe(c, telaPerder()); else if (k === 'scanner') poe(c, telaScanner()); else if (sel != null) poe(c, cartao(sel)); else poe(c, agora(), dicas && telaDicas(), operacoes(), secaoMissoes(), ultimo());
  acoes();
}
function acoes() {
  const k = P.pedido?.k, r = sel != null && A?.get(sel)?.[rotaN], v = !r && alvoVai(), passa = P.pedido?.opcoes.findIndex(o => o.passa) ?? -1;
  const voltar = el('button', { id: 'voltar', disabled: !P.podeDesfazer || P.fim, title: P.podeDesfazer ? 'Desfazer a última escolha' : P.respostas.length ? `Não dá para desfazer: já apareceu ${P.novidade ?? 'algo novo'}` : 'Nada para desfazer', onclick: desfaz }, '↶ Voltar');
  if (P.fim) return poe($('#acoes'), el('button', { class: 'pri cresce', onclick: telaInicio }, 'Tela inicial'), el('button', { onclick: fim }, 'Ver o placar'));
  const ir = r ? el('button', { class: 'pri cresce', id: 'ir', onclick: () => segue(r.passos) }, `Ir${P.M.nos[sel].site ? ' e pousar' : ''} · ${r.emerg ? 'emergência' : r.gastos ? BURNS(r.gastos) : T.bonusUsado(P, r) ? 'só bônus' : 'de graça'}`) : v ? el('button', { class: 'pri cresce', id: 'plano', onclick: () => segue(v) }, 'Seguir plano') : null;
  const fecha = passa >= 0 && el('button', { class: ir ? '' : 'pri cresce', id: 'passa', onclick: () => encerra(passa) }, k === 'mover' ? 'Parar aqui' : k === 'turno' ? 'Encerrar turno' : P.pedido.opcoes[passa].texto);
  poe($('#acoes'), voltar, fecha, ir);
}
function alvoVai() { const t = sel ?? alvo; if (t == null || !podeMover()) return null; const v = V.para(t), l = v?.passos.filter(p => p.turno === 1); return l?.length ? l : null; }
function encerra(i) {
  const k = P.pedido.k, sobra = []; if (k === 'turno') { if (!P.moveu && A?.size) sobra.push('mover a nave'); if (op('descobrir') >= 0) sobra.push('pegar a ficha daqui'); else if (op('isru') >= 0) sobra.push('abastecer aqui'); }
  if (!sobra.length) return acao(i); confirma('Encerrar o turno?', `Você ainda pode **${sobra.join('** e **')}**.`, 'Encerrar mesmo assim', () => acao(i));
}
function agora() {
  const k = P.pedido.k, no = P.no, site = P.M.nos[no].site; let t, s;
  if (k === 'mover') { const b = P.mov.burns + P.mov.bonus; t = `Em movimento: ${b ? 'restam ' + BURNS(b) : 'sem burns, mas ainda dá para deslizar'}`; s = 'Toque num espaço marcado para continuar, ou pare aqui. Parar encerra o movimento do turno.'; }
  else if (op('descobrir') >= 0) { t = `Pegue a ficha de ${P.nome(no)}`; s = P.moveu ? 'Você ainda tem a operação deste turno.' : 'Pegue a ficha e, no mesmo turno, siga viagem: a operação pode vir antes do movimento.'; }
  else if (!P.moveu) { t = P.podeVoltar ? 'Voltar a LEO ou buscar mais fichas?' : P.fichas.length ? `Faltam ${4 - P.fichas.length} para poder voltar` : 'Escolha para onde ir'; s = P.semForca ? T.porqueNao(P, P.M.leo === no ? P.M.viz[no][0].para : no)[0] : `Os anéis coloridos mostram até onde a nave vai com ${BURNS(P.thrust.total)}. Toque em qualquer lugar do mapa, mesmo fora do alcance, para saber por quê.`; }
  else { t = 'Você já se moveu'; s = P.operou ? 'E já fez a operação. Encerre o turno.' : site ? 'Veja se há uma operação útil aqui; depois, encerre o turno.' : 'O scanner é a única operação fora de um site. Depois, encerre o turno.'; }
  const pl = alvo != null && V?.para(alvo);
  return el('section', { class: 'agora' }, el('h2', {}, t), el('p', {}, rico(s)), el('p', { class: 'peq' }, `Você está em ${P.nome(no)} (${P.M.onde(no)}).`), alvo != null && el('p', {}, 'Destino: ', el('button', { class: 'link', onclick: () => escolhe(alvo) }, P.nome(alvo)), pl ? `, ${chega(pl.turnos)}. ` : '. ', el('button', { class: 'link', onclick: () => { alvo = null; renova(); } }, 'tirar')), el('button', { class: 'op', id: 'dica', onclick: () => { dicas = dicas ? null : destinos(P, 3); painel(); } }, dicas ? 'Esconder a dica' : 'Dica: para onde ir?'));
}
const chega = t => t <= 1 ? 'dá para chegar neste turno' : t === 2 ? 'chega no próximo turno' : `chega em ${t} turnos, contando este`;
function telaDicas() {
  return el('section', {}, el('h3', {}, 'Bons destinos agora'), dicas.casa && el('button', { class: 'op', onclick: () => escolhe(P.M.leo) }, el('b', {}, 'Voltar a LEO'), el('small', {}, `${chega(dicas.casa.turnos)}; garante ${P.placar().fichas} VP em fichas e encerra o jogo`)),
    dicas.lista.map(d => el('button', { class: 'op', 'data-dica': d.no, onclick: () => escolhe(d.no) }, el('b', {}, P.nome(d.no)), el('small', {}, `${d.no === P.no ? 'você está aqui' : chega(d.turnos)}; ${d.razoes.join('; ')}.`))), !dicas.lista.length && !dicas.casa && par('Nenhuma ficha ao alcance das próximas 8 rodadas.'), el('p', { class: 'peq' }, 'A dica pesa VP médio, turnos, perigos e suas missões. Ela não vê as fichas escondidas.'));
}
function operacoes() {
  if (P.pedido.k === 'mover') { const d = P.pedido.opcoes.map((o, i) => [o, i]).filter(([o]) => ['gota', 'isofuel'].includes(o.k)); return d.length ? el('section', {}, el('h3', {}, 'Gastar fichas'), d.map(([o, i]) => el('button', { class: 'op', onclick: () => acao(i) }, o.texto))) : null; }
  const efeito = { descobrir: () => { const c = T.chances(D.sd, P.M.nos[P.no].site.tipo); return `Letra ${P.M.nos[P.no].site.tipo}: ${c.l.slice(0, 3).map(x => `${x.pct}% ${x.nome}`).join(', ')}. Não dá para desfazer.`; }, scanner: () => 'Gotas ajudam a saber se é gelo ou ciência. Não precisa estar perto. Não dá para desfazer.', isru: () => `Wet Mass ${escreve(P.wet)} → mais pesada, e com mais alcance. Um tanque por gota do site.` };
  return el('section', {}, el('h3', {}, P.operou ? 'Operação: já feita' : 'Operação: 1 por turno'), P.pedido.opcoes.map((o, i) => ['passo', 'fim'].includes(o.k) ? null : el('button', { class: 'op', 'data-op': o.k, onclick: () => acao(i) }, el('b', {}, o.texto), efeito[o.k] && el('small', {}, efeito[o.k]()))), P.pedido.nao.filter(o => o.k !== 'passo').map(o => el('div', { class: 'nao' }, el('b', {}, o.texto), el('br'), el('small', {}, `Não dá: ${o.motivo} (${o.regra})`))));
}
const secaoMissoes = () => el('section', {}, el('h3', {}, P.missoes.length > 1 ? 'Suas missões' : 'Sua missão'), P.missoes.map(m => { const g = P.progresso(m), b = el('i'); b.style.width = `${m.feita ? 100 : g.feito / g.n * 100}%`; return el('button', { class: 'missao' + (m.feita || (m.fim && g.ok) ? ' ok' : ''), onclick: () => verMissao(m) }, imagem(m.img, 'p', { alt: '' }), el('span', { class: 'cresce' }, el('b', {}, m.nome), ` · ${m.vp} VP`, el('small', { class: 'peq' }, el('br'), m.feita ? 'Cumprida!' : `${m.solo ? 'No fim: ' + m.solo.replace('Sozinho: ', '') : m.pt} ${g.n > 1 ? `(${g.feito} de ${g.n})` : ''}`), el('div', { class: 'barra' }, b))); }));
function verMissao(m) {
  const sites = (m.regra.sites || []).map(s => P.M.porNome.get(s)); const d = janela(m.nome, imagem(m.img, 'm', { alt: m.en, class: 'carta' }), par(`**${m.vp} VP.** ${m.pt}`), m.solo && par(`Adaptação nossa, porque no manual a conta é contra os outros jogadores. ${m.solo}`), sites.map(s => { const v = V?.para(s); return el('button', { class: 'op', onclick: () => { d.close(); escolhe(s); mapa.enquadra([s, P.no]); } }, el('b', {}, `Ver ${P.nome(s)} no mapa`), el('small', {}, `${P.M.onde(s)}${v ? '; ' + chega(v.turnos) : ''}`)); }));
}
const ultimo = () => el('section', { class: 'diario' }, el('h3', {}, 'O que aconteceu'), P.log.filter(l => l.k !== 'turno').slice(-4).map(l => el('p', { class: 'peq' }, l.t)), el('button', { class: 'link', onclick: diario }, 'Diário inteiro'));
function telaPerder() { return [el('section', { class: 'agora' }, el('h2', {}, P.pedido.texto), el('p', {}, 'A nave se danificou. Ao tirar 1, você perde metade das fichas, arredondada para cima (iE4).')), el('div', { class: 'fichas' }, P.pedido.opcoes.map((o, i) => el('button', { onclick: () => acao(i) }, fotoFicha(P.fichas[o.i]))))]; }
function telaScanner() {
  const ja = P.pedido.alvos, l = P.pedido.opcoes.map((o, i) => [o, i]).filter(([o]) => o.k === 'alvo').map(([o, i]) => [o, i, V?.resumo(o.no)?.turnos ?? 99]).sort((a, b) => a[2] - b[2]);
  return [el('section', { class: 'agora' }, el('h2', {}, P.pedido.texto), el('p', {}, 'Toque nos sites no mapa ou na lista. Você verá quantas gotas a ficha tem: 3 é gelo; 2 é gelo ou ciência; 1 também; zero é todo o resto.')), ja.length > 0 && par(`Escolhidos: **${ja.map(n => P.nome(n)).join('**, **')}**.`), el('section', {}, l.map(([o, i, t]) => el('button', { class: 'op', onclick: () => acao(i) }, el('b', {}, o.texto), el('small', {}, `letra ${P.M.nos[o.no].site.tipo}${t < 99 ? `; ${chega(t)}` : ''}`))))];
}

// ---------- a ficha de um lugar: o que é, se dá para chegar e por quê ----------
function escolhe(no) { sel = no; rotaN = 0; painel(); pintaMapa(); const r = A?.get(no)?.[0], v = !r && V?.para(no); const nos = r ? [P.no, ...r.passos.map(p => p.no)] : v ? [P.no, ...v.passos.map(p => p.no)] : [no, P.no]; const fora = nos.some(n => { const [x, y] = mapa.tela(mapa.pos[n]); return x < 10 || y < 10 || x > mapa.l - 10 || y > mapa.a - 10; }); if (fora) mapa.enquadra(nos); }
function toque(no) {
  if (!P || ocupado) return; if (P.pedido?.k === 'scanner') { const i = P.pedido.opcoes.findIndex(o => o.no === no); if (i >= 0) acao(i); return; } if (P.pedido?.k === 'perder' || P.fim) return;
  if (no == null) { if (sel != null) { sel = null; painel(); pintaMapa(); } return; } escolhe(no);
}
function paira(no, e) {
  const f = $('#flutua'); if (no == null || !P) { f.hidden = true; return; } const r = A?.get(no)?.[0], v = r ? null : V?.resumo(no), site = P.M.nos[no].site;
  poe(f, el('b', {}, P.nome(no)), site ? ` · ${site.tam}${site.tipo}` : '', el('br'), no === P.no ? 'A nave está aqui' : r ? T.resumoRota(P, r) : v ? chega(v.turnos) : 'Não dá para chegar', el('br'), el('small', {}, 'Clique para ver por quê')); f.hidden = false;
  const b = f.getBoundingClientRect(); f.style.left = Math.min(innerWidth - b.width - 8, e.clientX + 16) + 'px'; f.style.top = (e.clientY + b.height + 24 > innerHeight ? e.clientY - b.height - 14 : e.clientY + 18) + 'px';
}
function cartao(no) {
  const M = P.M, n = M.nos[no], s = n.site, rs = A?.get(no), f = P.fichasMapa.has(no), v = V?.para(no);
  return [el('div', { class: 'cab' }, el('div', {}, el('h2', {}, P.nome(no)), el('small', {}, `${M.tipo(no)} · ${M.onde(no)}`)), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: () => { sel = null; painel(); pintaMapa(); } }, '✕')),
    s && el('div', { class: 'selos' }, el('span', { class: 'selo' }, 'Letra ', el('b', {}, s.tipo)), el('span', { class: 'selo' }, s.agua ? `${conta(s.agua, 'gota', 'gotas')} de água` : 'sem água'), f ? el('span', { class: 'selo bom' }, 'tem ficha') : el('span', { class: 'selo ruim' }, P.pegas.some(p => p.no === no) ? 'ficha já pega' : 'sem ficha'), s.sinodico && el('span', { class: 'selo' }, 'cometa sinódico')),
    no === P.no ? par('**A nave está aqui.**') : rs ? rotas(no, rs) : naoDa(no, v), s && f && ficha(s, no), el('details', {}, el('summary', {}, 'O que é este lugar?'), par(T.oque(M, no)), s && par(`**${s.tam}${s.tipo}**: o número é o tamanho, que aqui não importa; a letra é o Spectral Type, que diz quais fichas podem estar nele. As gotas são a Hydration: quantos tanques um foguete enche por ISRU Refuel.`))];
}
function rotas(no, rs) {
  const nomes = rs.length === 1 ? [rs[0].perigos ? 'A rota' : 'A rota, sem perigo'] : rs.map((r, i) => i === 0 ? 'A mais barata' : i === rs.length - 1 ? 'A mais segura' : 'No meio-termo');
  return el('div', {}, el('p', {}, el('b', {}, rs[0].emerg ? 'Dá, com a vela de emergência: ela anda 1 espaço, sem gastar nada.' : 'Dá para chegar neste turno.')), rs.map((r, i) => { const l = r.emerg ? [] : T.passoAPasso(P, r.passos); return el('div', { class: 'rota' + (i === rotaN ? ' sim' : ''), onclick: () => { if (rotaN !== i) { rotaN = i; painel(); pintaMapa(); } } }, el('b', {}, nomes[i]), ` · ${T.resumoRota(P, r)}`, r.perigos > 0 && el('small', {}, el('br'), `${T.risco(r.perigos)}${P.fichas.length ? `: perderia ${Math.ceil(P.fichas.length / 2)} de ${conta(P.fichas.length, 'ficha', 'fichas')}` : '; sem fichas, só interrompe o movimento'}. Com perigo no caminho, não dá para desfazer.`), i === rotaN && l.length > 0 && el('details', {}, el('summary', {}, 'Por que custa isso? Passo a passo'), el('ol', {}, l.map(x => el('li', { class: x.perigo ? 'p' : x.c ? 'g' : '' }, rico(x.t)))))); }), P.M.nos[no].site && !P.operou && P.fichasMapa.has(no) && el('p', { class: 'peq' }, 'Pousando agora, você ainda pode pegar a ficha neste mesmo turno.'));
}
function naoDa(no, v) {
  const ja = !podeMover(), pq = ja ? ['Você já se moveu neste turno: é um movimento por turno (iD1).'] : T.porqueNao(P, no);
  const porTurno = v && Object.entries(Object.groupBy(v.passos, p => p.turno)).map(([t, l]) => { const ult = l.at(-1), sem = l.every(p => !p.emerg); return el('li', {}, `${+t === 1 ? 'Neste turno' : 'Turno ' + (+t + P.turno - 1)}: até `, el('b', {}, P.nome(ult.no)), sem ? '' : ' (vela de emergência)', l.some(p => P.M.nos[p.no].perigo) ? ', com perigo' : ''); });
  return [el('p', {}, el('b', {}, ja ? 'Neste turno, não mais.' : 'Não dá para chegar neste turno. Por quê:')), el('div', { class: 'pq' }, pq.map(par)), v ? el('div', { class: 'rota sim' }, el('b', {}, chega(v.turnos)[0].toUpperCase() + chega(v.turnos).slice(1)), v.gastos && P.nave.consumo ? `, gastando ${conta(v.gastos * P.nave.consumo, 'passo', 'passos')} de combustível` : '', el('ul', {}, porTurno), v.turnos > 1 && el('p', { class: 'peq' }, 'Parar no caminho ajuda: no turno seguinte os burns voltam, e a saída é para qualquer lado, sem pagar virada.'), el('button', { onclick: () => { alvo = alvo === no ? null : no; if (alvo != null) sel = null; painel(); pintaMapa(); } }, alvo === no ? 'Tirar o destino' : 'Marcar como destino')) : !(no === P.M.leo && !P.podeVoltar) && par('E nem em 12 turnos, sem abastecer no caminho.')];
}
function ficha(s, no) { const c = T.chances(D.sd, s.tipo), g = P.vistas.get(no); return el('section', {}, el('h3', {}, `O que pode ser a ficha ${s.tipo}`), g != null && par(`O scanner viu **${conta(g, 'gota', 'gotas')}**.`), el('p', {}, c.l.map(x => `${x.pct}% ${x.nome} (${x.min === x.max ? x.min : `${x.min} a ${x.max}`} VP)`).join(' · ')), el('p', { class: 'peq' }, `Em média, ${c.media.toFixed(1).replace('.', ',')} VP.`)); }

// ---------- abertura e fim ----------
function abertura() {
  janela('Sua primeira viagem', imagem(P.missoes[0].img, 'm', { alt: P.missoes[0].en, class: 'carta' }), par(`Você pilota a **${P.nave.nome}** e está em **LEO**, a órbita baixa da Terra. ${P.missoes.length > 1 ? `Suas missões são **${P.missoes.map(m => m.nome).join('** e **')}**` : `Sua missão é **${P.missoes[0].nome}**: ${P.missoes[0].pt}`}`), par('**1.** Toque num site com ficha (os discos com letra) dentro de um anel colorido e vá até lá.'), par('**2.** Pouse e pegue a ficha: é a operação Discovery.'), par('**3.** Com 4 fichas ou mais, volte a LEO.'), par('Lugar fora do alcance também responde: toque nele, e o jogo diz o que falta.'), el('button', { class: 'pri', onclick: () => $('#dlg').close() }, 'Decolar'));
}
function resumoFim() { const f = P.fim; return [el('section', { class: 'agora' }, el('h2', {}, `${f.total} VP · ${f.nivel.nome}`), el('p', {}, f.voltou ? `Você voltou a LEO no turno ${f.voltou}.` : 'O jogo acabou antes de você voltar a LEO.')), secaoMissoes(), ultimo()]; }
function fim() {
  const f = P.fim, perdeu = P.log.filter(l => l.k === 'perda' && l.t.startsWith('Perdeu')).length, falta = P.missoes.filter(m => !m.feita), l = [];
  if (!f.voltou) l.push('Sem voltar a LEO, você perdeu os VP da corrida. Conte os turnos da volta antes de buscar a última ficha.'); if (perdeu) l.push(`Os perigos custaram ${conta(perdeu, 'ficha', 'fichas')}. Com muitas fichas na nave, a rota mais segura costuma valer um turno a mais.`);
  for (const m of falta) l.push(`A missão ${m.nome} valia ${m.vp} VP: ${m.solo ?? m.pt}`); if (!l.length) l.push('Missões cumpridas e volta garantida. Tente agora o rival mais rápido, ou outra nave.');
  pontos(`${f.nivel.nome}: ${f.total} VP`, f.nivel.prox && par(`Com **${f.nivel.prox.vp} VP**, você seria ${f.nivel.prox.nome}.`), el('h3', {}, 'Para a próxima'), el('ul', {}, l.map(x => el('li', {}, x))), el('button', { class: 'pri', onclick: () => { $('#dlg').close(); telaInicio(); } }, 'Jogar de novo'));
}

// ---------- começo de tudo ----------
$('#cam').onclick = e => { const c = e.target.closest('[data-c]')?.dataset.c; if (c === 'mais') mapa.zoom(1.6); if (c === 'menos') mapa.zoom(1 / 1.6); if (c === 'nave') mapa.enquadra(perto()); if (c === 'tudo') mapa.voa({ x: D.mapa.img.w / 2, y: D.mapa.img.h / 2, s: mapa.minimo }); if (c === 'alcance') { verAlcance = !verAlcance; e.target.closest('button').setAttribute('aria-pressed', verAlcance); pintaMapa(); } };
$('#dlg').onclick = e => { if (e.target === $('#dlg')) $('#dlg').close(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape' && P && !$('#dlg').open && sel != null) toque(null); });
Conta.abre(async () => { try { D = await lerCatalogo(); telaInicio(); } catch (e) { mostra('carga'); poe($('#carga'), el('div', {}, el('p', {}, e.message || 'Não consegui abrir os dados.'), el('button', { onclick: () => location.reload() }, 'Tentar de novo'))); } });
