import test from 'node:test';
import { DADOS } from './base.js';
import { joga } from './joga-m2.js';
const fs = Object.keys(DADOS.futuros).filter(f => f !== 'supremecult');
test('Futures ao acaso: partidas 24 a 47', () => { for (let s = 24; s < 48; s++) joga(s, 0, [1, 2], fs[s % fs.length]); });
