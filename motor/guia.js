// O conselheiro da campanha: qual é o próximo passo e por quê. Usa só o que está à vista. Jogando sozinho, também mede o ritmo.
import { valorC } from './guia-m4.js';
import { ZONAS } from './mapa.js';
import { U, abastece, passos } from './regua.js';
import { viagens, plural } from './voo.js';
import { conselhoCore } from './guia-core.js';

const face = (P, id) => P.carta.get(id), tipo = (P, id) => face(P, id).tipo, AFETA = ['thruster', 'robonaut', 'refinery'];
/** As viagens de um navio imaginário que sai de LEO com `t` tanques. */
export function voaria(P, faces, t, x = {}) { const seco = Math.max(1, faces.reduce((a, f) => a + f.massa, 0)) * U, im = P.imagina(faces); return viagens(P.M, im.motores, { no: P.porto, wet: abastece(seco, t).wet, seco, cor: 'agua' }, P.ctx, im.regras, { maxTurnos: 7, ...x }); }
/** Quantos tanques levar até `no`: uma linha por carga que melhora a anterior. */
export function cargas(P, faces, no, max = 24, prazo = 2500) { const fim = performance.now() + prazo, l = [], seco = Math.max(1, faces.reduce((a, f) => a + f.massa, 0)); for (let t = 0; t <= Math.min(max, 32 - seco); t += t < 8 ? 1 : 2) { if (performance.now() > fim) break; const r = voaria(P, faces, t, { alvo: no }).para(no); if (r && (!l.length || r.turnos < l.at(-1).turnos || r.perigos < l.at(-1).perigos)) l.push({ t, ...r }); } return l; }
/** O valor de um site para quem chega com estas cartas, e as razões. */
export function valor(P, no, faces) {
  if (P.config.jogo === 'core') return valorCore(P, no, faces);
  const s = P.M.nos[no].site, z = P.M.nos[no].z, isru = P.isruDe(faces), ag = P.agua(no), tem = t => faces.some(f => f.tipo === t), crew = faces.some(f => f.humano), pq = []; let v = 0;
  if (crew && P.glorias.has(z) && P.gloriaNaCrew === undefined) { v += P.dados.rfg.glorias[z]; pq.push(`tem a glória de ${ZONAS[z]}`); }
  if (P.claims.has(no) ? !P.fabricas.has(no) : !P.busted.has(no) && isru <= ag) {
    const p = P.claims.has(no) ? 1 : Math.min(1, s.tam / 6), vale = 1 + [8, 5, 4][[...P.fabricas.keys()].filter(n => P.M.nos[n].site.tipo === s.tipo).length] || 5;
    if (tem('robonaut') && tem('refinery')) { v += p * vale + (P.config.cenario === 'marte' && s.nome.startsWith('Mars') ? 2 : 0); pq.push(`${Math.round(p * 100)}% de chance de Claim; a fábrica valeria ${vale} VP`); } else if (P.config.cenario === 'marte') { v += p; pq.push(`${Math.round(p * 100)}% de chance de Claim`); }
  }
  if (isru <= ag) pq.push(`dá para reabastecer: ${plural(1 + ag - isru, 'tanque', 'tanques')} por ano`); else if (v) { v -= 1.5; pq.push('sem reabastecer lá: leve a água da volta'); }
  return { v, pq };
}
/** O mesmo para o Core: fábrica com Claim, mais a colônia e a glória que a Crew deixa ali. */
function valorCore(P, no, faces) {
  const s = P.M.nos[no].site, z = P.M.nos[no].z, isru = P.isruDe(faces), ag = P.agua(no), tem = t => faces.some(f => f.tipo === t), crew = faces.some(f => f.humano && f.tipo !== 'contrato'), pq = []; let v = 0; if (s.nome === 'Kreutz Sungrazer') return { v: 0, pq };
  if (crew && P.glorias.has(z) && P.gloriaNaCrew === undefined) { v += 1; pq.push(`a glória de ${ZONAS[z]}: 1 VP, ou ${P.dados.rfg.glorias[z]} se voltar a LEO`); }
  if (P.claims.has(no) ? !P.fabricas.has(no) : !P.busted.has(no) && isru <= ag) {
    const p = P.claims.has(no) ? 1 : P.chance(no, no).certo ? 1 : Math.min(1, s.tam / 6), n = [...P.fabricas.keys()].filter(x => P.M.nos[x].site.tipo === s.tipo).length, col = crew ? 1 + (s.sub ? 2 : 0) + (s.bio ? 1 : 0) : 0, vale = 1 + ([8, 5, 4][n] ?? 4);
    if (tem('robonaut') && tem('refinery')) { v += p * (1 + vale + col); pq.push(`${Math.round(p * 100)}% de chance de Claim; com fábrica${col ? ' e colônia' : ''}, ${1 + vale + col} VP`); } else { v += p; pq.push(`${Math.round(p * 100)}% de chance de Claim: 1 VP`); }
  }
  const ct = P.contrato && valorC(P, no, faces); if (ct) { v += ct.v; pq.push(ct.pq); }
  if (isru <= ag) pq.push(`dá para reabastecer: ${plural(1 + ag - isru, 'tanque', 'tanques')} por ano`); return { v, pq };
}
const nota = (x, r) => x.v - r.turnos * .55 - (r.perigos + (r.rad || 0)) * 1.3;
/** Os melhores destinos para um navio que sai de LEO, com o dinheiro que há. */
export function missoes(P, faces, verba, n = 5) {
  const seco = faces.reduce((a, f) => a + f.massa, 0), m = new Map(); for (const t of [2, 4, 6, 8, 11, 15]) { if (t > verba || seco + t > 32) break; const V = voaria(P, faces, t); for (const no of V.todos()) { if (!P.M.nos[no].site) continue; const x = valor(P, no, faces); if (x.v <= 0) continue; const r = V.resumo(no), q = nota(x, r) - t * .12; if (!m.has(no) || m.get(no).q < q) m.set(no, { no, t, ...r, ...x, q }); } }
  return [...m.values()].sort((a, b) => b.q - a.q).slice(0, n);
}
const forca = f => { const t = f.tri, c = t.c[0] / t.c[1]; return Math.min(t.t + (t.solar ? -.5 : 0), 5) * 1.5 - c * 1.8 - f.massa * .9 + (t.ab ? .4 : 0) + (t.cor === 'terra' ? -3 : 0) - (t.t < 1 ? 3 : 0); };
const nota1 = (P, c) => { const f = c.f; return c.tipo === 'thruster' ? forca(f) : c.tipo === 'robonaut' ? 8 - f.plat.isru * 2 - f.massa : 6 - f.massa; };
/** O conselho: { i, t, pq } — a opção, o que é e por quê. */
export function conselho(P) {
  if (P.config.jogo === 'core') return conselhoCore(P, { voaria, valor, nota });
  const o = P.pedido.opcoes, i = f => o.findIndex(typeof f === 'string' ? x => x.k === f : f), diz = (j, t, ...pq) => j >= 0 ? { i: j, t, pq } : null, f = P.p.foguete, k = P.pedido.k, M = P.M;
  const mem = P._guia ??= {};
  if (k === 'perigo') { const j = i('finao'), carga = f.cartas.length; return j >= 0 && (carga > 1 || P.aquas >= 8) ? diz(j, `Pague o FINAO (${P.finao} Aquas)`, `No dado, 1 em 6 perde o foguete inteiro: ${plural(carga, 'carta', 'cartas')} e anos de viagem.`) : diz(i('rolar'), 'Role o dado', j < 0 ? 'Você não tem Aquas para o FINAO.' : 'Há pouco a perder.'); }
  if (k === 'boost' && !mem.boost) return null;
  if (k === 'boost') { const falta = o.findIndex(x => x.k === 'boost' && !x.sim && (mem.boost || []).includes(x.id)), sobra = o.findIndex(x => x.k === 'boost' && x.sim && !(mem.boost || []).includes(x.id)); return diz(sobra, 'Tire esta carta', 'Ela não faz parte do plano.') || diz(falta, `Ponha ${o[falta] && face(P, o[falta].id).f.nome}`, 'Faz parte do foguete planejado.') || diz(i('pronto'), 'Lance', 'O plano está completo.') || diz(i('desiste'), 'Cancele', 'Falta dinheiro.'); }
  if (k === 'guardar') return diz(i(x => x.d === 'tanque'), 'Guarde no tanque do foguete', 'Ali a água já serve de combustível.') || diz(0, o[0].texto, 'É o stack que já está aqui.');
  if (k === 'alvos') return diz(i(x => x.k === 'alvo' && !x.sim), 'Inclua mais um site', 'O raygun prospecta todos numa só operação: não há por que deixar um de fora.') || diz(i('pronto'), 'Prospecte', 'Todos os sites estão incluídos.');
  if (k === 'tirar') return diz(0, 'Tire esta', 'É uma Claim sem fábrica.');
  if (k === 'mover') { const g = mem.rota?.[0]; if (g) { const j = i(x => x.k === 'passo' && x.rota === g.rota && x.para === g.no); if (j >= 0) { mem.rota = mem.rota.slice(1); return diz(j, `Siga para ${P.nome(g.no)}`, 'É o caminho do plano.'); } mem.rota = null; } else if (mem.rota) { mem.rota = null; const j = i('parar'); if (j >= 0) return diz(j, 'Pare aqui', 'O plano deste ano termina aqui. No ano que vem os burns voltam.'); } const V = mem.alvo != null && viagens(M, P.motores(), P.ligavel, P.ctx, P.regras, { alvo: mem.alvo, agora: P.estado() }).para(mem.alvo), p = V?.passos[0]; return (p?.turno === 1 && diz(i(x => x.rota === p.rota && x.para === p.no), `Siga para ${P.nome(p.no)}`, 'É o caminho do plano.')) || diz(i('parar'), 'Pare aqui', 'No ano que vem os burns voltam.') || diz(0, o[0].texto, 'Num lander burn não se para.'); }
  // ---- o ano
  const fim = (...pq) => diz(i('fim'), 'Encerre o ano', ...pq), gl = i('gloria'); if (gl >= 0) return diz(gl, o[gl].texto, 'Pegar é ação livre: 1 VP já, e mais se a Crew voltar a LEO.');
  const col = i('colonia'); if (col >= 0 && P.config.cenario === 'marte' && P.cen.fixo - P.ano < 4) return diz(col, o[col].texto, 'Não há tempo de voltar. A colônia vale VP, e a Crew reaparece em LEO.');
  const ind = i('industrializar'); if (ind >= 0) return diz(ind, o[ind].texto, 'A fábrica é o que mais vale: 1 VP mais o preço da letra dela.');
  const campo = f && f.no !== M.leo, pr = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'prospectar'); if (pr.length) { const m = pr.map(([x, j]) => [x.raio ? 1 - x.alvos.reduce((a, n) => a * (1 - P.chance(n, x.no, true).p), 1) : P.chance(x.no, x.no).p, j, x]).sort((a, b) => b[0] - a[0])[0]; const util = m[2].raio ? m[2].alvos : [m[2].no]; if (m[0] >= .15 && (!mem.alvo || util.includes(mem.alvo) || m[0] > .6 || !f)) return diz(m[1], o[m[1]].texto, `Chance de sucesso: ${Math.round(m[0] * 100)}%. Sem Claim não há fábrica.`); }
  const liga1 = p => { const q = p.passos[0], j = i(x => x.k === 'motor' && x.id === q.m.id && x.ab === q.m.ab); if (!P.motor || P.motor.id !== q.m.id || P.motor.ab !== q.m.ab) return diz(j, `Ligue ${q.m.nome}${q.m.ab ? ' com afterburn' : ''}`, 'É o motor deste trecho do plano.'); mem.rota = p.passos.filter(x => x.turno === 1).slice(1); return diz(i(x => x.k === 'passo' && x.rota === q.rota && x.para === q.no), `Voe rumo a ${P.nome(mem.alvo)}`, `Chega em ${plural(p.turnos, 'ano', 'anos')}, contando este.`); };
  if (campo) {
    const faces = f.cartas.map(c => ({ ...P.face(c), id: c.id, tipo: tipo(P, c.id) })), volta = P.gloriaNaCrew !== undefined || !(faces.some(x => x.tipo === 'robonaut') && faces.some(x => x.tipo === 'refinery')), crew = faces.some(x => x.humano), dono = P.claims.has(f.no) && !P.fabricas.has(f.no) && faces.some(x => x.tipo === 'robonaut') && faces.some(x => x.tipo === 'refinery');
    if (dono) return fim('No ano que vem você constrói a fábrica: prospectar e industrializar são duas operações.');
    const agua = i('refino') >= 0 && o[i('refino')].no === f.no ? i('refino') : i(x => x.k === 'isru' && x.no === f.no);
    if (!P.moveu && f.cartas.length) {
      const V = viagens(M, P.motores(), P.ligavel, P.ctx, P.regras, { maxTurnos: 9 }); let alvo = null, r = null, pq = [];
      const so = l => l.sort((a, b) => b.q - a.q), bons = so(V.todos().filter(n => n !== f.no && M.nos[n].site).map(n => { const x = valor(P, n, faces), y = V.resumo(n); return { n, x, y, q: nota(x, y) }; }).filter(a => a.x.v > .5 && P.ano + a.y.turnos <= P.cen.max)); if (volta && (P.gloriaNaCrew !== undefined || !bons.length || bons[0].q < -1)) { r = V.resumo(M.leo); if (r) { alvo = M.leo; pq = [P.gloriaNaCrew !== undefined ? `Em LEO a glória passa a valer ${P.dados.rfg.glorias[P.gloriaNaCrew]} VP.` : 'A missão acabou: em LEO o foguete pode ser remontado.']; } }
      if (!r) { const l = bons; if (l.length && !(P.gloriaNaCrew !== undefined && agua >= 0)) { alvo = l[0].n; r = l[0].y; pq = l[0].x.pq; } }
      if (r && agua >= 0 && (r.turnos > 5 && P.passosTanque < 14)) r = null;
      if (r) { mem.alvo = alvo; if (agua >= 0 && f.wet < 14 * U && o[agua].n >= 3) { const a = diz(agua, o[agua].texto, 'A operação do ano está livre: abasteça antes de sair.'); if (a) return a; } const a = liga1(V.para(alvo)); if (a) { a.pq.push(...pq); return a; } }
    }
    if (agua >= 0) return diz(agua, o[agua].texto, 'Falta combustível para o próximo trecho.');
    if (P.moveu || P.operou) return dinheiro(P, i, diz, mem) || fim('Nada mais a fazer este ano.');
    mem.preso = (mem.preso || 0) + 1; return dinheiro(P, i, diz, mem) || fim('Sem combustível por perto.');
  }
  // ---- em LEO: montar o próximo foguete
  const emLeo = new Set([...P.p.leo.cartas, ...(f ? f.cartas : [])].map(c => c.id)), bon = id => (emLeo.has(id) ? 3 : 0) - (P._guia.ruins?.has(id) ? 9 : 0), dispo = [...P.mao, ...emLeo].filter(id => id !== P.crew.id), melhor = t => dispo.filter(id => tipo(P, id) === t).sort((a, b) => nota1(P, face(P, b)) + bon(b) - nota1(P, face(P, a)) - bon(a))[0], quero = { thruster: melhor('thruster'), robonaut: melhor('robonaut'), refinery: melhor('refinery') };
  mem.quero = Object.values(quero).filter(Boolean); const ruins = mem.ruins ??= new Set(), falta = AFETA.filter(t => !quero[t] || (t === 'thruster' && nota1(P, face(P, quero[t])) < -2)), crewAqui = P.crewEm() === 'leo' || P.crewEm() === 'foguete' && !campo;
  const resta = P.cen.max - P.ano;
  if (!falta.length || (resta < 12 && quero.thruster)) {
    const ladoDe = id => emLeo.has(id) ? P.ladoDe(id) : 'f', usa = resta < 8 ? [quero.thruster] : mem.quero, faces = [...usa.map(id => ({ ...face(P, id)[ladoDe(id)], id, tipo: tipo(P, id) })), ...(crewAqui ? [{ ...P.crew[P.crew.lado], id: P.crew.id, tipo: 'crew' }] : [])], sobe = usa.filter(id => !emLeo.has(id)), custo = sobe.reduce((a, id) => a + face(P, id).f.massa, 0);
    const chave = [...usa, P.powersat, P.glorias.size, P.fabricas.size, P.busted.size, crewAqui].join(); if (mem.chave !== chave) { mem.chave = chave; mem.m = missoes(P, faces, 15)[0]; }
    const m = mem.m; if (!m && !falta.length) { ruins.add(quero.thruster); if (quero.robonaut && face(P, quero.robonaut).f.plat.isru > 2) ruins.add(quero.robonaut); falta.push('thruster'); } if (m && m.turnos <= resta) {
      const total = custo + m.t + (m.perigos ? P.finao * Math.min(1, m.perigos) : 0), junto = P.aquas >= total || (!custo && f && P.aquas >= m.t);
      const plano = `Plano: ${P.nome(m.no)}, com ${plural(m.t, 'tanque', 'tanques')}, em ${plural(m.turnos, 'ano', 'anos')}. ${m.pq.join('; ')}.`; mem.alvo = m.no;
      if (sobe.length && P.aquas >= total - 2 && !P.operou) { mem.boost = sobe; return diz(i('boost'), `Lance ${sobe.map(id => face(P, id).f.nome).join(', ')}`, plano, `O lançamento custa ${custo} Aquas, a massa das cartas.`); }
      if (!sobe.length && (junto || f && P.passosTanque > 4 && !P.moveu)) {
        const fora = P.p.leo.cartas.find(c => faces.some(x => x.id === c.id)); if (fora) return diz(i(x => x.k === 'carta' && x.id === fora.id && x.para === 'foguete'), `Passe ${P.face(fora).nome} para o Foguete`, plano);
        const peso = f.cartas.find(c => !faces.some(x => x.id === c.id)); if (peso) return diz(i(x => x.k === 'carta' && x.id === peso.id && x.para === 'leo'), `Deixe ${P.face(peso).nome} em LEO`, 'Peso sem uso custa combustível.');
        const ja = Math.round((f.wet - P.seco) / U), mais = Math.min(m.t - ja, P.aquas); if (mais > 0) { const j = i(x => x.k === 'encher' && x.de === 'leo' && x.n === mais); if (j >= 0) return diz(j, `Abasteça ${plural(mais, 'tanque', 'tanques')}`, plano); }
        if (!P.moveu) { const p = viagens(M, P.motores(), P.ligavel, P.ctx, P.regras, { alvo: m.no }).para(m.no); if (p) { const a = liga1(p); if (a) { a.pq.push(...m.pq); return a; } } }
      }
      const d = dinheiro(P, i, diz, mem); if (d) { d.pq.push(`${plano} Você precisa de ${total} Aquas e tem ${P.aquas}.`); return d; }
    }
  }
  if (falta.length && P.mao.length < 4) { const t = falta[0], j = i(x => x.k === 'pesquisar' && x.tipo === t); if (j >= 0) return diz(j, `Pesquise ${face(P, o[j].id).f.nome}`, `Falta ${{ thruster: 'um bom thruster, para voar', robonaut: 'um robonaut, para prospectar e construir', refinery: 'uma refinery, para construir' }[t]}.`, 'Sozinho, o leilão sai de graça, e a carta vale 3 Aquas na venda.'); }
  return dinheiro(P, i, diz, mem) || fim(P.operou ? 'A operação do ano já foi.' : 'Nada melhor a fazer.');
}
/** Ganhar dinheiro: vender o que sobra, ou pesquisar para vender depois. */
function dinheiro(P, i, diz, mem) {
  if (P.operou) return null; const o = P.pedido.opcoes, usa = mem.quero || [], preta = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'vender' && x.leo && !usa.includes(x.id)).sort((a, b) => b[0].v - a[0].v)[0]; if (preta) return diz(preta[1], preta[0].texto, 'Produto do espaço vale muito mais que uma patente.');
  const sobra = P.mao.filter(id => !usa.includes(id)); if (sobra.length) { const id = sobra.sort((a, b) => nota1(P, face(P, a)) - nota1(P, face(P, b)))[0], j = i(x => x.k === 'vender' && x.id === id); if (j >= 0) return diz(j, o[j].texto, 'Você tem carta melhor deste tipo. Vender rende 3; o Income, só 1.'); }
  const ganho = x => { const q = usa.find(id => tipo(P, id) === x.tipo); return nota1(P, face(P, x.id)) - (q ? nota1(P, face(P, q)) - (mem.ruins?.has(q) ? 9 : 0) : -5); }, l = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'pesquisar').sort((a, b) => ganho(b[0]) - ganho(a[0]))[0]; if (l && P.mao.length < 4) return diz(l[1], `Pesquise ${face(P, l[0].id).f.nome}`, 'Pesquisar é de graça, e depois você vende a pior carta por 3 Aquas: rende mais que o Income.');
  return diz(i('renda'), 'Income: receba 1 Aqua', 'Sem carta para vender, é o que resta.');
}
