import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Core, kpi, novaCore } from '../motor/core.js';
import { cadeias, motores, porque } from '../motor/cadeia.js';

const C = DADOS.core.cartas, acha = (nome, lado = 'f') => { const c = C.find(x => x[lado].nome.startsWith(nome)); assert(c, 'sem carta ' + nome); return c; };
const pega = (...l) => l.map(n => { const [nome, x] = [].concat(n), c = acha(nome), f = c.f; return { id: c.id, f: x === 'p' ? { ...f, ...f.pesado, pesado: undefined } : f }; });
const nova = (x = {}) => new Core(DADOS, novaCore({ crew: [DADOS.rfg.crews[1].id, 'f'], semente: 9, ...x }));

test('a cobrança do conselho é 0, 8, 18 e 30, e cada fatalidade soma 3 (V6c)', () => { assert.deepEqual([0, 1, 2, 3].map(n => kpi(n)), [0, 8, 18, 30]); assert.equal(kpi(1, 2), 14); });

test('77 cartas, 12 de cada tipo e 17 geradores; cada baralho começa pela metade', () => {
  assert.equal(C.length, 77); const n = Object.groupBy(C, c => c.tipo); for (const t in n) assert.equal(n[t].length, t === 'generator' ? 17 : 12, t);
  const P = nova(); for (const t of P.tipos) assert.equal(P.baralhos[t].length, t === 'generator' ? 8 : 6, t);
});

test('o D-T Gun e o MHD se sustentam um ao outro, e só os suportes do thruster mudam o motor (J1d, J5)', () => {
  const dt = acha('D-T Gun'), t = C.filter(c => c.tipo === 'thruster' && c.f.pede?.rea?.includes('burst')); assert(t.length); assert.equal(dt.f.pede.ger, 'p'); const mhd = C.find(c => c.tipo === 'generator' && c.f.pede?.rea?.includes('burst') && c.f.da.ger.includes('p')); assert(mhd, 'um gerador que pede o reator burst');
  const l = [dt, mhd].map(c => ({ id: c.id, f: c.f })), x = cadeias(l, dt.id, { zona: 2, semFrio: true }); assert(x.length); assert.deepEqual(new Set(x[0].ids), new Set([dt.id, mhd.id]));
});

test('sem suporte o motor não liga, e a razão diz o que falta', () => {
  const t = C.find(c => c.tipo === 'thruster' && c.f.pede?.ger === 'e'), l = [{ id: t.id, f: t.f }], m = motores(l, { zona: 2 }); assert(m.every(x => x.motivo)); assert.match(m[0].motivo, /gerador elétrico/);
  const pulsado = C.find(c => c.tipo === 'generator' && !c.f.da.ger.includes('e') && !c.f.pede); if (pulsado) assert.match(porque([...l, { id: pulsado.id, f: pulsado.f }], t.id, { zona: 2 }), /pulsado/);
});

test('a energia solar não chega a Neptune, a não ser com push (J3a)', () => {
  const g = C.find(c => c.tipo === 'generator' && c.f.mod?.solar && !c.f.pede); assert(g); const l = [{ id: g.id, f: g.f }]; assert.match(porque(l, g.id, { zona: 8 }), /Neptune/); assert.equal(porque(l, g.id, { zona: 8, push: true }), null); assert.equal(porque(l, g.id, { zona: 5 }), null);
});

test('o frio precisa bastar para a carta e todos os suportes dela; para industrializar não conta (J4b, I7g)', () => {
  const r = C.find(c => c.tipo === 'reactor' && c.f.pede?.term && !c.f.pede.ger), l = [{ id: r.id, f: r.f }]; assert.match(porque(l, r.id, { zona: 2 }), /frio/); assert(cadeias(l, r.id, { zona: 2, semFrio: true }).some(x => x.ok));
  const rad = C.filter(c => c.tipo === 'radiator' && !c.f.pede).sort((a, b) => b.f.pesado.frio - a.f.pesado.frio)[0]; if (rad.f.pesado.frio >= r.f.pede.term) assert.equal(porque([...l, { id: rad.id, f: { ...rad.f, ...rad.f.pesado } }], r.id, { zona: 2 }), null);
});

test('os eventos vêm a cada 2 anos, e as seasons seguem a ordem azul, amarela, vermelha', () => {
  const P = nova(); assert.equal(P.seasonDe(1), 'blue'); assert.equal(P.seasonDe(3), 'yellow'); assert.equal(P.seasonDe(7), 'red'); assert.equal(P.seasonDe(11), 'blue'); assert.equal(P.seasonDe(13), 'blue');
  while (!P.fim && P.ano < 12) P.responder(P.pedido.opcoes.findIndex(o => o.k === 'fim') >= 0 ? P.pedido.opcoes.findIndex(o => o.k === 'fim') : 0); assert.equal(P.log.filter(l => /^Evento/.test(l.t)).length >= 5, true);
});

test('quem não faz nada é demitido na segunda reunião; no Altruism o jogo vai até o ano 48', () => {
  const anda = P => { let n = 0; while (!P.fim && n++ < 400) { const j = P.pedido.opcoes.findIndex(o => o.k === 'fim'); P.responder(j < 0 ? 0 : j); } return P; }, a = anda(nova()); assert.equal(a.demitido?.ano, 24); assert.equal(a.fim.nivel.nome, 'Demitido'); const b = anda(nova({ cenario: 'altruismo' })); assert.equal(b.demitido, null); assert.equal(b.ano, 48);
});

test('o risco do Radiation Belt: dado menos net thrust, mais 2 na season vermelha, contra a Rad-Hard (H10)', () => {
  const P = nova(), c = C.find(x => x.f.rad === 4 && x.tipo !== 'radiator' && x.f.hab !== 'imune'), cs = [{ id: c.id, lado: 'f' }], n = (net, t) => P.riscoCinto(net, t, cs).filter(l => l.length).length; assert.equal(n(0, 1), 2); assert.equal(n(2, 1), 0); assert.equal(n(0, 7), 4); assert.equal(n(5, 7), 0);
});

test('a pesquisa traz os suportes que a carta pede, a 1 Aqua cada (I2g)', () => {
  const P = nova(); for (const t of P.tipos) { const r = P.pesquisa(t), p = P.carta.get(r.ids[0]).f.pede ?? {}; assert.equal(r.ids.length, 1 + !!(p.ger && t !== 'generator') + !!(p.rea && t !== 'reactor') + !!(p.term && t !== 'radiator')); }
});
