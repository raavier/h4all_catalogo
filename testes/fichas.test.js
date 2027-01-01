import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Diamonds, TIPOS } from '../motor/diamonds.js';
import { oqueFicha } from '../tela/textos.js';
const nova = (modo, missaoSail) => new Diamonds(DADOS, { modo, nave: modo === 'rocket' ? 'laser' : undefined, ritmo: 'livre', semente: 3, missaoSail });
const limpo = q => { assert(!/undefined|NaN|null|\[object/.test(q.texto + (q.missao ?? '')), q.texto); assert(q.texto.split(/[.!] /).length <= 4, q.texto); };

test('fichas: cada tipo diz o que é, na sail e no foguete', () => {
  for (const P of [nova('sail', 'alien'), nova('rocket', 'alien')]) for (const t of Object.keys(TIPOS)) for (const f of [undefined, { tipo: t, vp: 2, gotas: 0 }, { tipo: t, vp: 2, gotas: 2 }]) limpo(oqueFicha(P, t, f));
});
test('fichas: o texto promete só o que o motor deixa fazer', () => {
  for (const modo of ['sail', 'rocket']) for (const [esp, l] of Object.entries(DADOS.sd.fichas)) for (const x of l) {
    const P = nova(modo, 'alien'), f = { tipo: x.tipo, vp: x.vp, gotas: x.gotas || 0, esp }; P.fichas = [f]; const pode = P.descartes(true), t = oqueFicha(P, x.tipo, f).texto;
    assert.equal(/ou gaste/.test(t), pode.length > 0, `${modo}: ${t}`); if (pode[0]?.k === 'gota') assert(t.includes(`+${f.gotas} tanque`), t); if (pode[0]?.k === 'isofuel') assert(t.includes('+2 bonus burns'), t);
  }
});
test('fichas: a missão que conta aquele tipo aparece, com a conta', () => {
  const P = nova('sail', 'gemologist'), g = { tipo: 'gema', vp: 6, gotas: 0, esp: 'H' }; P.fichas = [g];
  assert.match(oqueFicha(P, 'gema', g).missao, /Space Gemologist.*1 de 3/); assert.equal(oqueFicha(P, 'vida').missao, null);
  const Q = nova('sail', 'waste'); Q.fichas = [{ tipo: 'isofuel', vp: 1, gotas: 0, esp: 'S' }]; assert.match(oqueFicha(Q, 'isofuel').missao, /1 de 1.*Se gastar/);
});
