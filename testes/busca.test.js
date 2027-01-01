import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Diamonds } from '../motor/diamonds.js';
import { Mapa } from '../motor/mapa.js';
import { lugaresDaMissao } from '../tela/textos.js';
import { procura, montaGrupos, filtra } from '../tela/busca.js';
const M = new Mapa(DADOS.mapa), nomes = t => procura(M, t).map(n => M.nome(n));

test('busca: pedaço do nome, sem ligar para acento, maiúscula ou apóstrofo', () => {
  for (const t of ['cruithne', 'CRUI', 'ithn', ' Crúithné ']) assert.equal(nomes(t)[0], 'Cruithne', t); assert.equal(nomes('hiiaka')[0], "Hi'iaka"); assert.deepEqual(nomes('   '), []); assert.deepEqual(nomes('xyzw'), []);
  assert(nomes('marte').includes('Deimos') === false && nomes('marte').some(n => n.startsWith('Mars'))); assert(nomes('cometa halley').includes('Comet Halley')); assert(nomes('sol mars l2').includes('L2 Sol-Mars'));
  for (const n of M.nos) if (n.site) assert(procura(M, n.site.nome).includes(n.id), n.site.nome);
});
test('filtros: dentro das letras basta uma; entre grupos vale tudo; filtro parado não conta', () => {
  const site = n => M.nos[n].site, I = { A: new Map([[M.porNome.get('Deimos'), [{ perigos: 1 }]]]), agua: n => site(n)?.agua ?? 0, seguro: () => true, tem: [] }, g = montaGrupos(M, I), f = (...k) => filtra(M, g, x => k.includes(x));
  assert.equal(f(), null); assert.equal(f('letraM').length, M.nos.filter(n => n.site?.tipo === 'M').length); const cm = f('letraM', 'letraC', 'agua'); assert(cm.length > 5 && cm.every(n => 'MC'.includes(site(n).tipo) && site(n).agua > 0));
  assert.deepEqual(f('chega'), [M.porNome.get('Deimos')]); assert.deepEqual(f('chega', 'seguro'), []); assert(f('zona3', 'zona2').every(n => [2, 3].includes(M.nos[n].z)));
  const p = montaGrupos(M, { ...I, semMover: 'já se moveu' }); assert.equal(filtra(M, p, x => x === 'chega'), null);
});
test('missões: todo lugar apontado serve mesmo, e quem não depende do lugar diz isso', () => {
  for (const [modo, l] of Object.entries(DADOS.sd.missoes)) for (const m of l) {
    const P = new Diamonds(DADOS, { modo, nave: modo === 'rocket' ? 'electric' : undefined, ritmo: 'livre', semente: 9 }), q = lugaresDaMissao(P, { ...m, feita: false }), r = m.regra, ls = P.M.nos.filter(n => q.f(n.id)).map(n => n.id); assert(!/undefined|NaN/.test(q.nota ?? ''));
    if (q.motivo) { assert(['burns', 'emergencia'].includes(r.k) || P.progresso(m).ok, m.id); continue; } assert(ls.length > 0, m.id);
    if (['ficha', 'sinodico', 'zona'].includes(r.k)) for (const no of ls) { P.pegas = [{ no }]; assert(P.progresso(m).feito >= 1, m.id); } // o próprio motor conta a ficha dali
    if (r.k === 'chegar') { P.lugares = new Set([ls[0]]); assert(P.progresso(m).ok); } if (r.k === 'saida') { P.lugares = new Set(ls); assert(P.progresso(m).ok); }
    if (r.k === 'espectros') { P.fichas = [{ esp: 'C' }]; const d = lugaresDaMissao(P, { ...m, feita: false }); assert(P.M.nos.filter(n => d.f(n.id)).every(n => n.site.tipo !== 'C')); assert.match(d.nota, /M, S|D/); }
    assert.equal(lugaresDaMissao(P, { ...m, feita: true }).motivo, 'ela já está cumprida.');
  }
});
