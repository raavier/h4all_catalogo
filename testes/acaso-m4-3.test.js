import test from 'node:test';
import { joga } from './joga-m4.js';
test('Módulo 4 ao acaso, em toda combinação: partidas 20 a 29', () => { for (let s = 20; s < 30; s++) for (const m of [[4], [1, 4], [2, 4], [1, 2, 4]]) for (const rica of [0, 1]) joga(s, m, rica); });
