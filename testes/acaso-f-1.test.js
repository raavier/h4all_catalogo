import test from 'node:test';
import { DADOS } from './base.js';
import { joga } from './joga-m2.js';
const fs = Object.keys(DADOS.futuros).filter(f => f !== 'supremecult');
test('Futures ao acaso: partidas 0 a 23', () => { for (let s = 0; s < 24; s++) joga(s, 0, [1, 2], fs[s % fs.length]); });
