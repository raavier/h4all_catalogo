// As regras do Módulo 1, uma a uma: limites, carga, frota, isótopo, elevadores e pontos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore, classeDe } from '../motor/modulos.js';
import { conselho } from '../motor/guia.js';
import { Core, novaCore } from '../motor/core.js';

const M1 = DADOS.m1, E = M1.elevadores, nova = (x = {}) => criaCore(DADOS, novaCore({ crew: [DADOS.rfg.crews[1].id, 'f'], semente: 9, modulos: [1], ...x }));
const refaz = P => { P.it = P.jogo(); P.ano = 0; P.avanca(); return P; }, tem = (P, f) => P.pedido.opcoes.find(f), nega = (P, f) => P.pedido.nao.find(f);
/** Uma partida com fábrica em `no` e o Freighter `id` nela. */
const comFrete = (id, no = E[0][0], lado = 'v') => { const P = nova(); P.claims.add(no); P.fabricas.set(no, 0); for (const t in P.baralhos) P.baralhos[t] = P.baralhos[t].filter(x => x !== id); P.p.cargueiro = { no, cartas: [{ id, lado }], ft: 0 }; P.grande = no; return refaz(P); };
const FR = M1.cartas.filter(c => c.tipo === 'freighter'), GW = M1.cartas.filter(c => c.tipo === 'gw');

test('sem módulo a partida é a do Core; com ele, entram 7 GW Thrusters e 7 Freighters', () => {
  assert.equal(classeDe([]), Core); assert(!criaCore(DADOS, novaCore({ crew: [DADOS.rfg.crews[1].id, 'f'] })).baralhos.freighter); assert.equal(GW.length, 7); assert.equal(FR.length, 7); const P = nova(); assert(P.baralhos.gw.length && P.baralhos.freighter.length);
});
test('só se tem 1 Freighter e 1 GW Thruster (1A4)', () => { const P = nova(); for (const t of ['gw', 'freighter']) { assert(!P.pesquisa(t).motivo); P.mao.push(P.baralhos[t].shift()); assert.match(P.pesquisa(t).motivo, /só pode ter 1/); } });
test('não existe Delivery (1A9), e a razão aparece', () => { const P = comFrete(FR[0].id); assert(!tem(P, o => o.k === 'entregar')); const n = nega(P, o => o.k === 'entregar'); if (n) assert.match(n.motivo, /não existe Delivery/); });
test('o limite de carga não conta a massa do Freighter', () => {
  for (const c of FR) { const P = comFrete(c.id), no = P.p.cargueiro.no, f = P.frete.f; assert.equal(P.carga(), 0); assert.equal(P.naoCabe(f.carga, no), null, f.nome); assert.match(P.naoCabe(f.carga + 1, no), /limite de carga/); if (f.soFabrica) assert.match(P.naoCabe(1, P.M.leo), /Factory Loading Only/); }
});
test('o Freighter não gasta combustível, e a promoção faz toda fábrica voar (1B6)', () => {
  for (const c of FR) { const P = comFrete(c.id); P.sel = 'cargueiro'; const l = P.ligadoNave(P.motoresNave()[0]); assert(l && l.net >= 1, c.v.nome); assert.equal(P.frota, false); assert.equal(P.naves().filter(n => n.nave === 'cubo').length, 0); }
  const P = comFrete(FR[0].id, E[0][0], 'r'); P.claims.add(E[1][0]); P.fabricas.set(E[1][0], 0); assert.equal(P.frota, true); assert.equal(P.naves().filter(n => n.nave === 'cubo' && !n.motivo).length, 1); P.colonias.add(E[1][0]); assert.match(P.naves().find(n => n.nave === 'cubo').motivo, /colônia/);
});
test('a carga de um Freighter perdido fica num posto; sem vaga, volta para a mão', () => {
  for (const cheio of [false, true]) { const P = comFrete(FR[0].id), s = P.p.cargueiro, id = P.baralhos.robonaut.shift(); s.cartas.push({ id, lado: 'v' }); if (cheio) for (const d of ['posto1', 'posto2']) { P.p[d] = { no: P.M.leo, cartas: [{ id: P.baralhos.refinery.shift(), lado: 'f' }], ft: 0 }; } P.perde('cargueiro', s.cartas[0]); assert.equal(P.p.cargueiro, null); assert(!P.fabricas.has(E[0][0])); assert(P.mao.includes(FR[0].id)); if (cheio) assert(P.mao.includes(id)); else assert(P.p.posto1.cartas.some(c => c.id === id)); }
});
test('promover pede uma colônia sua com a letra ou a marca da carta', () => {
  for (const c of [...GW, ...FR]) { const P = nova(), x = { id: c.id, lado: 'v' }, bons = P.M.nos.filter(n => n.site).filter(n => { P.colonias.add(n.id); const m = P.semPromover(x, n.id); P.colonias.delete(n.id); return !m; }); assert(bons.length, c.v.nome); assert.match(P.semPromover(x, bons[0].id), /colônia/); assert.match(P.semPromover(x, P.M.leo), /não está num site/); }
});
test('o isótopo só sai da fábrica com a letra do seu GW Thruster', () => {
  const g = GW.find(c => c.esp !== 'any'), P = nova(), ok = P.M.nos.find(n => n.site?.tipo === g.esp).id, nao = P.M.nos.find(n => n.site && n.site.tipo !== g.esp).id; for (const no of [ok, nao]) { P.claims.add(no); P.fabricas.set(no, 0); } P.isoTipo = g.esp; refaz(P); assert(tem(P, o => o.k === 'isotopo' && o.no === ok)); assert(!tem(P, o => o.k === 'isotopo' && o.no === nao));
});
test('o elevador dobra o preço da fábrica no fim, e cubo solto vale 1 VP', () => {
  const i = E.findIndex(e => e.every(n => new Core(DADOS, novaCore({ crew: [DADOS.rfg.crews[1].id, 'f'] })).M.nos[n].site)), P = nova(), antes = (P.claims.add(E[i][0]), P.fabricas.set(E[i][0], 0), P.placar().total); P.elev.add(i); assert.equal(P.placar().total - antes, P.preco(P.M.nos[E[i][0]].site.tipo));
  const Q = comFrete(FR[0].id, E[0][0], 'r'), v = Q.placar().total; Q.moveis.push({ no: Q.M.leo, cartas: [], ft: 0 }); assert.equal(Q.placar().total, v + 1);
});
test('o conselheiro joga com o Módulo 1 até o fim, sempre com uma opção que existe', () => {
  for (const s of [4, 9]) { const P = nova({ semente: s * 31 + 5 }); let n = 0; while (!P.fim && n++ < 900) { const d = conselho(P); if (d) assert(d.i >= 0 && d.i < P.pedido.opcoes.length && d.t, 'conselho sem opção'); P.responder(d?.i ?? Math.max(0, P.pedido.opcoes.findIndex(o => o.passa))); } assert(P.fim); }
});
test('o Freighter voa mesmo sem um foguete no mapa', () => {
  const P = comFrete(FR.find(c => c.esp === 'V').id, E[2][1]); assert.equal(P.p.foguete, null); assert.equal(P.nave, 'cargueiro'); const de = P.p.cargueiro.no, i = P.pedido.opcoes.findIndex(o => o.k === 'passo'); assert(i >= 0); P.responder(i); while (P.pedido.k === 'perigo') P.responder(P.pedido.opcoes.findIndex(o => o.k === 'finao')); assert.notEqual(P.p.cargueiro.no, de);
});
