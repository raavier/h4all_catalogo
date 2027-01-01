import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { criaCore } from '../motor/modulos.js';
import { joga } from './joga-m1.js';
test('Módulo 1 ao acaso, do começo: 40 partidas sem quebrar, e se refazem iguais', () => { for (let s = 0; s < 40; s++) { const { P, c } = joga(s); if (s % 8 === 0) assert.deepEqual(criaCore(DADOS, c, P.respostas).log, P.log); } });
