// As partidas ficam na conta (f4_partidas/<id>, no Firestore) e, sempre, também no aparelho: sem internet, o jogo segue e envia depois.
// Cada partida é a configuração e a lista de respostas; refazer as respostas refaz a partida em qualquer aparelho.
/* global Conta, S */
import { le } from './tela/util.js';
const COL = 'f4_partidas', chave = () => 'f4_partidas:' + S.login;
const naConta = () => typeof Conta !== 'undefined' && typeof Conta.gravaDoc === 'function' && !!S && S.login !== 'local';
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(36).padStart(2, '0')).join('');
const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), comeca = (a, b) => a.length <= b.length && a.every((x, i) => x === b[i]);

// ---- no aparelho: id → { d, versao, base, mandou, falta }. `base` = as respostas que se sabe que estão na conta; `falta` = há o que enviar.
/** Até a versão 8 cada id guardava a partida solta: ela passa a valer como uma que ainda falta enviar. */
const mapa = () => Object.fromEntries(Object.entries(le(chave()) || {}).map(([id, a]) => [id, a.d ? a : { d: a, versao: null, base: [], falta: true }]));
function grava(m) {
  const poe = () => localStorage.setItem(chave(), JSON.stringify(m));
  try { poe(); } catch { for (const [id, a] of Object.entries(m)) if (!a.falta && a.versao && a.d.fim) delete m[id]; poe(); } // sem espaço: as terminadas já enviadas estão na conta
}
function muda(id, x) { const m = mapa(); if (m[id]) { Object.assign(m[id], x); grava(m); } }
const vivas = m => Object.values(m).map(a => a.d).filter(d => !d.apagada).sort((a, b) => b.mexido - a.mexido);
export const todas = () => vivas(mapa());
export const uma = id => { const d = mapa()[id]?.d; return d?.apagada ? undefined : d; };

let situacao = '', ouvinte = () => {}, trocou = () => {}, relogio = 0, indo = null, conta = 0; const enviadas = new Map();
/** `f(situacao)`: 'enviando', 'conta' ou 'aparelho'. `g(id)`: a partida mudou em outro aparelho, e vale a de lá. */
export function ouve(f, g) { ouvinte = f; trocou = g; }
export const agora = () => situacao;
function diz(s) { if (s !== situacao) { situacao = s; ouvinte(s); } }

/** Guarda no aparelho na hora e manda para a conta logo depois. */
export function salva(p) { guardaE({ ...p, mexido: Date.now() }, p.fim ? 0 : 1500); }
/** Some daqui na hora; na conta fica só uma marca, para sumir também dos outros aparelhos. */
export function apaga(id) { const m = mapa(); if (!m[id]) return; if (!naConta()) { delete m[id]; return grava(m); } guardaE({ id, respostas: [], apagada: true, mexido: Date.now() }, 0); }
function guardaE(d, espera) {
  const m = mapa(); m[d.id] = { ...(m[d.id] || { versao: null, base: [] }), d: structuredClone(d), falta: true }; grava(m);
  if (!naConta()) return diz('aparelho'); diz('enviando'); clearTimeout(relogio); relogio = setTimeout(envia, espera);
}
/** Manda tudo o que falta. Uma falha não perde nada: fica no aparelho e vai na próxima. Uma partida recusada não segura as outras. */
export function envia() {
  clearTimeout(relogio); if (!naConta()) return Promise.resolve();
  return indo ??= (async () => {
    await null; const ruins = new Set(); // sem esta espera, com nada a enviar, `indo` seria limpo antes de ser preenchido
    try {
      for (let n = 0; n < 400; n++) { const id = Object.entries(mapa()).find(([id, a]) => a.falta && !ruins.has(id))?.[0]; if (!id) break; try { await manda(id); } catch (e) { if (![400, 403].includes(e.cod)) throw e; console.warn('partida recusada', id, e.message); ruins.add(id); } }
      diz(ruins.size ? 'aparelho' : 'conta');
    } catch (e) { console.warn('partidas', e.message); diz('aparelho'); } finally { indo = null; }
  })();
}
/** O que vale quando a partida mudou na conta desde a última leitura deste aparelho. Lista menor que a base = alguém voltou atrás, e isso vale. */
export function junta(base, minhas, delas, mandou = null) { return iguais(delas, base) || (mandou && iguais(delas, mandou)) || (comeca(base, delas) && comeca(delas, minhas)) ? 'minhas' : 'delas'; }
/** Apagar é um pedido claro: vale a marca mais recente. No resto, decide a lista de respostas. */
const vale = (a, dela) => a.d.apagada ? 'minhas' : dela.apagada ? (a.d.mexido > dela.mexido ? 'minhas' : 'delas') : junta(a.base, a.d.respostas, dela.respostas, a.mandou);
async function manda(id, n = 0) {
  const a = mapa()[id], d = a.d, texto = JSON.stringify(d); let versao;
  if (!n) muda(id, { mandou: d.respostas });
  try { versao = await Conta.gravaDoc(`${COL}/${id}`, { login: S.login, estado: d.apagada ? 'apagada' : d.fim ? 'fim' : 'jogando', ts: d.mexido, json: texto }, a.versao || null); }
  catch (e) {
    if (e.cod !== 409 || n > 3) throw e;
    const x = await Conta.leDoc(`${COL}/${id}`); if (!x) { muda(id, { versao: null }); return manda(id, n + 1); }
    const dela = JSON.parse(x.json); if (vale(mapa()[id], dela) === 'minhas') { muda(id, { versao: x.versao, base: dela.respostas }); return manda(id, n + 1); }
    enviadas.set(id, ++conta); muda(id, { d: dela, versao: x.versao, base: dela.respostas, mandou: null, falta: false }); return trocou(id);
  }
  enviadas.set(id, ++conta); muda(id, { versao, base: d.respostas, mandou: null, falta: JSON.stringify(mapa()[id].d) !== texto });
}
/** Lê as partidas da conta e junta com as daqui. Sem conexão, dá erro, e as do aparelho continuam valendo. */
export async function lista() {
  if (!naConta()) return todas();
  await indo; const desde = conta, l = await Conta.consulta(COL, 'login', S.login), m = mapa(), na = new Set(l.map(x => x.id)), nova = id => (enviadas.get(id) ?? 0) > desde, mudou = []; // `nova`: gravada daqui durante a leitura, que por isso já está velha
  for (const x of l) {
    if (nova(x.id)) continue; const a = m[x.id], d = JSON.parse(x.json);
    if (a?.falta && vale(a, d) === 'minhas') { Object.assign(a, { versao: x.versao, base: d.respostas }); continue; }
    if (a && !iguais(a.d.respostas, d.respostas) || (a && d.apagada && !a.d.apagada)) mudou.push(x.id); m[x.id] = { d, versao: x.versao, base: d.respostas, mandou: null, falta: false };
  }
  for (const [id, a] of Object.entries(m)) if (!na.has(id) && a.versao && !a.falta && !nova(id)) delete m[id];
  grava(m); mudou.forEach(id => trocou(id)); if (Object.values(m).some(a => a.falta)) envia(); else diz('conta'); return vivas(m);
}

globalThis.addEventListener?.('online', () => { if (situacao === 'aparelho') envia(); });
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden && situacao === 'enviando') envia(); });
