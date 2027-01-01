import test from 'node:test';
import assert from 'node:assert/strict';
import { joga } from './joga-m2.js';
test('Módulo 2 ao acaso [1, 2], império 2: partidas 0 a 29', () => {
  const viu = new Set(); for (let s = 0; s < 30; s++) for (const k of joga(s, 2, [1, 2]).viu) viu.add(k); assert(viu.size > 15);
});
