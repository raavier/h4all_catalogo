import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { jogaX } from './joga-x.js';
test('Exodus completo ao acaso: partidas 18 a 23, e as do começo se refazem iguais', () => {
  const viu = new Set(); for (let s = 18; s < 24; s++) { const rico = s % 6 !== 0, { P, c, viu: v } = jogaX(s, rico); for (const x of v) viu.add(x); if (!rico) assert.deepEqual(criaCore(DADOS, c, P.respostas).log, P.log); }
  for (const k of ['implantar', 'chip', 'aceita']) assert(viu.has(k), `nunca aconteceu: ${k}`);
});
