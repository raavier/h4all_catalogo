#!/usr/bin/env node
// Lê uma partida do Foguete 4 All pelo ID dela, refaz com o motor daqui e conta tudo: o que aconteceu e como está agora.
//   node ferramentas/partidas.mjs                 as partidas mais recentes
//   node ferramentas/partidas.mjs <id>            como está agora: recursos, naves, cartas, pontos, opções e o que não dá, com o porquê
//   node ferramentas/partidas.mjs <id> diario     tudo o que aconteceu, com cada escolha feita
// No lugar do ID serve o endereço inteiro (https://foguete-4-all.web.app/#p/<id>).
// Só lê, com a conta do robô de ajuda (a mesma do Cavaleiro Mago; ver mk_catalogo/ferramentas/bugs.mjs). Mostra só o que quem joga também vê: nada de cartas por sair.
import { readFileSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
import { criaCore } from '../motor/modulos.js'; import { Campanha, PILHAS } from '../motor/campanha.js'; import { Diamonds } from '../motor/diamonds.js';
const raiz = fileURLToPath(new URL('..', import.meta.url)), COFRE = process.env.MK_ROBO ?? join(homedir(), '.config/mk_catalogo/robo.json');
const limpa = (s, n = 400) => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').slice(0, n), quando = t => new Date(t).toLocaleString('pt-BR');
/** O ID, escrito sozinho ou dentro do endereço da partida. */
export function idDe(x) { const id = /(?:#p\/|^)([a-z0-9]{4,20})\/?$/.exec(String(x ?? '').trim())?.[1]; if (!id) throw new Error('Diga o ID da partida, ou cole o endereço dela.'); return id; }
export const cria = (D, config, respostas = []) => config.jogo === 'core' ? criaCore(D, config, respostas) : config.jogo === 'rfg' ? new Campanha(D, config, respostas) : new Diamonds(D, config, respostas);
/** Refaz escolha por escolha. Devolve { P, linhas, erro, n }: `linhas` traz o diário com as escolhas no meio. */
export function refaz(D, d) {
  let P = null, erro = null, n = 0, lido = 0; const linhas = [], le = () => { for (; lido < P.log.length; lido++) linhas.push(`${P.log[lido].k === 'turno' ? '\n== ' : '   '}${P.log[lido].t}`); };
  try { P = cria(D, d.config); le(); for (const r of d.respostas) { linhas.push(` → ${P.pedido.opcoes[r]?.texto ?? `opção ${r}`}`); P.responder(r); n++; le(); } } catch (e) { erro = e; }
  return { P, linhas, erro, n };
}
const lista = (t, l) => l.length ? [`\n${t}`, ...l.map(x => `  - ${x}`)] : [];
/** Como a partida está agora, em linhas de texto. */
export function situacao(P) {
  const l = [], c = P.config, q = P.pedido, v = P.placar(), sd = !['core', 'rfg'].includes(c.jogo);
  if (sd) l.push(`Space Diamonds, ${c.modo}, turno ${P.turno}, em ${P.nome?.(P.no) ?? P.no}`, `Pontos agora: ${v.total}`);
  else {
    const nome = n => P.nome(n), carta = x => { const f = P.face(x); return `${f.nome} (${P.carta.get(x.id).tipo}, massa ${f.massa}${x.lado && x.lado !== 'f' ? `, lado ${x.lado}` : ''}${x.peso === 'p' ? ', pesado' : ''})`; };
    l.push(`${P.cen.nome}${c.jogo === 'core' ? `, Core${c.modulos?.length ? ` com Módulos ${c.modulos.join(', ')}` : ' sem módulos'}${c.futuros ? ' e Futures' : ''}` : ', Race for Glory'}`, `Ano ${P.ano} de ${P.cen.max}${P.season ? `, season ${P.season}` : ''}, ${P.discos} discos. ${P.aquas} Aquas. ${v.total} VP.`, `Crew: ${P.crew[c.crew[1]]?.nome ?? c.crew.join(' ')}`);
    if (P.reuniao) l.push(`Próxima reunião do conselho: fim do ano ${P.reuniao.ano}, ${P.reuniao.futuro ? 'cobra a missão final' : `cobra ${P.reuniao.kpi} VP; conta hoje ${P.vpConselho}`}`);
    if (P.monetizado) l.push(`Isobank: ${P.cofre} no cofre, ${P.isototal} ao todo`); if (P.lei) l.push(`Lei ativa: ${P.lei}`); if (P.contrato) l.push(`Contrato em curso: ${P.carta.get(P.contrato.id).f.nome}, prazo ano ${P.contrato.fim}`);
    l.push(...lista(`Mão (${P.mao.length})`, P.mao.map(id => carta({ id, lado: 'f' }))));
    for (const [k, s] of Object.entries(P.p)) if (s) l.push(...[`\n${PILHAS[k] ?? k}, em ${nome(s.no)}${s.wet != null ? `: Wet Mass ${s.wet / P.U || s.wet}` : ''}${k === 'leo' ? '' : `${s.ft ? `, ${s.ft} tanques de água` : ''}`}${s.iso ? `, ${s.iso} de isótopo` : ''}${s.glitch ? ', com GLITCH' : ''}`, ...s.cartas.map(x => `  - ${carta(x)}`)]);
    l.push(...lista('Claims', [...P.claims].map(nome)), ...lista('Fábricas', [...P.fabricas.keys()].map(n => `${nome(n)} (tipo ${P.M.nos[n].site.tipo})${P.colonias.has(n) ? ', com colônia' : ''}`)), ...lista('Busted', [...P.busted].map(nome)));
    l.push(...lista('Cartas de cima dos baralhos', (P.tipos ?? []).filter(t => P.baralhos[t]?.[0]).map(t => `${t}: ${P.carta.get(P.baralhos[t][0]).f.nome}`)), ...lista('Pontos', v.l.filter(x => x.vp).map(x => `${x.nome}: ${x.vp}`)));
  }
  if (P.fim) return [...l, `\nA partida acabou: ${v.total} VP.`];
  return [...l, `\nAGORA: ${q.texto}`, ...q.opcoes.map((o, i) => `  ${i}. ${o.texto}`), ...lista('Não dá, e por quê', (q.nao ?? []).map(o => `${o.texto}: ${o.motivo}${o.regra ? ` (${o.regra})` : ''}`))];
}
// ---------- a conta ----------
async function conta() {
  const [, projeto, chave] = /projeto:'([^']*)',chave:'([^']*)'/.exec(readFileSync(join(raiz, 'conta.js'), 'utf8')), DOCS = `https://firestore.googleapis.com/v1/projects/${projeto}/databases/(default)/documents`;
  const pede = async (u, b, t) => { const r = await fetch(u, { method: b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: b && JSON.stringify(b) }), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status === 404 ? 'Não achei essa partida na conta. Ela já foi enviada?' : `${r.status} ${d.error?.message ?? ''}`); return d; };
  const solta = x => ({ id: x.name.split('/').pop(), ...Object.fromEntries(Object.entries(x.fields ?? {}).map(([k, v]) => [k, 'integerValue' in v ? +v.integerValue : v.stringValue])) });
  const passe = (await pede(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${chave}`, { ...JSON.parse(readFileSync(COFRE, 'utf8')), returnSecureToken: true })).idToken;
  return { uma: async id => solta(await pede(`${DOCS}/f4_partidas/${id}`, null, passe)), todas: async () => { const l = []; let p = ''; do { const d = await pede(`${DOCS}/f4_partidas?pageSize=300&mask.fieldPaths=login&mask.fieldPaths=estado&mask.fieldPaths=ts${p && `&pageToken=${encodeURIComponent(p)}`}`, null, passe); l.push(...(d.documents ?? []).map(solta)); p = d.nextPageToken ?? ''; } while (p); return l; } };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) try {
  const [qual, como] = process.argv.slice(2), id = qual && idDe(qual), N = await conta();
  if (!id) { const l = (await N.todas()).filter(x => x.estado !== 'apagada').sort((a, b) => b.ts - a.ts).slice(0, 20); console.log(l.map(x => `${x.id}  ${limpa(x.login, 20)}  ${x.estado}  ${quando(x.ts)}`).join('\n') || 'Nenhuma partida na conta.'); }
  else {
    const x = await N.uma(id), d = JSON.parse(x.json), D = JSON.parse(readFileSync(process.env.F4_DADOS ?? join(raiz, '../h4all_catalogo_dados/catalogo.json'), 'utf8')); console.log(`Partida ${id}, de ${limpa(x.login, 20)}, ${x.estado}, última jogada em ${quando(x.ts)}, ${d.respostas.length} escolhas\n`);
    if (x.estado === 'apagada') console.log('Ela foi apagada por quem jogava.');
    else { const { P, linhas, erro, n } = refaz(D, d); if (erro) console.log(`O motor daqui para na escolha ${n}: ${erro.stack.split('\n').slice(0, 4).join('\n')}\n`); if (P) console.log((como === 'diario' ? linhas : [...situacao(P), '\nÚLTIMOS ACONTECIMENTOS', ...linhas.slice(-14)]).join('\n')); }
  }
} catch (e) { console.error(e.message); process.exitCode = 1; }
