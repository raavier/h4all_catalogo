// A viagem contada: a conta dos burns de cada turno e a nave que anda devagar, parando onde algo acontece.
// As respostas já foram dadas e guardadas quando a nave começa a andar na tela: pular, fechar ou recarregar não muda a partida.
import { $, el, poe, rico, le, guarda } from './util.js';
import { Q, calmo, dado, garante } from './quadro.js';
import { num } from '../motor/voo.js';
import { soma, paradas, sobraDe } from './burns.js';

// ---------- a lista da conta ----------
function linhas(c, u, ate = Infinity) {
  const l = []; let livres = 0, n = 0; const solta = () => { if (livres) l.push(el('li', { class: 'fraca' }, `Deslizou por ${livres} ${livres === 1 ? 'espaço' : 'espaços'}, de graça.`)); livres = 0; };
  for (const x of c.evs) { const ps = paradas(x, u); if (!ps.length) { if (n < ate) livres++; continue; } for (const p of ps) { if (n++ >= ate) return l; solta(); l.push(el('li', { class: p.k }, p.linhas.map(q => el('div', { class: q.dano ? 'p' : '' }, q.dado ? dado(q.dado) : '', rico(q.t))), el('small', {}, `${p.sobra === 1 ? 'Resta' : 'Restam'} ${num(p.sobra)} ${p.sobra === 1 ? 'burn' : 'burns'}.`))); } }
  solta(); return l;
}
const velocidade = muda => el('div', { class: 'chips', role: 'group', 'aria-label': 'Velocidade da viagem' }, Object.entries(VEL).map(([k, v]) => el('button', { class: 'chip', 'data-vel': k, 'aria-pressed': String(vel() === k), onclick: e => { guarda('f4_viagem', k); for (const b of e.target.parentNode.children) b.setAttribute('aria-pressed', b.dataset.vel === k); muda?.(k); } }, v.nome)));
/** O resumo que fica no painel até a nave andar de novo ou o turno acabar. */
export function secaoConta(c, u = 'turno') {
  if (!c?.evs.length) return null; const s = sobraDe(c);
  return el('section', { id: 'contaViagem' }, el('h3', {}, `A conta da viagem deste ${u}`), el('p', { class: 'soma' }, rico(`Burns: ${soma(c)}`)), s > 0 && el('p', { class: 'peq' }, `O que sobra não passa para o ${u} seguinte.`), el('details', { open: true }, el('summary', {}, 'Passo a passo'), el('ol', { class: 'eventos' }, linhas(c, u))), el('details', {}, el('summary', {}, `Velocidade da viagem: ${VEL[vel()].nome.toLowerCase()}`), calmo() && el('p', { class: 'peq' }, 'O seu aparelho pede menos movimento: a nave vai direto, e a conta aparece aqui.'), velocidade()));
}

// ---------- a nave andando ----------
/** para: quanto espera em cada parada; anda: quanto leva em cada espaço, em milésimos de segundo. */
const VEL = { devagar: { nome: 'Devagar', para: 4000, anda: 450 }, normal: { nome: 'Normal', para: 2500, anda: 280 }, rapida: { nome: 'Rápida', para: 900, anda: 110 }, sem: { nome: 'Sem narração' } };
const vel = () => { const v = le('f4_viagem'); return VEL[v] ? v : 'normal'; };
let corre = null; // a narração em curso
/** Acaba a narração na hora: a nave aparece no fim do caminho. */
export function pulaViagem() { if (!corre) return; const c = corre; corre = null; c.acorda?.(); cancelAnimationFrame(c.quadro); $('#narra').hidden = true; $('#painel').classList.remove('narrando'); }
/** Mostra os passos já dados, um por um. `passos`: [{ de, rota, ev }]. Devolve quando acaba ou é pulada. */
export async function narra(c, passos, tipo, u = 'turno') {
  if (calmo() || vel() === 'sem' || !passos.length) return; pulaViagem(); const eu = corre = {}, mapa = Q.mapa, vivo = () => corre === eu, feitas = [], antes = c.evs.length - passos.length; let vistas = c.evs.slice(0, antes).flatMap(x => paradas(x, u)).length;
  if (!$('#narra')) $('#acoes').before(el('div', { id: 'narra', hidden: true })); $('#narra').hidden = false; $('#painel').classList.add('narrando');
  const espera = ms => new Promise(r => { eu.acorda = r; setTimeout(r, ms); }), base = { ...mapa.cena, alcance: null, sel: null, nave: null }, cena = (x, mais) => { mapa.cena = { ...base, nave: { no: passos[0].de, tipo, ...x }, etiquetas: mais ? [{ ...mais, forte: true }, ...feitas] : feitas }; mapa.pede(); };
  // a conta até aqui: os passos já mostrados e, numa virada, só a metade do passo
  const conta = (i, p) => { const evs = c.evs.slice(0, antes + i); if (p) { const x = c.evs[antes + i]; evs.push(p.no === x.de && p.no !== x.no ? { ...x, entra: 0, ganho: 0, ajuste: 0, sobra: x.sobraVirada } : x); } return { ...c, evs }; };
  const painel = (i, p) => { const n = $('#narra'); poe(n, el('div', { class: 'agora' }, el('h2', {}, 'Viajando…'), el('p', { class: 'soma', role: 'status' }, rico(`Burns: ${soma(conta(i, p))}`))), el('ol', { class: 'eventos' }, linhas(c, u, vistas)), el('p', { class: 'peq' }, 'Velocidade:'), velocidade(k => { if (k === 'sem') pulaViagem(); })); const ult = n.querySelector('.eventos li:last-child'); ult?.scrollIntoView({ block: 'nearest' }); };
  poe($('#acoes'), el('button', { id: 'voltar', disabled: true, title: 'Espere a nave chegar, ou use Pular' }, '↶ Voltar'), el('button', { class: 'pri cresce', id: 'pular', onclick: pulaViagem }, 'Pular')); $('#acoes').classList.remove('complano');
  const desliza = (p, ms) => new Promise(r => { eu.acorda = r; const l = mapa.linha(p.de, { rota: p.rota, no: p.ev.no }), d = l.slice(1).map((q, i) => Math.hypot(q[0] - l[i][0], q[1] - l[i][1])), tudo = d.reduce((a, b) => a + b, 0) || 1, t0 = performance.now(); const f = t => { if (!vivo()) return r(); const k = Math.min(1, Math.max(0, t - t0) / ms); let s = k * tudo, i = 0; while (i < d.length - 1 && s > d[i]) s -= d[i++]; const z = d[i] ? Math.min(1, s / d[i]) : 1; cena({ xy: [l[i][0] + (l[i + 1][0] - l[i][0]) * z, l[i][1] + (l[i + 1][1] - l[i][1]) * z] }); if (k < 1) eu.quadro = requestAnimationFrame(f); else r(); }; eu.quadro = requestAnimationFrame(f); });
  garante([passos[0].de, ...passos.map(p => p.ev.no)], 50); cena({}); painel(0);
  const para = async (i, p) => { vistas++; cena({ no: p.no }, p); painel(i, p); await espera(VEL[vel()].para ?? 0); feitas.unshift({ no: p.no, t: p.curta || p.t, k: p.k }); };
  for (let i = 0; i < passos.length && vivo(); i++) { const q = passos[i], ps = paradas(q.ev, u), virou = ps.filter(p => p.no === q.de); for (const p of virou) { await para(i, p); if (!vivo()) break; } if (vivo()) await desliza(q, VEL[vel()].anda ?? 0); for (const p of ps.filter(p => !virou.includes(p))) { if (!vivo()) break; await para(i, p); } }
  if (vivo()) pulaViagem();
}
