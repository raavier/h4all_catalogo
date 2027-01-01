import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Diamonds, TIPOS } from '../motor/diamonds.js';
import { oqueFicha, origem, pecas } from '../tela/textos.js';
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
  const t = oqueFicha(P, 'gema', g).missao; assert(t.includes(P.missoes[0].nome) && /1 de 3/.test(t), t); assert.equal(oqueFicha(P, 'vida').missao, null);
  const Q = nova('sail', 'waste'); Q.fichas = [{ tipo: 'isofuel', vp: 1, gotas: 0, esp: 'S' }]; assert.match(oqueFicha(Q, 'isofuel').missao, /1 de 1.*Se gastar/);
});
test('fichas: a letra e o lugar são os da própria ficha, e a que se foi não conta', () => {
  for (let s = 1; s <= 20; s++) { const P = nova(s % 2 ? 'sail' : 'rocket', 'completionist'), pega = no => { P.no = no; P.operou = false; P.descobre(); }, ls = [...P.fichasMapa.keys()].slice(0, 12); P.semente = s; for (const no of ls) pega(no);
    P.fichas.forEach((f, i) => { assert.equal(origem(P, f), ls[i]); assert.equal(P.M.nos[origem(P, f)].site.tipo, f.esp); }); const fora = P.fichas.splice(3, 1)[0], tem = new Set(P.fichas.map(f => f.esp)); P.fichas.forEach((f, i) => assert.equal(origem(P, f), ls[i < 3 ? i : i + 1])); assert(P.pegas.length === 12 && !P.fichas.includes(fora));
    const l = pecas(P, P.missoes[0]); assert.deepEqual(l.map(x => x.t).join(''), 'CMSDVH'); assert(l.every(x => x.ok === tem.has(x.t))); assert.equal(l.filter(x => x.ok).length, P.progresso(P.missoes[0]).feito); }
});
test('missões: as peças batem com o progresso do motor', () => {
  for (const [modo, ms] of Object.entries(DADOS.sd.missoes)) for (const m of ms) { const P = nova(modo, undefined), l = pecas(P, { ...m, feita: false }); if (!l) continue; assert.equal(l.filter(x => x.ok).length, P.progresso(m).feito); assert(l.every(x => x.t && (x.no != null || x.filtro)), m.id); P.fichas = [{ tipo: m.regra.tipo ?? 'gema', vp: 1, gotas: 0, esp: 'S' }]; assert.equal(pecas(P, { ...m, feita: false }).filter(x => x.ok).length, P.progresso(m).feito); }
});
