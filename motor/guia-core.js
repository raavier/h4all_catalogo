// O conselheiro do Core: monta o foguete com os suportes, junta dinheiro, voa, constrói e recomeça. Usa só o que está à vista.
import { U } from './regua.js';
import { viagens, plural } from './voo.js';
import { cadeias, motores } from './cadeia.js';
import { mesmoMotor } from './campanha.js';
import { kpi } from './regua-ceo.js';
import { conselhoF } from './guia-f.js';
import { conselhoM1, emMovimento, levaria } from './guia-m1.js';
import { conselhoM2, perguntaM2, bernalVoando, planoCasa } from './guia-m2.js';
import { perguntaM4, conselhoM4, cargaC } from './guia-m4.js';
import { perguntaX, conselhoX } from './guia-x.js';

const NOME = { thruster: 'thruster', robonaut: 'robonaut', refinery: 'refinery', reactor: 'reator', generator: 'gerador', radiator: 'radiador', gw: 'GW Thruster', freighter: 'Freighter', bernal: 'Bernal', colonist: 'Colonist' }, soma = (l, f) => l.reduce((a, x) => a + f(x), 0), une = (...l) => [...new Set(l.flat())];
const faceDe = (P, x) => ({ ...P.face(x), id: x.id, tipo: P.carta.get(x.id).tipo });
/** Os foguetes possíveis com as cartas de `l`, do melhor para o pior pela conta rápida. Cada um: { ids, faces, massa, h }. */
export function foguetes(P, l, crew = true, n = 5) {
  const cs = l.filter(x => x.id !== P.crew.id).flatMap(x => P.carta.get(x.id).tipo === 'radiator' && x.onde === 'mao' ? [{ ...x, peso: 'l' }, { ...x, peso: 'p' }] : [x]), de = t => cs.filter(x => P.carta.get(x.id).tipo === t), cr = { id: P.crew.id, lado: P.crew.lado }, base = cs.filter(x => P.carta.get(x.id).tipo !== 'radiator').map(x => ({ id: x.id, f: P.face(x), x })), todos = crew ? [...base, { id: cr.id, f: P.face(cr), x: cr }] : base, ctx = { zona: 2, push: P.powersat };
  const cad = (id, k) => cadeias(base, id, { ...ctx, semFrio: true, veta: k === 'rf' ? y => y.f.semIndustria : null }).sort((a, b) => soma(a.sup, s => P.face(base.find(y => y.id === s).x).massa) - soma(b.sup, s => P.face(base.find(y => y.id === s).x).massa)).slice(0, 5), mem = new Map(), cadeia = (id, k) => { const q = id + k; if (!mem.has(q)) mem.set(q, id === cr.id ? [{ sup: [], calor: 0 }] : cad(id, k)); return mem.get(q); };
  const rads = de('radiator').filter(x => !P.face(x).pede).map(x => ({ x, f: P.face(x) })), frioPara = q => { if (!q) return []; let m = null; const ve = l => { if (soma(l, r => r.f.frio) >= q && new Set(l.map(r => r.x.id)).size === l.length) { const p = soma(l, r => r.f.massa); if (!m || p < m.p) m = { p, l }; } }; for (const a of rads) { ve([a]); for (const b of rads) { if (b !== a) ve([a, b]); } } return m?.l.map(r => r.x) ?? null; }, out = new Map();
  for (const t of todos.filter(y => y.f.tri)) for (const rb of de('robonaut')) for (const rf of de('refinery')) for (const a of cadeia(t.id, 't')) for (const b of cadeia(rb.id, 'rb')) for (const c of cadeia(rf.id, 'rf')) {
    const ids = une([t.id, rb.id, rf.id], a.sup, b.sup, c.sup), r = frioPara(Math.max(a.calor, b.calor)); if (!r) continue; const k = ids.slice().sort().join() + '|' + r.map(x => x.id + x.peso).join(); if (out.has(k)) continue;
    const xs = [...ids.filter(i => i !== cr.id).map(i => base.find(y => y.id === i).x), ...r, ...(crew ? [cr] : [])], faces = xs.map(x => faceDe(P, x)), massa = Math.max(1, soma(faces, f => f.massa)), ms = motores(faces.map(f => ({ id: f.id, f })), ctx).filter(m => !m.motivo), cls = massa + 5 < 8.5 ? 0 : -1; let h = -99;
    for (const m of ms) { const net = m.tri.t + (m.mod?.t ?? 0) + cls + (m.tri.solar || m.mod?.solar ? -.6 : 0) + (m.tri.push && P.powersat ? 1 : 0), con = m.tri.c[0] / m.tri.c[1] * (m.mod ? m.mod.c[0] / m.mod.c[1] : 1); h = Math.max(h, Math.min(net, 7) * 1.1 + (net < 2 ? (net - 2) * 2 : 0) - con * 1.1); }
    const sobe = soma(xs.filter(x => x.onde === 'mao'), x => P.face(x).massa); out.set(k, { xs, faces, massa, sobe, h: h - massa * .45 - sobe * .25 - P.isruDe(faces) * 1.1 });
  }
  return [...out.values()].sort((a, b) => b.h - a.h).slice(0, n);
}
/** O trio (thruster, robonaut, refinery) mais perto de virar foguete, contando os suportes que faltam. { v, usa, falta }. */
export function trio(P, l) {
  const cs = l.map(x => ({ id: x.id, f: P.carta.get(x.id).tipo === 'radiator' && x.onde === 'mao' ? P.face({ ...x, peso: 'p' }) : P.face(x), t: P.carta.get(x.id).tipo })), rads = cs.filter(c => c.f.frio && !c.f.pede).sort((a, b) => a.f.massa / a.f.frio - b.f.massa / b.f.frio), mem = new Map();
  const ve = (c, rf, vis = []) => { const k = c.id + rf; if (!vis.length && mem.has(k)) return mem.get(k); const p = c.f.pede ?? {}, r = { n: 0, q: p.term || 0, m: c.f.massa, usa: [c.id], tipos: [] }; for (const [campo, tipo] of [['ger', 'generator'], ['rea', 'reactor']]) { if (!p[campo]) continue; const l = cs.filter(x => x.id !== c.id && !vis.includes(x.id) && !(rf && x.f.semIndustria) && (campo === 'ger' ? x.f.da?.ger?.includes(p.ger) : x.f.da?.rea?.some(y => p.rea.includes(y)))).map(x => ve(x, rf, [...vis, c.id])).sort((a, b) => a.n * 3 + a.m * .4 + a.q * .4 - b.n * 3 - b.m * .4 - b.q * .4)[0]; if (l) { r.n += l.n; r.q += l.q; r.m += l.m; r.usa.push(...l.usa); r.tipos.push(...l.tipos); } else { r.n++; r.m += 1.5; r.tipos.push(tipo); } } if (!vis.length) mem.set(k, r); return r; };
  const de = t => cs.filter(c => c.t === t), vazio = t => [{ vazio: t }], ou = t => de(t).length ? [...de(t), { vazio: t }] : vazio(t); let m = { v: -99, usa: new Set(), falta: [] };
  const crew = P.crew[P.crew.lado], motores = [...ou('thruster'), ...(crew.tri ? [{ id: P.crew.id, t: 'thruster', f: crew }] : [])]; if (crew.tri) cs.push(motores.at(-1)); // a Crew também é um motor: forte e beberrão
  for (const t of motores) for (const rb of ou('robonaut')) for (const rf of ou('refinery')) {
    let v = 0, massa = 0, q = 0; const usa = new Set(), falta = []; for (const [c, k] of [[t, ''], [rb, ''], [rf, 'rf']]) { if (c.vazio) { v -= 5; falta.push(c.vazio); continue; } const r = ve(c, k); v -= r.n * 2.6; falta.push(...r.tipos); if (!k) q = Math.max(q, r.q); for (const x of r.usa) usa.add(x); }
    for (const id of usa) massa += cs.find(c => c.id === id).f.massa; let frio = 0; for (const r of rads) if (frio < q) { frio += r.f.frio; massa += r.f.massa; usa.add(r.id); } if (frio < q) { v -= 2.2; falta.push('radiator'); }
    if (!t.vazio) { const mods = [...usa].map(id => cs.find(c => c.id === id)).filter(c => c.f.mod && (c.t === 'reactor' ? t.f.pede?.rea : t.f.pede?.ger)), net = t.f.tri.t + soma(mods, c => c.f.mod.t) - (massa > 4 ? 1 : 0), con = mods.reduce((a, c) => a * c.f.mod.c[0] / c.f.mod.c[1], t.f.tri.c[0] / t.f.tri.c[1]); v += Math.min(net, 7) * .9 + (net < 2 ? (net - 2) * 2 : 0) - con * 1.1; }
    if (!rb.vazio) v -= rb.f.plat.isru * 1.1; v -= massa * .4; if (v > m.v) m = { v, usa, falta };
  }
  return m;
}
const perto = (P, l) => trio(P, l).v;

/** Com este dinheiro, o que falta é carta, e não Aqua. */
const RICO = 10;
/** As viagens de cada foguete imaginado, guardadas: o mesmo foguete não se calcula duas vezes. */
const LEMBRA = new Map();
function rotasDe(P, n, voaria) {
  const k = [...n.xs.map(x => x.id + (x.lado ?? 'f') + (x.peso ?? '')).sort(), P.powersat, P.seasonDe(P.ano) === 'red', P.priv, P.porto, P.ctx.solarMais].join(); let l = LEMBRA.get(k); if (l) return l; l = [];
  for (const t of [2, 4, 6, 8, 11]) { if (n.massa + t > 32) break; const V = voaria(P, n.faces, t, { maxTurnos: 5 }); for (const no of V.todos()) if (P.M.nos[no].site) l.push({ no, t, ...V.resumo(no) }); }
  if (LEMBRA.size > 400) LEMBRA.clear(); LEMBRA.set(k, l); return l;
}
/** O melhor destino de um foguete, com o preço na conta: cada Aqua que falta é mais de meio ano de espera. */
function missao(P, n, { voaria, valor, nota }) {
  const vale = new Map(); let m = null; for (const r of rotasDe(P, n, voaria)) { if (!vale.has(r.no)) vale.set(r.no, valor(P, r.no, n.faces)); const x = vale.get(r.no); if (x.v <= 0) continue; const custo = n.sobe * P.dobro + r.t, q = nota(x, r) - custo * .12 - Math.max(0, custo - P.aquas) * .33; if (!m || q > m.q) m = { ...r, ...x, q }; } return m;
}

export function conselhoCore(P, aj) {
  const { valor, nota } = aj;
  const o = P.pedido.opcoes, i = f => o.findIndex(typeof f === 'string' ? x => x.k === f : f), diz = (j, t, ...pq) => j >= 0 ? { i: j, t, pq } : null, f = P.p.foguete, k = P.pedido.k, M = P.M, mem = P._guia ??= {}, m1 = !!P.moveis, m2 = !!P.filaC, soPreta = id => !!P.carta.get(id).f.soPreta, nome = id => P.carta.get(id).f.nome, m4 = !!P.deleg;
  const limpo = a => ({ ...a, pq: a.pq.filter(Boolean) }), preco = P.finaoTxt(), semPreco = P.monetizado ? 'Você não tem isótopo para o FINAO.' : 'Você não tem Aquas para o FINAO.', doX = P.completo && perguntaX(P, { o, i, diz }, mem); if (doX) return limpo(doX);
  const doM4 = m4 && perguntaM4(P, { o, i, diz }, mem); if (doM4) return { ...doM4, pq: doM4.pq.filter(Boolean) };
  const doM2 = m2 && perguntaM2(P, { o, i, diz }); if (doM2) return doM2;
  if (k === 'perigo' && (P.pedido.epico || P.nave !== 'foguete')) { const j = i('finao'); return j >= 0 ? diz(j, `Pague o FINAO (${preco})`, P.pedido.epico ? /^erguer/.test(P.pedido.oque) ? 'Falhar custa os suportes e anos de trabalho.' : 'Falhar custa um cubo, que é uma fábrica ou o Freighter.' : `Com 1 no dado, você perde ${P.naveNome}.`) : diz(i('rolar'), 'Role o dado', semPreco); }
  if (k === 'perigo') { const j = i('finao'), carga = f.cartas.length; return j >= 0 && (carga > 1 || P.aquas >= 8) ? diz(j, `Pague o FINAO (${preco})`, `No dado, 1 em 6 perde o foguete inteiro: ${plural(carga, 'carta', 'cartas')} e anos de viagem.`) : diz(i('rolar'), 'Role o dado', j < 0 ? semPreco : 'Há pouco a perder.'); }
  if (k === 'boost') {
    const quer = mem.boost; if (!quer) return diz(i('desiste'), 'Cancele', 'Sem um plano, lançar só gasta Aquas.');
    const sobra = o.findIndex(x => x.k === 'boost' && x.sim && !quer.some(q => q.id === x.id && q.peso === x.peso)), falta = o.findIndex(x => x.k === 'boost' && !x.sim && quer.some(q => q.id === x.id && q.peso === x.peso));
    return diz(sobra, 'Tire esta carta', 'Ela não faz parte do plano.') || diz(falta, `Ponha ${o[falta] && P.nomeDe(o[falta].id, o[falta].peso)}`, 'Faz parte do plano.') || diz(o.findLastIndex(x => x.k === 'pronto' && (!P.home || x.d === 'leo')), 'Lance', 'O plano está completo.') || diz(i('desiste'), 'Cancele', 'Falta dinheiro.');
  }
  if (k === 'guardar' && mem.guarda) { const j = i(x => x.d === mem.guarda && x.peso !== 'l'); if (j >= 0) return diz(j, o[j].texto, 'É onde está a carga que vai para LEO.'); }
  if (k === 'guardar' && o.every(x => x.d !== 'tanque')) { const j = i(x => x.d?.startsWith('posto') && x.peso !== 'l'); if (j >= 0) return diz(j, o[j].texto, 'Um posto guarda a carga sem ocupar o foguete.'); }
  if (k === 'guardar') return diz(i(x => x.d === 'tanque'), 'Guarde no tanque do foguete', 'Ali a água já serve de combustível.') || diz(0, o[0].texto, 'É o stack que já está aqui.');
  if (k === 'alvos') return diz(i(x => x.k === 'alvo' && !x.sim), 'Inclua mais um site', 'O raygun prospecta todos numa só operação: não há por que deixar um de fora.') || diz(i('pronto'), 'Prospecte', 'Todos os sites estão incluídos.');
  if (k === 'tirar') return diz(0, 'Tire esta', 'É uma Claim sem fábrica.');
  const noCampo = f && f.no !== P.porto, lugar0 = [...P.mao.map(id => ({ id, lado: 'f', onde: 'mao' })), ...['leo', ...(noCampo ? [] : ['foguete'])].flatMap(k => (P.p[k]?.cartas ?? []).map(c => ({ ...c, onde: k })))].filter(x => x.id !== P.crew.id && !(m4 && P.ehContrato(x.id)) && !soPreta(x.id) && !(m2 && P.ehColono(x.id))), daCasa = mem.casa?.usa ?? new Set(), lugar = lugar0.filter(x => !daCasa.has(x.id) && !(m2 && P.ehBernal(x.id)));
  if (k === 'perder') { const usa = new Set([...daCasa, ...(mem.nave?.xs ?? foguetesParciais()).map(x => x.id ?? x)]), l = o.map((x, j) => ({ j, q: x.id ? (usa.has(x.id) ? 9 - perto(P, lugar.filter(y => y.id !== x.id)) * .1 : 0) + P.carta.get(x.id).f.massa * .01 : x.d === 'foguete' ? 5 : 0 })).sort((a, b) => a.q - b.q)[0]; return diz(l.j, o[l.j].texto, 'É a que menos faz falta ao seu plano.'); }
  if (k === 'mover' && P.nave.startsWith('bernal')) return bernalVoando(P, { o, i, diz }, mem);
  if (k === 'mover' && P.nave !== 'foguete') return emMovimento(P, { o, i, diz }, mem);
  if (k === 'mover') {
    const g = mem.rota?.[0]; if (g && !P.mov.e.semMotor) { const j = i(x => x.k === 'passo' && x.rota === g.rota && x.para === g.no); if (j >= 0) { mem.rota = mem.rota.slice(1); return diz(j, `Siga para ${P.nome(g.no)}`, 'É o caminho do plano.'); } mem.rota = null; } else if (mem.rota) { mem.rota = null; const j = i('parar'); if (j >= 0) return diz(j, 'Pare aqui', 'O plano deste ano termina aqui. No ano que vem os burns voltam.'); }
    const V = mem.alvo != null && viagens(M, P.motores(), P.ligavel, P.ctx, P.regras, { alvo: mem.alvo, agora: P.estado() }).para(mem.alvo), p = V?.passos?.[0]; return (p?.turno === 1 && diz(i(x => x.rota === p.rota && x.para === p.no), `Siga para ${P.nome(p.no)}`, 'É o caminho do plano.')) || diz(i('parar'), 'Pare aqui', 'No ano que vem os burns voltam.') || diz(0, o[0].texto, 'Num lander burn não se para.');
  }
  // ---- o ano
  const ex = P.completo && conselhoX(P, { o, i, diz }, mem); if (ex) return limpo(ex);
  const pol = m4 && conselhoM4(P, { o, i, diz }, mem); if (pol) return { ...pol, pq: pol.pq.filter(Boolean) };
  const fim = (...pq) => diz(i('fim'), 'Encerre o ano', ...pq), gl = i('gloria'), resta = P.cen.max - P.ano; if (gl >= 0) return diz(gl, o[gl].texto, 'Pegar é ação livre: 1 VP já, e mais se a Crew voltar a LEO.');
  const ind = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'industrializar').sort((a, b) => a[0].sup.length - b[0].sup.length)[0]; if (ind) return diz(ind[1], ind[0].texto, `A fábrica é o que mais vale: 1 VP mais o preço da letra, ${P.preco(M.nos[ind[0].no].site.tipo) === 10 ? 8 : P.preco(M.nos[ind[0].no].site.tipo) - 1}. As cartas voltam para a mão.`);
  const col = i('colonia'); if (col >= 0) return diz(col, o[col].texto, 'A colônia vale VP, e a Crew reaparece em LEO, pronta para outra viagem.');
  const fu = P.cen.futuros ? conselhoF(P, { o, i, diz }) : null; if (fu) return fu;
  const doM1 = m1 && conselhoM1(P, { o, i, diz }, mem); if (doM1) return doM1; const livreM2 = m2 && conselhoM2(P, { o, i, diz }); if (livreM2) return livreM2; if (P.naves && f && f.no !== P.porto && P.nave !== 'foguete' && !P.moveu) { const j = i(x => x.k === 'nave' && x.nave === 'foguete'); if (j >= 0) return diz(j, 'Escolha o Foguete', 'É a vez dele.'); }
  // A próxima reunião que os VP de hoje não pagam. Perto dela, esperar o dinheiro do FINAO custa mais que o risco de 1 em 6.
  const vp = P.vpConselho, prazo = P.cen.ceo ? Array.from({ length: P.cen.discos - (P.cen.futuros ? 1 : 0) }, (_, j) => (j + 1) * 12).find((a, j) => a >= P.ano && vp < kpi(j, P.fatalidades)) ?? 99 : 99, pressa = prazo - P.ano <= 12 || (m4 && P.contrato && !P.contrato.falhou);
  const campo = f && f.no !== P.porto, pr = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'prospectar'); if (pr.length) { const m = pr.map(([x, j]) => [x.raio ? 1 - x.alvos.reduce((a, n) => a * (1 - P.chance(n, x.no, true).p), 1) : P.chance(x.no, x.no).p, j, x]).sort((a, b) => b[0] - a[0])[0], util = m[2].raio ? m[2].alvos : [m[2].no]; if (m[0] >= .15 && (mem.alvo == null || util.includes(mem.alvo) || m[0] > .6 || !f)) return diz(m[1], o[m[1]].texto, `Chance de sucesso: ${Math.round(m[0] * 100)}%. Sem Claim não há fábrica.`); }
  const liga1 = p => { const q = p.passos[0], j = i(x => x.k === 'motor' && mesmoMotor({ ...x, k: x.km }, q.m)); if (!mesmoMotor(P.motor, q.m) && j >= 0) return diz(j, `Ligue ${q.m.nome}${q.m.nomes?.length ? ` com ${q.m.nomes.join(', ')}` : ''}${q.m.ab ? ' e afterburn' : ''}`, 'É o motor deste trecho do plano.'); mem.rota = p.passos.filter(x => x.turno === 1).slice(1); return diz(i(x => x.k === 'passo' && x.rota === q.rota && x.para === q.no), `Voe rumo a ${P.nome(mem.alvo)}`, `Chega em ${plural(p.turnos, 'ano', 'anos')}, contando este.`); };
  if (campo) {
    const faces = f.cartas.map(c => faceDe(P, c)), tem = t => faces.some(x => x.tipo === t), agua = i('refino') >= 0 && o[i('refino')].no === f.no ? i('refino') : i(x => x.k === 'isru' && x.no === f.no), crew = faces.some(x => x.humano && x.tipo !== 'contrato'), entrega = m4 && P.ondeC === 'foguete' && !P.contrato.falhou, volta = entrega && P.passoC.volta;
    if (P.claims.has(f.no) && !P.fabricas.has(f.no) && P.operou && tem('robonaut') && tem('refinery') && !P.semIndustria(f.no)) return fim('No ano que vem você constrói a fábrica: prospectar e industrializar são duas operações.');
    const inteira = tem('robonaut') && tem('refinery'); let r = null, alvo = null, pq = [], V = null;
    if (!P.moveu && P.motores().some(m => !m.motivo) && (inteira || crew || entrega)) {
      V = viagens(M, P.motores(), P.ligavel, P.ctx, P.regras, { maxTurnos: 8 }); const bons = V.todos().filter(n => n !== f.no && M.nos[n].site).map(n => { const x = valor(P, n, faces), y = V.resumo(n); return { n, x, y, q: nota(x, y) }; }).filter(a => a.x.v > .5 && a.q > -2 && a.y.turnos < resta).sort((a, b) => b.q - a.q); const leo = ((crew && P.gloriaNaCrew !== undefined) || volta) && V.resumo(P.porto);
      if (leo && leo.turnos <= resta) { alvo = P.porto; r = leo; pq = [volta ? `O contrato ${P.cc.f.nome} se cumpre com a volta.` : `${P.home ? 'Em casa' : 'Em LEO'} a glória passa a valer ${P.dados.rfg.glorias[P.gloriaNaCrew]} VP.`]; } else if (bons.length) { alvo = bons[0].n; r = bons[0].y; pq = bons[0].x.pq; }
      if (r) { mem.alvo = alvo; if (agua >= 0 && f.wet < 12 * U && o[agua].n >= 3) return diz(agua, o[agua].texto, 'A operação do ano está livre: abasteça antes de sair.'); const a = liga1(V.para(alvo)); if (a) { a.pq.push(...pq); return a; } }
    }
    if (!P.moveu && agua >= 0 && inteira && f.wet < 20 * U) return diz(agua, o[agua].texto, 'Falta combustível para o próximo trecho.');
    if (!P.moveu) {
      const sai = o.findIndex(x => x.k === 'decom' && x.de === 'foguete'); if (sai >= 0 && !(inteira && mem.espera !== P.ano && (mem.espera = P.ano, P.operou))) return diz(sai, o[sai].texto, 'A missão acabou aqui. Recolher a carta é de graça, e ela volta a voar quando você a lançar de novo.');
      if (crew && f.cartas.length === 1) { const j = i(x => x.k === 'carta' && x.id === P.crew.id && x.para.startsWith('posto')); if (j >= 0 && mem.preso !== f.no) { mem.preso = f.no; return diz(j, o[j].texto, 'A Crew espera aqui, e o nome Foguete fica livre para a próxima missão.'); } }
    }
  }
  // ---- a casa: uma Bernal perto da Terra. Medido em 24 partidas: ela antes do primeiro foguete rende mais que depois dele.
  if (m2 && !P.home) { const c = planoCasa(P, { o, i, diz }, mem, lugar0); mem.casa = c; if (c?.a) return c.a; if (c?.junta && !P.operou) { const d = dinheiro(true); if (d) { d.pq.push(`Plano: ancorar ${c.nome}. Você precisa de ${c.total} Aquas e tem ${P.aquas}.`); return d; } } }
  // ---- em LEO ou sem foguete: montar o próximo
  const crewAqui = ['leo', campo ? '' : 'foguete'].includes(P.crewEm());
  const chave = [lugar.map(x => x.id + (x.onde === 'mao') + (x.peso ?? '')).sort().join(), P.powersat, P.fabricas.size, P.claims.size, P.busted.size, crewAqui, prazo, m4 && P.contrato ? P.contrato.id + P.ondeC + P.contrato.etapa : ''].join('|'); if (mem.chave !== chave) {
    const antes = mem.nave?.faces.map(x => x.id).sort().join(); mem.chave = chave; mem.nave = null; let q = -99; const cx = m4 && cargaC(P), com = n => { const f = faceDe(P, cx); return { ...n, xs: [...n.xs, cx], faces: [...n.faces, f], massa: n.massa + f.massa, sobe: n.sobe + (cx.onde === 'mao' ? f.massa : 0) }; }; for (const n of foguetes(P, lugar, crewAqui, 4).flatMap(n => cx ? [com(n), n] : [n])) { const m = missao(P, n, aj); if (cx && n.faces.some(x => x.id === cx.id) && !(m && P.serveC(P.passoC, m.no))) continue; const atraso = m ? Math.max(0, P.ano + m.turnos + 2 + Math.max(0, n.sobe + m.t - P.aquas) / 2 - prazo) * 1.2 : 0, fiel = n.faces.map(x => x.id).sort().join() === antes ? 1.2 : 0; if (m && m.q + fiel - atraso > q) { q = m.q + fiel - atraso; mem.nave = { ...n, m }; } }
  }
  const nv = mem.nave; if (m4) { mem.vai = nv ? [...new Set(rotasDe(P, nv, aj.voaria).filter(r => r.turnos <= 5).map(r => r.no))] : null; mem.meta = nv?.m.no; }
  const acao = a => a && { ...a, pq: a.pq.filter(Boolean) };
  if (nv && nv.m.turnos + 2 <= resta && nv.m.q > -3) {
    const m = nv.m, sobe = nv.xs.filter(x => x.onde === 'mao'), custo = soma(sobe, x => P.face(x).massa) * P.dobro, ja = f && !campo ? Math.round((f.wet - P.seco) / U) : 0, total = custo + Math.max(0, m.t - ja) + (pressa ? 0 : P.finao * Math.min(1, m.perigos)), plano = `Plano: ${P.nome(m.no)}, com ${plural(m.t, 'tanque', 'tanques')}, em ${plural(m.turnos, 'ano', 'anos')}. ${m.pq.join('; ')}.`;
    const resumo = `O foguete: ${nv.faces.map(x => x.nome).join(', ')}. Massa ${nv.massa}.`; mem.alvo = m.no;
    if (sobe.length && P.aquas >= total - 2 && !P.operou) { mem.boost = sobe.map(x => ({ id: x.id, peso: x.peso })); return diz(i('boost'), `Lance ${sobe.map(x => P.nomeDe(x.id, x.peso)).join(', ')}`, plano, resumo, `O lançamento custa ${plural(custo, 'Aqua', 'Aquas')}, ${P.dobro > 1 ? 'o dobro da massa das cartas, porque elas vão direto para a casa' : 'a massa das cartas'}.`); }
    const falta = total - P.aquas, pronto = P.aquas + ja >= m.t && (falta <= 0 || falta >= 2); // por 1 Aqua vale esperar; por mais, o risco de 1 em 6 sai mais barato que os anos
    if (!sobe.length && !campo && pronto) {
      if (P.naves && f && P.nave !== 'foguete' && !P.moveu) { const j = i(x => x.k === 'nave' && x.nave === 'foguete'); if (j >= 0) return diz(j, 'Escolha o Foguete', 'É a vez dele.'); }
      const dentro = new Set(nv.faces.map(x => x.id)), fora = P.p.leo.cartas.find(c => dentro.has(c.id)); if (fora) return diz(i(x => x.k === 'carta' && x.id === fora.id && x.para === 'foguete'), `Passe ${P.face(fora).nome} para o Foguete`, plano);
      const peso = f.cartas.find(c => !dentro.has(c.id)); if (peso) return diz(i(x => x.k === 'carta' && x.id === peso.id && x.para === 'leo'), `Deixe ${P.face(peso).nome} em LEO`, 'Peso sem uso custa combustível.');
      const mais = Math.min(m.t - ja, P.aquas), j = mais > 0 ? i(x => x.k === 'encher' && x.de === 'leo' && x.n === mais) : -1; if (j >= 0) return diz(j, `Abasteça ${plural(mais, 'tanque', 'tanques')}`, plano);
      if (!P.moveu) { const p = viagens(M, P.motores(), P.ligavel, P.ctx, P.regras, { alvo: m.no }).para(m.no); if (p) { const a = liga1(p); if (a) { a.pq.push(...m.pq); return a; } } }
    }
    const d = espaco() || produto() || dinheiro(); if (d) { d.pq.push(`${plano} Você precisa de ${total} Aquas e tem ${P.aquas}.`, resumo); return acao(d); }
  }
  return acao(pesquisa()) || acao(espaco()) || acao(produto()) || acao(dinheiro()) || fim(P.operou ? 'A operação do ano já foi.' : 'Nada melhor a fazer.');

  /** A pesquisa que mais aproxima a mão de um foguete, ou de um foguete melhor. */
  function pesquisa() {
    if (P.operou) return null; if (m1 && P.fabricas.size && P.ano < P.cen.max - 12 && !P.minha('freighter')) { const j = i(x => x.k === 'pesquisar' && x.tipo === 'freighter'); if (j >= 0) return diz(j, `Pesquise ${nome(o[j].id)}`, 'Você já tem uma fábrica, e sem Delivery é o Freighter quem leva os produtos a LEO.'); }
    const agora = perto(P, lugar), l = o.map((x, j) => ({ x, j })).filter(({ x }) => x.k === 'pesquisar' && !soPreta(x.id)).map(({ x, j }) => ({ x, j, v: perto(P, [...lugar, ...x.ids.map(id => ({ id, lado: 'f', onde: 'mao' }))]) - agora - x.custo * .15 })).sort((a, b) => b.v - a.v)[0]; if (!l || l.v < (nv ? 1.5 : .3)) return null;
    return diz(l.j, `Pesquise ${nome(l.x.id)}`, `${{ thruster: 'Um thruster, para voar.', robonaut: 'Um robonaut, para prospectar e construir.', refinery: 'Uma refinery, para construir.', reactor: 'Um reator, para dar suporte.', generator: 'Um gerador, para dar suporte.', radiator: 'Um radiador, para dar frio.' }[l.x.tipo]} É a que mais aproxima você de um foguete completo.`, l.x.ids.length > 1 && l.x.ids.length === 2 ? `Vem junto ${nome(l.x.ids[1])}: é do tipo de suporte que ela pede, mas confira o subtipo.` : `Vêm junto ${l.x.ids.slice(1).map(nome).join(' e ')}: são dos tipos de suporte que ela pede, mas confira o subtipo.`, `Custa ${plural(l.x.custo, 'Aqua', 'Aquas')}. Cada carta que sobrar se vende por 3.`);
  }
  /** Mão cheia sem foguete completo: pôr em LEO o que presta, para poder pesquisar de novo. */
  function espaco() {
    if (P.operou || P.mao.length < 4 || P.temPriv('skunkworks')) return null; const fica = new Set([...daCasa, ...(nv ? nv.xs.map(x => x.id) : foguetesParciais())]); const boas = P.mao.filter(id => fica.has(id)), rico = P.aquas >= RICO; if (boas.length < P.mao.length && !(rico && boas.length >= 2)) return null;
    const l = boas.map(id => { const peso = P.formas(id)[0] && (P.massaDe(id, 'p') <= 2 ? 'p' : 'l'); return { id, peso, m: P.massaDe(id, peso) * P.dobro }; }).sort((a, b) => a.m - b.m), vai = []; let resta = P.aquas - 2; for (const x of l) if (x.m <= resta) { resta -= x.m; vai.push(x); } if (!vai.length) return null;
    mem.boost = vai.map(({ id, peso }) => ({ id, peso })); return diz(i('boost'), `Lance ${vai.map(x => P.nomeDe(x.id, x.peso)).join(', ')}`, boas.length < P.mao.length ? 'Você tem dinheiro, e o que falta é carta. Lançar abre lugar na mão de uma vez; vender abre um lugar por ano.' : 'Com 4 cartas na mão você não pode pesquisar, e estas fazem parte do foguete.', 'Em LEO elas não contam na mão. O risco é a explosão em LEO, que leva a carta mais pesada.');
  }
  /** A fábrica como fonte de dinheiro: produzir, encher, entregar e vender em LEO. */
  function produto() {
    if (P.operou || resta < 4) return null; const usa = new Set(nv ? nv.xs.map(x => x.id) : []);
    for (const no of P.fabricas.keys()) {
      const s = M.nos[no].site, custo = 2 * Math.abs(M.nos[no].z - 2) + (s.tam >= 6 ? 1 : 0), preco = P.preco(s.tipo); if (custo > 7 || preco < 5) continue; const ks = P.aqui(no).filter(q => q !== 'foguete'), com = ks.find(q => P.p[q].cartas.some(c => c.lado === 'v'));
      if (com && m1) continue; if (com) { const e = i(x => x.k === 'entregar' && x.de === com); if (e >= 0) return diz(e, o[e].texto, `Em LEO ela se vende por ${preco} Aquas.`); mem.guarda = com; const q = i(x => x.k === 'refino' && x.no === no); if (q >= 0) return diz(q, o[q].texto, `A entrega até LEO custa ${plural(custo, 'tanque', 'tanques')}, e a fábrica faz 7 por operação.`); }
      const q = o.map((x, j) => ({ x, j })).filter(({ x }) => x.k === 'produzir' && x.no === no && x.id && !usa.has(x.id) && (!m1 || levaria(P, no, x.id)))[0]; if (q) { mem.guarda = null; return diz(q.j, q.x.texto, `O lado preto nasce de graça na fábrica. Entregue em LEO, vale ${preco} Aquas, e a patente volta para a sua mão.`); }
    } return null;
  }
  /** Ganhar dinheiro: vender o que o plano não usa, pesquisar para vender, ou Income. */
  function dinheiro(casa) {
    const nv = casa ? null : mem.nave, usa = new Set([...(mem.casa?.usa ?? []), ...(nv?.xs ?? foguetesParciais()).map(x => x.id ?? x)]), rico = P.aquas >= RICO && !nv && !casa; if (P.operou) return null; const preta = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'vender' && x.leo && !usa.has(x.id)).sort((a, b) => b[0].v - a[0].v)[0]; if (preta) return diz(preta[1], preta[0].texto, 'Produto do espaço vale muito mais que uma patente.');
    const cheia = P.mao.length >= 4 && !P.temPriv('skunkworks'), sobra = (rico && !cheia ? [] : P.mao).filter(id => !(m1 && P.fabricas.size && P.ehFrete(id)) && !(m2 && P.ehBernal(id) && !P.home && P.carta.get(id).f.hab !== 'geo')).filter(id => !usa.has(id) || (cheia && !nv && !mem.casa?.usa?.has(id))).map(id => ({ id, v: perto(P, lugar.filter(x => x.id !== id)) })).sort((a, b) => b.v - a.v)[0]; if (sobra) { const j = i(x => x.k === 'vender' && x.id === sobra.id); if (j >= 0) return diz(j, o[j].texto, nv ? 'O plano não usa esta carta.' : `É a que menos faz falta: ${NOME[P.carta.get(sobra.id).tipo]} a mais.`, 'Vender rende 3; o Income, só 1.'); }
    const falta = nv ? [] : trio(P, lugar).falta, l = o.map((x, j) => ({ x, j, v: x.ids?.length * 3 - x.custo + (falta.includes(x.tipo) ? 4 : 0) })).filter(({ x }) => x.k === 'pesquisar' && !soPreta(x.id)).sort((a, b) => b.v - a.v)[0]; if (l && falta.includes(l.x.tipo)) return diz(l.j, `Pesquise ${nome(l.x.id)}`, `Falta ${{ thruster: 'um thruster', robonaut: 'um robonaut', refinery: 'uma refinery', reactor: 'um reator', generator: 'um gerador', radiator: 'um radiador' }[l.x.tipo]} que sirva. Esta não é a ideal, mas a próxima do baralho pode ser, e esta se vende por 3.`); if (l && resta > 6) return diz(l.j, `Pesquise ${nome(l.x.id)}`, `Custa ${plural(l.x.custo, 'Aqua', 'Aquas')} e traz ${plural(l.x.ids.length, 'carta', 'cartas')}, que se vendem por 3 cada, uma por ano: rende mais que o Income.`);
    return m4 ? diz(i('renda'), 'Fundraise', 'Sem carta para vender, é o que resta. E um delegado novo vale 1 VP.') : diz(i('renda'), 'Income: receba 1 Aqua', 'Sem carta para vender, é o que resta.');
  }
  function foguetesParciais() { return [...trio(P, lugar).usa]; }
}
