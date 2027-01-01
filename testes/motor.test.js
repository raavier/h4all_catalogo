import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Mapa } from '../motor/mapa.js';
import * as R from '../motor/regua.js';
import { alcance, viagens, parado, netThrust, avalia } from '../motor/viagem.js';
import { Diamonds } from '../motor/diamonds.js';
const M = new Mapa(DADOS.mapa), SD = DADOS.sd, sail = SD.naves.sail, [electric, laser, nuclear] = SD.naves.rocket, U = R.U;
const por = t => M.nos.find(n => n.nome === t || n.site?.nome === t).id, EMERGE = (no, nave = sail, wet = 8 * U) => parado(no, netThrust(M, nave, no, wet).total, wet);

test('régua: os exemplos do manual', () => {
  const e = (w, d, n) => R.escreve(R.gasta(w, d * U, n));
  assert.equal(e(8 * U, 3, 3), '6½'); assert.equal(e(8 * U, 2, 15), '2⅚'); assert.equal(R.passos(5 * U, 3 * U), 7); // electric: 5 com 7 passos até vazio
  assert.equal(R.escreve(R.gasta(R.gasta(8 * U, 3 * U, 3), 3 * U, 3)), '5⅓'); assert.equal(R.gasta(2 * U + 12, 2 * U, 3), null);
  assert.equal(R.escreve(R.abastece(7.5 * U, 7).wet), '14'); assert.equal(R.classe(20 * U).nome, 'tug'); assert.equal(R.classe(8 * U).nome, 'scout'); assert.equal(R.classe(R.gasta(8 * U, 2 * U, 9)).nome, 'probe');
  assert.equal(R.abastece(31 * U, 4).postos, 1); for (const c of R.CASAS) if (c < 32 * U) assert(R.abastece(c, 1).wet > c, R.escreve(c));
});
test('a hora do relógio bate com a impressa nas cartas de missão', () => {
  for (const [s, h] of [['Eureka', '3:30'], ['Icarus', '10:00'], ['Venus Aerostat-Xity', '6:45'], ['Europa: Conamara chaos', '9:30'], ['Comet Hartley 2', '9:15'], ['Comet Borrelly', '12:00'], ['Comet Holmes', '1:00'], ['Ariadne', '10:15'], ['Comet Halley', '10:00'], ['Hermes A', '7:30'], ['Flyby de Saturn', '8:30']]) { const m = x => x.split(':').reduce((a, b) => a * 60 + +b, 0), d = Math.abs(m(M.onde(por(s)).split(',')[0]) - m(h)) % 720; assert(Math.min(d, 720 - d) <= 45, `${s}: ${M.onde(por(s))}, carta ${h}`); }
});
test('mapa: os exemplos de movimento do manual', () => {
  const leo = alcance(M, sail, EMERGE(M.leo)); // sail com 2 burns
  assert(leo.has(por('GEO'))); assert.equal(leo.get(por('GEO'))[0].gastos, 2); assert(leo.has(por('L5 Earth-Luna')));
  assert.equal(leo.get(por('L2 Sol-Earth'))[0].gastos, 2); assert(!leo.has(por('Deimos')));
  const geo = alcance(M, sail, EMERGE(por('GEO'))); assert(geo.get(por('Deimos'))[0].gastos <= 2);
  // o ângulo reto da rota vermelha: L2, um Hohmann, e dali a L2 Sol-Mars sem outro burn, pelo preço de um pivô
  let e = EMERGE(por('GEO')); const ida = ['L2 Sol-Earth', 'Hohmann perto de L2 Sol-Earth', null, null, 'L2 Sol-Mars', 'Deimos'], gasto = [0, 0, 2, 2, 2, 2]; const red = [957, 960, 977, 990, 999, 991];
  red.forEach((no, i) => { const v = M.viz[e.no].find(x => x.para === no), a = avalia(M, sail, e, v); assert(a.pode, a.motivo); e = { ...e, no, entrou: v.rota, burns: e.burns - a.doThrust, gastos: e.gastos + a.doThrust }; assert.equal(e.gastos, gasto[i]); if (ida[i]) assert.equal(M.nome(no), ida[i]); });
  // electric: LEO, 3 burns e o flyby de Marte, que dá o quarto
  const el = alcance(M, electric, EMERGE(M.leo, electric)); assert.equal(el.get(por('Flyby de Mars'))[0].gastos, 3); assert.equal(R.escreve(el.get(por('Flyby de Mars'))[0].wet), '6½'); assert.equal(el.get(por('Flyby de Mars'))[0].bonus, 1);
});
test('motivos: cada passo negado diz por quê, com a regra', () => {
  const e = EMERGE(M.leo), vistos = new Set();
  for (const n of M.nos) for (const v of M.viz[n.id]) for (const ent of [null, ...M.viz[n.id].map(x => x.rota)]) for (const burns of [0, 1, 5]) { const a = avalia(M, nuclear, { ...e, no: n.id, entrou: ent, burns, wet: 3 * U }, v, { volta: false }); if (!a.pode) { assert(a.motivo.length > 20 && /^i[A-I]/.test(a.regra)); assert(!/undefined|NaN/.test(a.motivo), a.motivo); vistos.add(a.cod); } }
  assert.deepEqual([...vistos].sort(), ['burns', 'combustivel', 'leo', 'pontilhada', 'volta']);
});
test('viagens: nunca pior que o alcance de um turno, e todo site com ficha tem rota', () => {
  for (const [nave, lim] of [[sail, 3], [electric, 4], [laser, 4], [nuclear, 4]]) {
    const e = EMERGE(M.leo, nave), a = alcance(M, nave, e), v = viagens(M, nave, e, { maxTurnos: 20 });
    for (const [no] of a) if (no !== M.leo) assert.equal(v.resumo(no)?.turnos, 1, M.nome(no));
    for (const n of M.nos) if (n.site && n.z <= lim) assert(v.tem(n.id), `${nave.nome} não chega a ${n.site.nome}`);
  }
});
const joga = (config, escolhe) => { const P = new Diamonds(DADOS, config); let n = 0; while (!P.fim && n++ < 4000) P.responder(escolhe(P, P.pedido.opcoes)); return P; };
const dado = s => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
function invariantes(P) {
  const t = P.log.map(l => l.t).join(' '); assert(!/undefined|NaN|\[object/.test(t), t.match(/.{30}(undefined|NaN|\[object).{20}/)?.[0]);
  assert(P.wet >= P.seco && P.wet <= 32 * U); assert.equal(P.pegas.length + P.fichasMapa.size, P.foguete ? 82 : 30); if (P.voltou) assert(P.fichas.length >= 4);
}
test('partidas ao acaso: 300 chegam ao fim ou ao limite sem quebrar, e se refazem iguais', () => {
  for (let s = 1; s <= 300; s++) {
    const r = dado(s), c = s % 2 ? { modo: 'sail', ritmo: 'dificil', semente: s } : { modo: 'rocket', nave: ['electric', 'laser', 'nuclear'][s % 3], ritmo: 'dificil', semente: s };
    const P = joga(c, (P, o) => { const l = o.map((x, i) => i).filter(i => o[i].k !== 'fim' || r() < .3); return l[Math.floor(r() * l.length)] ?? 0; }); assert(P.fim, 'não acabou'); invariantes(P);
    if (s % 20 === 0) { const Q = new Diamonds(DADOS, c, P.respostas); assert.deepEqual(Q.log, P.log); assert.deepEqual(Q.fim, P.fim); }
  }
});
test('desfazer: passos voltam; o dado e a ficha, não', () => {
  const P = new Diamonds(DADOS, { modo: 'sail', ritmo: 'livre', semente: 5 }); const i = P.pedido.opcoes.findIndex(o => o.k === 'passo'); assert.equal(P.espia(i), null); P.responder(i); assert(P.podeDesfazer); P.desfazer(); assert.equal(P.no, P.M.leo);
});
