import test from 'node:test';
import assert from 'node:assert/strict';
import { joga } from './joga-m1.js';
test('Módulo 1 ao acaso, com império pronto: partidas 0 a 44, e tudo do módulo acontece', () => {
  const viu = new Set(), log = []; for (let s = 0; s < 45; s++) { const x = joga(s, true); for (const k of x.viu) viu.add(k); log.push(...x.P.log.map(l => l.t)); }
  for (const k of ['nave', 'promover', 'isotopo', 'elevador', 'trocacubo', 'produzir', 'passo']) assert(viu.has(k), 'nunca aconteceu: ' + k); for (const re of [/saiu do lugar/, /o cubo pousou na sua Claim/, /pelo elevador|→/, /ficou num posto/]) assert(log.some(t => re.test(t)), 'nunca aconteceu: ' + re);
});
