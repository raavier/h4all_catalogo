import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore, temFuturos } from '../motor/modulos.js';
import { novaCore } from '../motor/core.js';
import { TODAS, RODA, vizinhas, POL, IDEO } from '../motor/politica.js';
import { PARES } from '../motor/m4.js';
import { kpi } from '../motor/regua-ceo.js';

const novo = (modulos = [4], x = {}) => criaCore(DADOS, novaCore({ cenario: 'ceo', crew: ['CQ042', 'f'], semente: 77, modulos, ...x }));
/** Reabre o ano com a posição que o teste montou. */
const abre = (P, ano = P.ano) => { P.it = P.jogo(); P.ano = ano - 1; P.avanca(); return P; };
const op = (P, f) => P.pedido.opcoes.findIndex(typeof f === 'string' ? o => o.k === f : f), faz = (P, f) => { const i = op(P, f); assert(i >= 0, `sem a opção ${f} em ${P.pedido.texto}: ${P.pedido.opcoes.map(o => o.texto).slice(0, 12).join(' | ')}`); P.responder(i); return P; }, diz = (P, re) => P.log.some(l => re.test(l.t));
const delegados = (P, x) => { for (const i of TODAS) P.deleg[i] = x[i] ?? 0; };
/** Dá um contrato, já lançado e num foguete em `no`. */
function da(P, id, no, x = {}) {
  const c = DADOS.m4.cartas.find(y => y.id === id), b = P.baralhosC[c.baralho]; b.splice(b.indexOf(id), 1); P.contrato = { id, b: c.baralho, fim: P.ano + 6, pago: 0, lancado: true, etapa: 0, visto: [], site: null, decolou: false, falhou: false, ...x }; P.p.foguete = { no: no ?? P.M.leo, cartas: [{ id, lado: 'f' }], ft: 0, wet: 72 * 5, cor: 'agua' }; P.ligaSozinho(); return c;
}
const nome = s => DADOS.m4.cartas.find(c => c.f.nome === s).id, site = (P, f) => P.M.nos.find(n => n.site && f(n.site, n)).id, ganha = (P, hab) => { const c = DADOS.m4.cartas.find(x => x.hab === hab && !P.cumpridos.includes(x.id)), b = P.baralhosC[c.baralho]; b.splice(b.indexOf(c.id), 1); P.cumpridos.push(c.id); };

test('a assembleia começa com 1 delegado na cor da Crew e 1 no centro, com a lei no centro e os baralhos inteiros (4G3a)', () => {
  for (const c of DADOS.rfg.crews) { const P = novo([4], { crew: [c.id, 'f'] }); assert.equal(P.deleg[POL[c.cor]], 1); assert.equal(P.deleg.centrist, 1); assert.equal(P.lei, 'centrist'); } const P = novo(); assert.equal(P.baralhos.thruster.length, 12); assert.deepEqual(Object.values(P.baralhosC).map(b => b.length), [12, 12, 12]); assert.equal(novo([]).baralhos.thruster.length, 6);
  for (const i of RODA) { assert(vizinhas(i).includes('centrist')); for (const v of vizinhas(i)) assert(vizinhas(v).includes(i), 'vizinhança vale nos dois sentidos'); } assert(temFuturos([1, 2, 4]) && temFuturos([1, 2]) && !temFuturos([1, 4]) && !temFuturos([2, 4]));
});
test('Fundraise: 1 Aqua, um delegado entra, outro anda, a votação decide, e a lei abre um baralho de contratos (O2, O3, 4B3)', () => {
  const P = novo(), a = P.aquas; faz(P, 'renda'); assert.equal(P.aquas, a + 1); assert.equal(P.pedido.opcoes.filter(o => o.k === 'poe').length, 2); faz(P, o => o.k === 'poe' && o.i === 'honor'); faz(P, 'nao'); assert.equal(P.lei, 'honor', 'Honor ficou com 2 contra 1 do centro'); assert.equal(P.pedido.k, 'contrato'); assert.deepEqual(P.pedido.baralhos, ['HU']);
  const o = P.pedido.opcoes[op(P, 'aceita')], c = P.carta.get(o.id), b = P.aquas; faz(P, 'aceita'); assert.equal(P.aquas, b + c.adianta); assert.equal(P.contrato.fim, P.ano + 6); assert.match(P.semContrato('HU'), /já tem um contrato/);
});
test('empate na votação: quem joga escolhe; sem delegados a lei vai para o centro (O3a)', () => {
  const P = novo(); delegados(P, { honor: 1, freedom: 1, equality: 1 }); P.lei = 'centrist'; P.votar = true; abre(P); assert.deepEqual(P.pedido.opcoes.map(o => o.i), ['freedom', 'honor', 'equality']); faz(P, o => o.i === 'equality'); assert.equal(P.lei, 'equality'); delegados(P, {}); P.votar = true; abre(P); assert.equal(P.lei, 'centrist');
});
test('Lobby: 1 Aqua e 1 delegado, uma vez por ano, e a razão de cada recusa (O4)', () => {
  const P = novo(); delegados(P, { equality: 1, honor: 2, freedom: 1 }); P.lei = 'honor'; abre(P); assert.match(P.semLobby('honor'), /lei ativa/); assert.match(P.semLobby('unity'), /nenhum lá/); assert.match(P.semLobby('centrist'), /explosão/); const a = P.aquas; faz(P, o => o.k === 'lobby' && o.i === 'equality'); assert.equal(P.aquas, a - 1); assert.equal(P.deleg.equality, 0); assert(P.leiVale('equality') && P.leiVale('honor')); assert.match(P.semLobby('freedom'), /1 por ano/);
  faz(P, 'fim'); while (P.pedido.k !== 'turno') P.responder(P.pedido.opcoes.length - 1); assert(!P.leiVale('equality'), 'o Lobby acaba com o ano'); P.p.leo.ft = 0; assert.match(P.semLobby('freedom'), /custa 1 Aqua/); P.lei = 'unity'; assert.equal(P.semLobby('freedom'), null, 'com Unity é de graça');
});
test('as leis: Individuality, Equality, Freedom e Honor (4G3c, d, g, h)', () => {
  const P = novo([4], { extra: 30 }); delegados(P, { individuality: 2 }); P.lei = 'individuality'; P.mao = [P.baralhos.thruster.shift()]; abre(P); faz(P, 'renda'); while (P.pedido.k !== 'turno') faz(P, 'nao'); const a = P.aquas; faz(P, 'boost'); faz(P, 'boost'); faz(P, 'pronto'); assert(P.operou); assert.equal(P.mao.length, 0); assert.equal(a - P.aquas, P.massaDe(P.p.leo.cartas.at(-1).id), 'NASA não ganha o Aqua dela');
  const Q = novo([4]); delegados(Q, { equality: 2 }); Q.lei = 'equality'; abre(Q); const t = Q.tipos.find(t => Q.pesquisa(t).ids.length === 2), b = Q.aquas; assert(t); faz(Q, o => o.k === 'pesquisar' && o.tipo === t); assert.equal(Q.aquas, b); assert.equal(Q.mao.length, 2);
  let achou = 0; for (let s = 1; s < 30 && !achou; s++) { const R = novo([4], { semente: s }); delegados(R, { equality: 2 }); R.lei = 'equality'; abre(R); const q = R.pedido.opcoes.filter(o => o.k === 'pesquisar' && o.ids.length === 3)[0]; if (!q) continue; achou++; assert.equal(q.custo, 2); assert.equal(R.pedido.opcoes.filter(o => o.k === 'pesquisar' && o.tipo === q.tipo && o.ids.length === 2 && o.custo === 0).length, 2); } assert(achou);
  const F = novo([4]); delegados(F, { freedom: 2 }); F.lei = 'freedom'; F.mao = [F.baralhos.thruster.shift(), F.baralhos.reactor.shift(), F.baralhos.reactor.shift()]; abre(F); const f = F.aquas; faz(F, 'vender'); faz(F, 'vender'); assert.equal(F.aquas, f + 6); assert.equal(F.mao.length, 1); assert(F.operou);
  const H = novo([4]); delegados(H, { honor: 2 }); H.lei = 'honor'; H.guardadas = [{ zona: 3, vp: 2 }, { zona: 1, vp: 2 }, { zona: 0, vp: 1 }]; abre(H); const h = H.aquas; faz(H, 'renda'); assert.equal(H.aquas, h + 2, 'só as glórias que voltaram'); const N = novo([4]); delegados(N, { honor: 2 }); N.lei = 'honor'; abre(N); const n = N.aquas; faz(N, 'renda'); assert.equal(N.aquas, n);
});
/** Roda o fim do ano até sair o evento que o teste quer. */
const evento = (d, season, prepara) => { const P = novo([4]); prepara(P); P.d6 = () => { const q = P._dados?.shift(); return q ?? d; }; const it = P.evento(season); let r = it.next(); return { P, it, r }; };
test('Regime Change, Sol Unification, Purge Roll e Mishap Insurance (4G3e, f, i; K2e)', () => {
  let { P, it, r } = evento(6, 'red', P => { delegados(P, { authority: 2, honor: 1 }); P.lei = 'authority'; }); const topo = P.baralhos.thruster[0]; assert(r.value.opcoes.some(o => o.k === 'regime')); r = it.next(r.value.opcoes.findIndex(o => o.k === 'regime')); while (!r.done) r = it.next(0); assert.equal(P.deleg.authority, 1); assert.notEqual(P.baralhos.thruster[0], topo, 'virou Inspiration');
  ({ P, it, r } = evento(1, 'red', P => { delegados(P, { authority: 2 }); P.lei = 'authority'; })); const t2 = P.baralhos.thruster[0]; r = it.next(1); assert.equal(P.baralhos.thruster[0], t2, 'Inspiration cancelada');
  ({ P, it, r } = evento(5, 'blue', P => { delegados(P, { unity: 2 }); P.lei = 'unity'; })); assert(r.done && !P.anarquia && P.assistencia); assert.equal(P.finao, 2); P.privCarta = 'opensource'; assert.equal(P.finao, 2, 'metade de 3, arredondada para cima');
  ({ P, it, r } = evento(5, 'blue', P => { delegados(P, { equality: 2, honor: 1 }); P.lei = 'equality'; })); assert(P.anarquia); assert.equal(P.deleg.equality, 1, 'Purge Roll 5 é Equality'); assert(!P.leiVale('equality')); assert.equal(P.semLobby('equality'), null, 'na Anarchy a lei parada também se compra');
  ({ P, it, r } = evento(4, 'red', P => { delegados(P, { centrist: 1 }); P.lei = 'centrist'; const id = P.baralhos.thruster.shift(); P.p.leo.cartas.push({ id, lado: 'f' }); P._m = P.massaDe(id); P._a = P.aquas; })); assert(r.done); assert.equal(P.aquas, P._a + P._m, 'o seguro paga a massa');
});
test('cada um dos 36 contratos: no lugar certo cumpre e paga os VP; no errado, diz o que falta', () => {
  for (const c of DADOS.m4.cartas) {
    const P = novo([1, 2, 4], { extra: 30 }), M = P.M; P.ano = 1; const col = M.nos.filter(n => n.site && n.z === 3).slice(0, 2).map(n => n.id); for (const n of col) { P.claims.add(n); P.fabricas.set(n, 0); P.colonias.add(n); } const b1 = site(P, s => s.tam === 1 && !s.sinodico); P.busted.add(b1); P.mao.push(P.baralhos.thruster.shift());
    da(P, c.id); abre(P); assert(op(P, 'cumprir') < 0, `${c.f.nome} já cumprido em LEO`); const n = P.pedido.nao.find(o => o.k === 'cumprir'); assert(n && n.motivo.length > 12, c.f.nome); const vp0 = P.placar().total;
    for (const p of c.regra) {
      const f = P.p.foguete; P.andou = [{ no: f.no, fly: false }]; if (p.flybys) P.andou.push(...M.nos.filter(x => x.flyby).slice(0, p.flybys).map(x => ({ no: x.id, fly: true }))); else if (p.entra != null) P.andou.push({ no: p.entra, fly: true }); else if (p.trecho) P.andou.push(...p.trecho.map(no => ({ no, fly: false }))); else if (p.decola) { const s = f.no; f.no = M.viz[s][0].para; P.passou(s, f.no); } else { const alvo = M.nos.find(x => P.serveC(p, x.id) && !x.pouso); assert(alvo, `${c.f.nome}: nenhum lugar serve`); f.no = alvo.id; }
      if (p.gente) { P.tira('leo', P.crew.id); f.cartas.push({ id: P.crew.id, lado: 'f' }); } if (p.planta) f.cartas.push(...['robonaut', 'refinery', 'generator', 'generator', 'reactor', 'reactor', 'radiator', 'radiator'].map(t => ({ id: P.baralhos[t].shift(), lado: 'f', ...(t === 'radiator' ? { peso: 'p' } : {}) }))); if (p.planta && !P.prontoC) { f.cartas.push(...['generator', 'reactor'].flatMap(t => P.baralhos[t].splice(0).map(id => ({ id, lado: 'f' })))); }
      const falta = P.pedeC().filter(x => !x.ok); assert(!falta.length, `${c.f.nome}: falta ${falta.map(x => x.t)}`); const s = P.andou; abre(P); P.andou = s; P.faz_cumprir();
    }
    assert(!P.contrato && P.cumpridos.includes(c.id), c.f.nome); const q = P.placar().l.find(x => x.k === 'contratos'); assert.equal(q.vp, c.vp); if (c.hab) assert.equal(P.tem4(c.hab), 1); if (c.ao === 'aquas8') assert(diz(P, /\+8 Aquas/)); else if (c.ao) { const antes = P.fila4.length; assert(antes, c.f.nome); abre(P); while (P.pedido.k !== 'turno') P.responder(0); assert.equal(P.fila4.length, 0); }
    assert(P.placar().total > vp0 - 40);
  }
});
test('o que “quando cumprir” faz: Budget Cuts, contrabando, reserva e colmeia', () => {
  const pos = (n, arruma) => { const P = novo([2, 4], { extra: 20 }); P.ano = 1; const col = site(P, (s, x) => x.z === 3 && s.tam > 3); P.claims.add(col); P.fabricas.set(col, 0); P.colonias.add(col); arruma?.(P); da(P, nome(n), col); return { P, col }; };
  let { P } = pos('Fugitive', P => P.mao.push(P.baralhos.thruster.shift())); P.faz_cumprir(); abre(P); assert.equal(P.mao.length, 0); let q = pos('Drug Smuggling'); q.P.faz_cumprir(); abre(q.P); faz(q.P, 'perdeColonia'); assert(!q.P.colonias.has(q.col) && q.P.fabricas.has(q.col));
  q = pos('Drug Smuggling'); q.P.faz_cumprir(); abre(q.P); const a = q.P.aquas; faz(q.P, 'paga4'); assert.equal(q.P.aquas, a - 4); q = pos('Planetary Protection'); const s = site(q.P, x => x.nome === 'Ceres'); q.P.p.foguete.no = s; q.P.faz_cumprir(); abre(q.P); assert(q.P.busted.has(s)); faz(q.P, o => o.k === 'poe' && o.i === 'equality'); assert.equal(q.P.deleg.equality, 2); assert.equal(q.P.lei, 'equality');
});
test('atraso: multa por ano, dívida quitada, falta, dobro se nunca subiu, e a fama pesa no conselho (4B5, 4B6, 4G2a)', () => {
  const P = novo([4], { extra: 40 }); P.ano = 8; const c = da(P, nome('Mercury Forge'), null, { fim: 7 }); delegados(P, { honor: 1 }); P.lei = 'honor'; abre(P); assert.equal(P.pedido.k, 'contrato'); const a = P.aquas; faz(P, 'paga'); assert.equal(P.aquas, a - 5); assert.equal(P.dividaC, c.adianta - 5); assert.equal(P.placar().l.find(x => x.k === 'divida').vp, -(c.adianta - 5)); P.paga(5); P.paga(3); assert(!P.contrato && P.mau); assert.equal(P.fatalidades, 1); assert.equal(P.reuniao.kpi, kpi(P.pilha, 1)); assert.equal(P.placar().l.find(x => x.k === 'mau').vp, -3); assert(P.semEste(nome('Junket'))); assert(!P.semEste(nome('Mosquito'))); assert(P.baralhosC.HU.includes(c.id));
  const Q = novo([4]); Q.ano = 8; da(Q, nome('Mosquito'), null, { fim: 7 }); delegados(Q, { honor: 1 }); Q.lei = 'honor'; abre(Q); faz(Q, 'falta'); assert(Q.contrato.falhou && Q.mau && !Q.ondeC); assert(!Q.lancaveis().includes(Q.contrato.id)); faz(Q, 'quitar'); assert.equal(Q.contrato.pago, 3); assert(Q.pedido.nao.some(o => o.k === 'quitar' && /deste ano/.test(o.motivo)));
  const R = novo([4]); da(R, nome('Mosquito'), null, { lancado: false }); R.p.foguete = null; assert.equal(R.dividaC, 16, 'o dobro: nunca foi lançado'); assert(R.lancaveis().includes(R.contrato.id)); const S = novo([4]); S.ano = 8; da(S, nome('Mosquito'), null, { fim: 7 }); S.lei = 'centrist'; delegados(S, { centrist: 1 }); abre(S); assert.equal(S.contrato.pago, 3, 'o seguro paga a primeira multa'); assert.equal(S.pedido.k, 'turno');
});
test('contrato perdido: sem gente volta para a mão; com gente, fica em falta (4B6a)', () => {
  const P = novo([4]); P.ano = 2; da(P, nome('Mosquito')); P.perde('foguete', P.p.foguete.cartas[0]); assert(!P.contrato.falhou && P.lancaveis().includes(P.contrato.id)); const Q = novo([4]); Q.ano = 2; da(Q, nome('Artemis')); abre(Q); assert(op(Q, o => o.k === 'decom' && o.id === Q.contrato.id) < 0, 'gente não se descarta'); Q.perde('foguete', Q.p.foguete.cartas[0]); assert(Q.contrato.falhou); assert.equal(Q.fatalidades, 0); assert(!Q.lancaveis().includes(Q.contrato.id));
  const R = novo([4], { extra: 30 }); delegados(R, { honor: 2 }); R.lei = 'honor'; da(R, nome('Mosquito'), null, { lancado: false }); R.p.foguete = null; abre(R); const a = R.aquas; faz(R, 'boost'); faz(R, o => o.id === R.contrato.id); faz(R, 'pronto'); assert.equal(R.aquas, a - 3 + 1, 'massa 3, e a NASA ganha 1'); assert.equal(R.ondeC, 'leo'); assert(R.contrato.lancado);
});
test('delegados e fábricas dividem 7 cubos (I7f)', () => {
  const P = novo([4]); for (const n of P.M.nos.filter(n => n.site).slice(0, 5)) { P.claims.add(n.id); P.fabricas.set(n.id, 0); } assert.equal(P.reserva, 0); P.deleg.honor++; abre(P); assert.equal(P.pedido.opcoes[0].k, 'tiraDeleg'); P.responder(0); while (P.pedido.k !== 'turno') P.responder(0); assert.equal(P.reserva, 0);
});
test('habilidades: caveiras ignoradas, Shielded, Bailout, Secured, Connections, Insight e Push (4B2f)', () => {
  const P = novo([4]), spin = P.M.nos.find(n => n.tema === 'spin').id, ice = P.M.nos.find(n => n.tema === 'ice').id; assert(!P.regras.semPerigo(spin)); ganha(P, 'ignora_spin'); assert(P.regras.semPerigo(spin) && !P.regras.semPerigo(ice)); ganha(P, 'ignora_outburst_ice'); assert(P.regras.semPerigo(ice));
  const aero = P.M.nos.filter(n => n.perigo === 'aerobrake' && P.M.viz[n.id].some(v => v.para === P.M.leo)).map(n => n.id); assert(aero.length >= 2); ganha(P, 'aeroleo'); assert(aero.every(n => P.regras.semPerigo(n))); ganha(P, 'shielded'); ganha(P, 'shielded'); assert.equal(P.escudo, 4); ganha(P, 'bailout'); assert.match(P.semCortes(), /Bailout/);
  ganha(P, 'secured'); P.anarquia = true; assert(P.temPriv('launchfees') && P.temPriv('felonious')); assert.equal(P.anarquia, true); P.anarquia = false; assert(!P.powersat); ganha(P, 'push'); assert(P.powersat); delegados(P, { equality: 1, honor: 2 }); P.lei = 'honor'; assert.match(P.semContrato('EA'), /lei ativa/); ganha(P, 'connections'); assert.equal(P.semContrato('EA'), null); assert.match(P.semContrato('IF'), /Connections/);
  const Q = novo([4]); ganha(Q, 'insight'); abre(Q); const t = Q.pedido.opcoes.find(o => o.k === 'insight').tipo, topo = Q.baralhos[t][0]; faz(Q, 'insight'); assert.notEqual(Q.baralhos[t][0], topo); assert.equal(op(Q, 'renda'), -1, 'anunciou pesquisa'); assert(op(Q, 'pesquisar') >= 0); assert.equal(op(Q, 'insight'), -1);
});
test('Transport leva carga pela estrada de buggy, e só por um caminho por ano', () => {
  const P = novo([4]); ganha(P, 'transport'); const [a, b] = P.M.buggy[1], x = P.baralhos.reactor.shift(); P.cria('posto1', a).cartas.push({ id: x, lado: 'f' }); P.p.posto1.ft = 2; abre(P); faz(P, o => o.via && o.id === x); assert.equal(P.p[P.ondeEsta(x)].no, b); assert.equal(P.transp.length, 1);
});
test('Tophat passa por um perigo de graça, uma vez por ano (4B2e)', () => {
  const P = novo([4]); P.ano = 1; da(P, nome('Hubris')); const it = P.perigo('a caveira'); let r = it.next(); const i = r.value.opcoes.findIndex(o => o.k === 'tophat'); assert(i >= 0); const a = P.aquas; r = it.next(i); assert(r.done && r.value === true); assert.equal(P.aquas, a); assert.equal(P.outrasSaidas().length, 0);
});
test('a política dá VP conforme a lei, e o Seniority Disk só vota no fim (O6, O7)', () => {
  const P = novo([4]); const [x, y] = P.M.nos.filter(n => n.site && n.site.tam > 4).map(n => n.id); for (const n of [x, y]) P.claims.add(n); P.fabricas.set(x, 0); P.colonias.add(x); delegados(P, { authority: 2, honor: 1 }); P.lei = 'authority'; const v = Object.fromEntries(TODAS.map(i => [i, P.vpDaLei(i)])); assert.deepEqual([v.freedom, v.authority, v.equality, v.unity, v.honor, v.centrist], [1, 2, 1, 2, 0, 0]); const l = P.placar().l; assert.equal(l.find(q => q.k === 'politica').vp, 2); assert.equal(l.find(q => q.k === 'delegados').vp, 3);
  const ruim = P.M.nos.find(n => P.pousoRuim(n.id)).id; P.claims.add(ruim); assert.equal(P.vpDaLei('individuality') >= 1, true); P.legado.equality = 4; const it = P.poeDisco(true); let r = it.next(); assert.equal(r.value.opcoes.length, 7); r = it.next(r.value.opcoes.findIndex(o => o.i === 'equality')); while (!r.done) r = it.next(0); assert.equal(P.lei, 'equality', '5 discos vencem 2 delegados');
});
test('toda combinação com o Módulo 4 joga, se desfaz e se refaz igual', async () => {
  const { joga } = await import('./joga-m4.js'); for (const m of [[4], [1, 4], [2, 4], [1, 2, 4]]) { const { P, c } = joga(5, m, 0); assert.deepEqual(criaCore(DADOS, c, P.respostas).log, P.log); }
});
test('todo contrato, lei e habilidade tem texto; nenhum baralho fica sem lugar que sirva', () => {
  for (const c of DADOS.m4.cartas) { assert(c.destino && c.f.img && c.regra.length, c.id); if (c.hab) assert(DADOS.m4.hab[c.hab][1].length > 20); if (c.ao) assert(DADOS.m4.ao[c.ao]); assert(c.hab || c.ao); } for (const i of TODAS) assert(IDEO[i].faz && IDEO[i].regra && IDEO[i].conta); assert.deepEqual(Object.values(PARES).flat().sort(), [...RODA].sort());
});
test('a dívida só conta no fim: o conselho não a desconta na reunião (4E2c, V6d)', () => {
  const P = novo([4]); P.ano = 2; da(P, nome('Mosquito')); const t = P.placar().total; assert.equal(P.vpConselho, t + 8); assert.equal(P.vpConselho, 3, 'dois delegados e o foguete no mapa');
});
test('o conselheiro joga com o Módulo 4 até o fim e sempre tem resposta', async () => {
  const { conselho } = await import('../motor/guia.js'); for (const [s, m] of [[3, [4]], [7, [1, 2, 4]]]) { const c = novaCore({ cenario: 'ceo', crew: ['CQ042', 'f'], semente: s * 7919 + 11, modulos: m }), P = criaCore(DADOS, c); let n = 0; while (!P.fim && n++ < 1500) { const a = conselho(P); assert(a && P.pedido.opcoes[a.i], `${s}, ano ${P.ano}: sem conselho em ${P.pedido.texto}`); assert(!/undefined|NaN|null|\[object/.test([a.t, ...a.pq].join()), a.t); P.responder(a.i); } assert(P.fim, 'andou em círculos'); assert(P.ano > 12); }
});
