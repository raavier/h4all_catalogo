import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Campanha, CENARIOS, nivel } from '../motor/campanha.js';
import { conselho } from '../motor/guia.js';

test('o conselheiro joga uma partida inteira de cada cenário e constrói fábrica', () => {
  for (const cenario of Object.keys(CENARIOS)) { const P = new Campanha(DADOS, { jogo: 'rfg', versao: 1, cenario, crew: ['CQ040', 'f'], semente: 31 }); let n = 0; while (!P.fim && n++ < 1500) { const c = conselho(P); assert(c && c.t && c.pq.length, P.pedido.k); P.responder(c.i); } assert(P.fim, cenario); assert(P.fabricas.size >= 1, `${cenario}: sem fábrica`); assert(nivel(P.fim.total, cenario).nome); }
});
