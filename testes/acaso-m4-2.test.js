import test from 'node:test';
import { joga } from './joga-m4.js';
test('Módulo 4 ao acaso, em toda combinação: partidas 10 a 19', () => { for (let s = 10; s < 20; s++) for (const m of [[4], [1, 4], [2, 4], [1, 2, 4]]) for (const rica of [0, 1]) joga(s, m, rica); });
