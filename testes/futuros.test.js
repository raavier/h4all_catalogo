// Os Futures (1D): cada um na posição em que está pronto, o que acontece se o dado falha, o que eles dão de graça e a última reunião.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore, classeDe } from '../motor/modulos.js';
import { novaCore } from '../motor/core.js';
import { imperioF } from './imperio-f.js';

const nova = (x = {}) => criaCore(DADOS, novaCore({ crew: [DADOS.rfg.crews[1].id, 'f'], semente: 8, modulos: [1, 2], futuros: true, ...x })), op = (P, f) => P.pedido.opcoes.findIndex(f);
const tenta = (P, f, quem, passa = true) => {
  P.responder(op(P, o => o.k === 'futuro' && o.f === f)); if (P.pedido.opcoes[0].k === 'quem') P.responder(quem ? op(P, o => o.k === 'quem' && o.texto.includes(quem)) : 0);
  if (P.pedido.epico) { if (passa) P.responder(op(P, o => o.k === 'finao')); else { const d = P.d6; P.d6 = () => 1; P.responder(0); P.d6 = d; } } return P;
};
const VP = { spacefaring: 7, massbeam: 7, fusioncandle: 14, protium: 10, terraform: 8, beehive: 7, exoplanet: 12, goldenapples: 14, antimatter: 10, starwisp: 11, artificial: 10, seti: 10, secession: 7, secession10: 10, aerostat: 14, tno: 12, uplift: 12, lithiated: 14, miniblackhole: 10, newvenus: 12, footfall: 10 };

test('os Futures pedem os Módulos 1 e 2 juntos (1Da)', () => { assert.throws(() => classeDe([1], true)); assert.throws(() => classeDe([2], true)); assert(classeDe([2, 1], true)); assert.notEqual(classeDe([1, 2], true), classeDe([1, 2])); });
test('todo Future pode ser cumprido na posição certa, e vale os pontos da carta', () => {
  for (const f of Object.keys(DADOS.futuros)) { if (f === 'supremecult') continue; const P = imperioF(nova(), f); assert(op(P, o => o.k === 'futuro' && o.f === f) >= 0, f); tenta(P, f); assert.deepEqual(P.estrelas.map(e => e.f), [f]); const l = P.placar().l.find(x => x.k === 'futuros'); if (VP[f]) assert.equal(l.vp, VP[f], f); assert.equal(P.operou, f !== 'submariner', f); assert(op(P, o => o.k === 'futuro' && o.f === f) < 0, `${f} de novo`); }
});
test('o que falta aparece em cada Future, e nada aparece cumprido sem a carta roxa', () => { const P = nova(); for (const c of P.carta.values()) if (c.r?.futuro) { const q = P.pedidos(c.id); assert.equal(q.length, 2 + DADOS.futuros[c.r.futuro].req.length); assert(q.every(x => !x.ok && x.t)); } });
test('sem o lugar certo, o Future fica travado e diz por quê', () => { const P = imperioF(nova(), 'exoplanet'); P.claims.delete(P.M.porNome.get('Sedna')); P.it = P.jogo(); P.avanca(); const o = P.pedido.nao.find(x => x.k === 'futuro' && x.f === 'exoplanet'); assert.match(o.motivo, /uma Claim sua em Sedna/i); assert.equal(o.regra, '1D4c'); });
test('falhar mata o Human escolhido, e a carta do Future fica (1A6a)', () => {
  const P = tenta(imperioF(nova(), 'exoplanet'), 'exoplanet', null, false); assert.equal(P.estrelas.length, 0); assert.equal(P.fatalidades, 1); assert(P.frete); assert.equal(P.frete.c.lado, 'r');
  const Q = imperioF(nova(), 'goldenapples'); Q.colonias.add(Q.M.porNome.get('Kreutz Sungrazer')); Q.it = Q.jogo(); Q.avanca(); tenta(Q, 'goldenapples', 'A colônia', false); assert.equal(Q.fatalidades, 0); assert(!Q.colonias.has(Q.M.porNome.get('Kreutz Sungrazer')));
  const R = imperioF(nova(), 'terraform'), b = R.ancoradas().find(x => x.r); tenta(R, 'terraform', R.face(b.c).nome, false); assert(R.mao.includes(b.c.id)); assert(!R.ancoradas().some(x => x.r)); assert(R.frete);
});
test('Iceworms: tentar é ação livre, e falhar não o mata (2C4)', () => { const P = imperioF(nova(), 'submariner'), i = op(P, o => o.k === 'futuro'); assert(P.pedido.opcoes[i].livre); tenta(P, 'submariner', null, false); assert.equal(P.fatalidades, 0); assert(!P.operou); assert(P.emJogo().some(x => x.c.id === 'CO191')); });
test('os de fim de jogo só valem com tudo no lugar (1D2b)', () => { const P = tenta(imperioF(nova(), 'exoplanet'), 'exoplanet'), t = P.placar().total; P.claims.delete(P.M.porNome.get('Sedna')); assert.equal(P.placar().total, t - 13); P.claims.add(P.M.porNome.get('Sedna')); assert.equal(P.placar().total, t); });
test('Spacefaring dá 1 Colonist a mais, e os de isótopo dobram o reabastecimento', () => { const P = imperioF(nova(), 'spacefaring'), n = P.vagasColono; tenta(P, 'spacefaring'); assert.equal(P.vagasColono, n + 1); assert.equal(P.emJogo().length, n + 1); const Q = imperioF(nova(), 'protium'), no = [...Q.fabricas.keys()][0], a = Q.rendeIso(no); tenta(Q, 'protium'); assert.equal(Q.rendeIso(no), 2 * a); });
test('Mass Beam: o Powersat dá +2, e o Freighter voa com 3 (1D3c)', () => { const P = imperioF(nova(), 'massbeam'); tenta(P, 'massbeam'); P.powersatSempre = true; assert.equal(P.ctx.feixe, true); P.p.cargueiro = { no: P.M.leo, cartas: [{ id: 'CZ164', lado: 'v' }], ft: 0 }; P.sel = 'cargueiro'; assert.equal(P.ligadoNave().net, 3); });
test('Golden Apples: o Solar Flare não derruba mais nada (1D4e)', () => { const P = tenta(imperioF(nova(), 'goldenapples'), 'goldenapples'); P.d6 = () => 6; const n = JSON.stringify(P.p); for (const _ of P.evento('red')); assert.equal(JSON.stringify(P.p), n); assert.match(P.log.at(-1).t, /Solar Flare.*nada se perde/); });
test('Artificial Consciousness: vender não gasta a operação, quantas vezes quiser (1D5c)', () => { const P = tenta(imperioF(nova(), 'artificial'), 'artificial'); for (let i = 0; i < 2; i++) P.p.leo.cartas.push({ id: P.baralhos.robonaut.shift(), lado: 'v' }); P.it = P.jogo(); P.avanca(); P.responder(op(P, o => o.k === 'renda')); assert(P.operou); for (let i = 0; i < 2; i++) { const v = op(P, o => o.k === 'vender' && o.leo); assert(v >= 0); P.responder(v); } assert(P.operou); });
test('SETI, Aerostat e TNO: um Homestead de graça por ano; no TNO, sem carta preta', () => {
  for (const f of ['seti', 'aerostat', 'tno']) { const P = tenta(imperioF(nova(), f), f); if (f !== 'tno') P.p.leo.cartas.push({ id: P.baralhos.robonaut.shift(), lado: 'v' }); P.it = P.jogo(); P.avanca(); const n = P.colonias.size, h = () => op(P, o => o.k === 'homestead' && o.graca); assert(h() >= 0, f); P.responder(h()); while (P.pedido.k !== 'turno' && !P.pedido.opcoes.some(o => o.k === 'fim')) P.responder(0); assert.equal(P.colonias.size, n + 1, f); assert(!P.operou, f); assert(h() < 0, f); }
  const P = tenta(imperioF(nova(), 'seti'), 'seti'), b = P.baralhos.thruster[0]; const i = op(P, o => o.k === 'inspirar'); assert(i >= 0); P.responder(i); assert.equal(P.baralhos.thruster.at(-1), b); assert(op(P, o => o.k === 'inspirar') < 0);
});
test('New Venus destrói o cometa e Venus; as naves que partem para as estrelas não são fatalidade', () => { const P = imperioF(nova(), 'newvenus'), v = P.M.porNome.get('Venus Aerostat-Xity'), c = P.M.porNome.get('Comet Halley'); tenta(P, 'newvenus'); for (const n of [v, c]) { assert(P.busted.has(n)); assert(!P.fabricas.has(n) && !P.claims.has(n)); } for (const f of ['enzmann', 'lithiated']) { const Q = tenta(imperioF(nova(), f), f); assert.equal(Q.fatalidades, 0); assert(!Q.p.posto1); assert.equal(Q.moveis.length, 0); } });
test('Uplift gasta 20 Aquas, emancipa os Robots e só acontece uma vez, seja qual for a carta', () => { const P = imperioF(nova(), 'uplift'), a = P.aquas; tenta(P, 'uplift'); assert.equal(P.aquas, a - 24); assert(P.emancipados); assert(P.feito_('uplift')); assert(imperioF(nova(), 'secession10') && DADOS.futuros.secession10.mesmo === 'secession'); });
test('com Futures são 7 discos e 84 anos, e a última reunião cobra um Future em vez de VP (V6f)', () => {
  const P = nova(); assert.equal(P.cen.discos, 7); assert.equal(P.cen.max, 84); const Q = imperioF(nova(), 'terraform'); Q.discos = 1; Q.pilha = 6; Q.ano = 84; assert(Q.reuniao.futuro); assert.equal(Q.conselho(), true); assert(Q.demitido.futuro); assert.equal(Q.nivel(200).nome, 'Demitido');
  const R = tenta(imperioF(nova(), 'terraform'), 'terraform'); R.discos = 1; R.pilha = 6; R.ano = 84; assert.equal(R.conselho(), true); assert(!R.demitido); assert.deepEqual([50, 78, 95, 115].map(v => R.nivel(v).nome), ['Controversial', 'Good', 'Memorable', 'Legendary']);
});
