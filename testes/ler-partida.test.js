// A ferramenta que lê uma partida pelo ID: refaz igual, conta tudo e não mostra o que ainda não saiu.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { idDe, cria, refaz, situacao } from '../ferramentas/partidas.mjs';
const D = JSON.parse(readFileSync(new URL('../../h4all_catalogo_dados/catalogo.json', import.meta.url)));
const crew = [D.rfg.crews[0].id, 'f'], CONFIGS = [
  { jogo: 'sd', versao: 1, modo: 'sail', ritmo: 'livre', semente: 5 }, { jogo: 'rfg', versao: 1, cenario: 'marte', crew, semente: 6 }, ...[[], [1], [2], [1, 2], [4], [1, 2, 4]].map((modulos, i) => ({ jogo: 'core', versao: 1, cenario: i % 2 ? 'altruismo' : 'ceo', crew, semente: 70 + i, modulos })), { jogo: 'core', versao: 1, cenario: 'ceo', crew, semente: 99, modulos: [1, 2, 4], futuros: true },
];
test('o ID vem sozinho ou no endereço', () => { assert.equal(idDe('abc123def4'), 'abc123def4'); assert.equal(idDe('https://foguete-4-all.web.app/#p/abc123def4'), 'abc123def4'); for (const x of ['', undefined, '../x', 'ABC123', 'a b c d']) assert.throws(() => idDe(x)); });
for (const c of CONFIGS) test(`${c.jogo} ${c.cenario ?? c.modo} ${c.modulos ?? ''}${c.futuros ? ' F' : ''}`, () => {
  const P = cria(D, c); let r = c.semente; for (let i = 0; i < 160 && !P.fim; i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; P.responder((r >> 8) % P.pedido.opcoes.length); }
  const x = refaz(D, { config: c, respostas: [...P.respostas] }); assert.equal(x.erro, null); assert.equal(x.n, P.respostas.length); assert.deepEqual(x.P.log, P.log); assert.equal(x.linhas.filter(l => l.startsWith(' → ')).length, P.respostas.length);
  const t = situacao(x.P).join('\n'); assert(!/undefined|NaN|\[object|null/.test(t), /.{0,60}(undefined|NaN|\[object|null).{0,40}/.exec(t)?.[0]); if (!P.fim) assert(t.includes(P.pedido.texto));
  if (P.baralhos && P.tipos) { const vistas = new Set([...P.mao, ...Object.values(P.p).filter(Boolean).flatMap(s => s.cartas.map(y => y.id)), ...P.tipos.map(k => P.baralhos[k][0])].filter(Boolean).map(id => P.carta.get(id).f.nome)); for (const k of P.tipos) for (const id of P.baralhos[k].slice(1)) { const n = P.carta.get(id).f.nome; if (!vistas.has(n)) assert(!situacao(x.P).some(l => l.startsWith(`  - ${k}: ${n}`)), n); } }
});
test('uma partida que o motor não refaz diz onde parou', () => { const x = refaz(D, { config: CONFIGS[2], respostas: [9999] }); assert(x.erro); assert.equal(x.n, 0); });
