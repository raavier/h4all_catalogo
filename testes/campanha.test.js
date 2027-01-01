import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Campanha } from '../motor/campanha.js';
import { alcance, sai, liga, viagens } from '../motor/voo.js';
import { conselho } from '../motor/guia.js';
import { U, abastece } from '../motor/regua.js';
import { ZONAS } from '../motor/mapa.js';
import * as T from '../tela/textos-campanha.js';
const R = DADOS.rfg, novo = (x = {}) => new Campanha(DADOS, { jogo: 'rfg', versao: 1, cenario: 'felicidade', crew: ['CQ042', 'f'], semente: 9, ...x });
const por = n => [...R.cartas, ...R.crews].find(c => c.f.nome === n || c.v.nome === n), faz = (P, f) => { const i = P.pedido.opcoes.findIndex(typeof f === 'string' ? o => o.k === f : f); assert(i >= 0, `sem opção ${f} em: ${P.pedido.opcoes.map(o => o.k).join()}`); P.responder(i); };
/** Põe cartas e fichas direto no lugar, para testar uma regra só. Depois, refaz a lista de opções. */
const monta = (P, { no, cartas, tanques = 0, crew = true, aquas }) => { P.p.leo.cartas = crew ? [] : P.p.leo.cartas; const cs = cartas.map(([n, lado = 'f']) => { const id = por(n).id; for (const t in P.baralhos) P.baralhos[t] = P.baralhos[t].filter(x => x !== id); return { id, lado }; }); if (crew) cs.push({ id: P.crew.id, lado: P.crew.lado }); P.p.foguete = { no, cartas: cs, ft: 0, wet: U, cor: 'agua' }; P.p.foguete.wet = tanques ? abastece(P.seco, tanques).wet : P.seco; if (aquas != null) P.p.leo.ft = aquas; P.ligaSozinho(); faz(P, 'fim'); return P; };
const site = (P, n) => P.M.porNome.get(n);

test('dados: 36 patentes e 6 Crews, todas com as habilidades explicadas', () => {
  for (const c of [...R.cartas, ...R.crews]) for (const l of ['f', 'v']) { const f = c[l]; assert(f.nome && f.massa >= 0 && f.img, c.id); if (f.hab) assert(R.hab[f.hab]?.[1], `${f.nome}: ${f.hab}`); if (f.tri) assert(f.tri.c[1] > 0); } assert.equal(new Set(R.cartas.map(c => c.id)).size, 36); assert.equal(R.glorias.length, ZONAS.length);
});
test('net thrust: a soma das partes é o total, em toda carta, zona e peso', () => {
  const P = novo(); for (const c of [...R.cartas, ...R.crews]) for (const l of ['f', 'v']) if (c[l].tri) for (const no of [P.M.leo, site(P, 'Ceres: Occator salts') ?? site(P, 'Deimos')]) for (const w of [3, 9, 20]) { const n = liga(P.M, { no, wet: w * U, seco: U, cor: 'agua' }, { id: c.id, nome: c[l].nome, tri: c[l].tri, ab: 0 }, P.ctx); if (n.motivo) continue; assert.equal(n.net, n.partes.reduce((a, p) => a + p.v, 0)); }
});
test('pesquisar, vender, lançar e abastecer: a conta do dinheiro', () => {
  const P = novo(); assert.equal(P.aquas, 6); faz(P, o => o.k === 'pesquisar' && o.tipo === 'thruster'); assert.equal(P.mao.length, 1); assert.equal(P.aquas, 6); assert(!P.podeDesfazer, 'a próxima carta apareceu'); assert(!P.pedido.opcoes.some(o => o.k === 'renda'), 'uma operação por ano');
  faz(P, 'fim'); const m = P.carta.get(P.mao[0]).f.massa; faz(P, 'boost'); faz(P, o => o.k === 'boost'); faz(P, 'pronto'); assert.equal(P.aquas, 6 - m + 1, 'NASA: Launch Fees'); faz(P, 'fim'); faz(P, o => o.k === 'pesquisar' && o.tipo === 'refinery'); faz(P, 'fim'); const a = P.aquas; faz(P, 'vender'); assert.equal(P.aquas, a + 3);
});
test('mão cheia não pesquisa, a não ser com Skunkworks', () => {
  for (const [crew, pode] of [[['CQ042', 'f'], false], [['CQ039', 'f'], true]]) { const P = novo({ crew }); for (let i = 0; i < 4; i++) { faz(P, 'pesquisar'); faz(P, 'fim'); } assert.equal(P.pedido.opcoes.some(o => o.k === 'pesquisar'), pode); if (!pode) assert.match(P.pedido.nao.find(o => o.k === 'pesquisar').motivo, /4 cartas na mão/); }
});
test('pousar e decolar: o net thrust tem de passar do tamanho; com o motor fraco, o motivo diz isso', () => {
  const P = monta(novo({ crew: ['CQ039', 'f'] }), { no: novo().M.leo, cartas: [['Hall Effect']], tanques: 3 }), lua = P.M.nos.find(n => n.site && /shackleton/i.test(n.site.nome)).id, n = P.ligado(); assert(n.net <= P.M.nos[lua].site.tam); assert(!alcance(P.M, n, sai(P.no, n), P.regras).has(lua)); assert.match(T.porqueNao(P, lua).join(' '), /net thrust maior que o tamanho do site/);
});
test('prospectar: gotas, tamanho 6 garantido, Busted e a fábrica com preço caindo', () => {
  const P = monta(novo(), { no: site(novo(), 'Mars: Arsia Mons caves'), cartas: [['Blackbody-pumped Laser'], ['Carbo-Chlorination']] }), no = P.no; faz(P, o => o.k === 'gloria'); faz(P, 'prospectar'); if (P.pedido.k === 'alvos') { faz(P, o => o.k === 'alvo' && o.no === no); faz(P, 'pronto'); }
  assert(P.claims.has(no)); faz(P, 'fim'); faz(P, 'industrializar'); assert(P.fabricas.has(no)); assert.deepEqual(P.mao.length, 2); const C = P.M.nos[no].site.tipo; assert.equal(P.preco(C), 8); assert.equal(P.placar().total, 1 + 8 + 1); faz(P, 'colonia'); assert.equal(P.crewEm(), 'leo'); assert.equal(P.guardadas[0].vp, 1);
});
test('glória: vale mais se a Crew voltar a LEO', () => {
  const P = monta(novo(), { no: site(novo(), 'Deimos'), cartas: [['Hall Effect']], tanques: 9, aquas: 20 }); faz(P, 'gloria'); let g = 0; while (!P.guardadas.length && g++ < 200) { const c = conselho(P); P.responder(c.i); } assert.equal(P.no, P.M.leo); assert.deepEqual(P.guardadas, [{ zona: 3, vp: R.glorias[3] }]);
});
test('perigo: com 1, as cartas voltam para a mão e a Crew para LEO; FINAO evita o dado', () => {
  let perdeu = 0, passou = 0; for (let s = 0; s < 30; s++) { const P = novo({ semente: s }); monta(P, { no: P.M.leo, cartas: [['Hall Effect']], tanques: 5, aquas: 8 }); const it = P.perigo('teste'), q = it.next(); assert.equal(q.value.opcoes.length, 2); const antes = P.mao.length, r = it.next(0); if (r.value) { passou++; continue; } perdeu++; assert.equal(P.p.foguete, null); assert.equal(P.mao.length, antes + 1); assert.equal(P.crewEm(), 'leo'); } assert(perdeu > 0 && passou > perdeu);
  const P = novo(); monta(P, { no: P.M.leo, cartas: [['Hall Effect']], aquas: 8 }); const it = P.perigo('teste'); it.next(); assert.equal(it.next(1).value, true); assert.equal(P.aquas, 4);
});
test('o que o mapa diz bate com o que o motor deixa; todo lugar tem uma explicação inteira', () => {
  for (const [cartas, t] of [[[['Hall Effect']], 0], [[['Hall Effect']], 4], [[['Photon Kite Sail']], 2]]) {
    const P = novo({ crew: ['CQ038', 'f'] }); monta(P, { no: P.M.leo, cartas, tanques: t }); const A = new Set(); for (const m of P.motores()) { const n = P.ligado(m); if (!n.motivo) for (const k of alcance(P.M, n, sai(P.no, n), P.regras).keys()) A.add(k); }
    for (const n of P.M.nos) { assert(T.oque(P, n.id).length > 30); if (n.site) assert(T.oSite(P, n.id).length); if (A.has(n.id) || n.id === P.no) continue; if (n.id % 4 && !n.site) continue; const q = T.porqueNao(P, n.id); assert(q.length && !/undefined|NaN|null/.test(q.join()), P.nome(n.id)); assert(!q.includes('Não há rota com os burns e o combustível deste ano.'), `${P.nome(n.id)}: motivo vago`); if (n.site && n.z <= 5) assert(!/Nenhum caminho/.test(q.join()), `${P.nome(n.id)}: diz que não há caminho`); }
  }
});
test('cartas: cada lado de cada carta se explica', () => { const P = novo(); for (const c of [...R.cartas, ...R.crews]) { assert(T.paraQue(P, c).length); for (const l of ['f', 'v']) { const x = T.lado(P, c, l).join(' '); assert(!/undefined|NaN|null/.test(x), x); } } });
