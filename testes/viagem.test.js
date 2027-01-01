import test from 'node:test';
import assert from 'node:assert/strict';
import { DADOS } from './base.js';
import { Diamonds } from '../motor/diamonds.js';
import { Campanha, novaConfig } from '../motor/campanha.js';
import { criaCore } from '../motor/modulos.js';
import { novaCore } from '../motor/core.js';
import { alcance, viagens } from '../motor/viagem.js';
import { conselho } from '../motor/guia.js';
import * as T from '../tela/textos.js';
import * as TC from '../tela/textos-campanha.js';
import { novaConta, soma, paradas, etiquetas, sobraDe } from '../tela/burns.js';
const bom = t => assert(!/undefined|NaN|null|\[object/.test(t), t);
/** Refaz a conta só com os números escritos na linha: o que a pessoa lê tem de fechar. */
const confere = t => { bom(t); if (/vela/.test(t)) return; const [l, r] = t.replaceAll('*', '').split(' = '), n = x => ({ '½': .5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': .25, '¾': .75 }[x] ?? +x); let s = 0; for (const m of l.matchAll(/(^|[+−] )([\d½⅓⅔¼¾]+) /g)) s += (m[1].startsWith('−') ? -1 : 1) * n(m[2]); assert(Math.abs(s - n(r)) < .01, t); };

test('a conta narrada é a do motor: Space Diamonds, com flyby, virada, perigo e vela de emergência', () => {
  const vi = { ganho: 0, pivo: 0, perigo: 0, emerg: 0, cinto: 0, bonus: 0, dano: 0 }; let rotas = 0;
  for (let s = 1; s <= 60; s++) {
    let x = s; const r = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; }, P = new Diamonds(DADOS, { modo: s % 3 ? 'rocket' : 'sail', nave: ['electric', 'laser', 'nuclear'][s % 3], ritmo: 'dificil', semente: s });
    for (let n = 0; n < 60 && !P.fim; n++) {
      if (P.pedido.k === 'turno' && !P.moveu) { // escolhe uma rota do mapa e anda até o fim dela
        const rs = [...alcance(P.M, P.nave, P.estado, { volta: P.podeVoltar })].flatMap(([, l]) => l).filter(q => q.passos.length > 1), q = rs[Math.floor(r() * rs.length)], passos = q?.passos ?? [P.pedido.opcoes.find(o => o.k === 'passo')].filter(Boolean).map(o => ({ rota: o.rota, no: o.para, emerg: o.emerg }));
        if (passos.length) {
          const antes = T.contaRota(P, passos), c = novaConta(P.turno, P.estado, P.no, false); let gasto = 0, bonus = 0, inteira = true;
          for (const p of passos) { const i = P.pedido.opcoes.findIndex(o => o.k === 'passo' && o.rota === p.rota); if (i < 0) { inteira = false; break; } const o = P.pedido.opcoes[i], m = P.log.length, { ev, s: e } = T.evento(P, P.estado, p.rota, o.emerg); P.responder(i); ev.log = P.log.slice(m); c.evs.push(ev); const txt = ev.log.map(l => l.t).join(' ');
            if (P.mov) { assert.equal(P.mov.burns + P.mov.bonus, ev.sobra); assert.equal(P.mov.burns, e.burns); assert.equal(P.mov.wet, e.wet); } assert.equal(P.no, ev.no); gasto += ev.pivo + ev.entra; bonus += ev.ganho;
            assert.equal(/virou num Hohmann/.test(txt), ev.pivo === 2); assert.equal(/espaço de burn/.test(txt), ev.entra === 1); if (ev.ganho) assert.match(txt + ' ' + ev.ganho, /bonus burn/); for (const k of ['ganho', 'pivo', 'perigo', 'emerg', 'cinto']) if (ev[k]) vi[k]++; if (ev.doBonus) vi.bonus++; if (ev.log.some(l => l.k === 'dano')) vi.dano++;
            for (const t of paradas(ev)) { bom(t.t + t.linhas.map(l => l.t).join()); assert(t.linhas.length || ev.site || ev.perigo); } if (P.pedido?.k !== 'mover') { inteira = p === passos.at(-1); break; } }
          assert.equal(P.burnsTurno, gasto); if (!c.evs.some(v => v.emerg)) assert.equal(sobraDe(c), c.burns + c.bonus + bonus - gasto); confere(soma(c)); if (inteira) assert.equal(soma(antes[0]), soma(c), 'a conta de antes difere da andada'); etiquetas(antes).forEach(e => bom(e.t)); rotas++; continue;
        }
      }
      const o = P.pedido.opcoes, i = o.findIndex(x => ['descobrir', 'parar', 'isru'].includes(x.k)); P.responder(i >= 0 ? i : o.findIndex(x => x.passa) >= 0 ? o.findIndex(x => x.passa) : 0);
    }
    const Q = new Diamonds(DADOS, P.config, P.respostas); assert.deepEqual(Q.log, P.log);
  }
  assert(rotas > 200, 'poucas rotas: ' + rotas); for (const k in vi) assert(vi[k] > 3, `nenhum caso de ${k}: ${JSON.stringify(vi)}`);
});
test('a conta de vários turnos recomeça a cada turno e fecha em todos', () => {
  for (const nave of [null, 'electric', 'nuclear']) { const P = new Diamonds(DADOS, { modo: nave ? 'rocket' : 'sail', nave, ritmo: 'livre', semente: 2 }), V = viagens(P.M, P.nave, P.estado, { volta: false }); let varios = 0;
    for (const n of P.M.nos) { const v = V.para(n.id); if (!v) continue; const l = T.contaRota(P, v.passos); assert(!l.some(c => c.falhou), P.nome(n.id)); assert.equal(l.at(-1).turno, v.turnos); assert.equal(l.reduce((a, c) => a + c.evs.length, 0), v.passos.length); for (const c of l) { confere(soma(c)); assert(sobraDe(c) >= 0); } if (l.length > 1) varios++; } assert(varios > 50); }
});
test('a conta narrada é a do motor: Race for Glory e Core', () => {
  const vi = { pivo: 0, ganho: 0, entra: 0, perigo: 0 }; let passos = 0;
  for (const P of [new Campanha(DADOS, { ...novaConfig({ cenario: 'marte', crew: ['CQ042', 'f'] }), semente: 5 }), new Campanha(DADOS, { ...novaConfig({ cenario: 'felicidade', crew: ['CQ038', 'f'] }), semente: 7 }), criaCore(DADOS, { ...novaCore({ cenario: 'altruismo', modulos: [], crew: ['CQ042', 'f'] }), semente: 3 })]) {
    let n = 0, c = null; while (!P.fim && n++ < 500) {
      const d = conselho(P), i = d?.i ?? Math.max(0, P.pedido.opcoes.findIndex(o => o.passa)), o = P.pedido.opcoes[i]; if (o.k !== 'passo') { P.responder(i); continue; }
      const s = P.estado(); if (!P.mov || !c) c = novaConta(P.ano, s.e, P.no, !!P.mov); const ev = TC.evento(P, s.n, s.e, o.rota).ev, m = P.log.length; P.responder(i); ev.log = P.log.slice(m).filter(l => l.k !== 'turno'); passos++;
      if (P.mov && P.pedido?.k !== 'perigo') { const q = P.mov.e.burns + P.mov.e.bonus; assert(Math.abs(q - ev.sobra) < 1e-6 || ev.cinto || ev.perigo, `${P.nome(ev.no)}: ${q} e ${ev.sobra}`); ev.ajuste = q - ev.sobra; ev.sobra = q; } c.evs.push(ev); confere(soma(c)); for (const k in vi) if (ev[k]) vi[k]++; for (const t of paradas(ev, 'ano')) bom(t.t + t.linhas.map(l => l.t).join());
    }
  }
  assert(passos > 60, 'poucos passos: ' + passos); for (const k in vi) assert(vi[k] > 0, k);
});
