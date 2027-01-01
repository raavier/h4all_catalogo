// O conselheiro joga partidas inteiras com o Módulo 2, com o 1. Em dois arquivos, para os dois rodarem ao mesmo tempo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { conselho } from '../motor/guia.js';
import { novaCore } from '../motor/core.js';
test('o conselheiro joga até o fim com o Módulo 2, com o 1, e ancora a casa', () => {
  let casas = 0; for (let s = 0; s < 4; s++) { const P = criaCore(DADOS, novaCore({ crew: [DADOS.rfg.crews[s].id, 'f'], semente: s * 31 + 5, modulos: [1, 2] })); let n = 0; while (!P.fim && n++ < 900) { const d = conselho(P), i = d?.i ?? P.pedido.opcoes.findIndex(o => o.passa); assert(!d || P.pedido.opcoes[d.i], 'conselho sem opção'); if (d) assert(!/undefined|null|NaN/.test(d.t + d.pq), d.t + d.pq); P.responder(Math.max(0, i)); } assert(P.fim, `${s} não acabou`); casas += !!P.home; } assert(casas >= 2, `só ${casas} casas`);
});
