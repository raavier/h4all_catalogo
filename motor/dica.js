// A dica: para onde vale a pena ir, e por quê. Usa só o que quem joga sabe (letra do site, água espiada, missões), nunca a ficha escondida.
import { viagens } from './viagem.js';
import { TIPOS } from './diamonds.js';

/** Quanto vale, em média, uma ficha de cada letra, e o que mais sai nela. */
export function medias(sd) {
  return Object.fromEntries(Object.entries(sd.fichas).map(([esp, l]) => { const n = l.reduce((a, x) => a + x.n, 0), t = {}; for (const x of l) t[x.tipo] = (t[x.tipo] || 0) + x.n; const [tipo, q] = Object.entries(t).sort((a, b) => b[1] - a[1])[0]; return [esp, { media: l.reduce((a, x) => a + x.n * x.vp, 0) / n, tipo, parte: q / n, chance: k => (t[k] || 0) / n }]; }));
}
/** Até `n` destinos, do melhor para o pior: { no, turnos, perigos, valor, razoes }. */
export function destinos(P, n = 3) {
  const M = P.M, md = medias(P.dados.sd), V = viagens(M, P.nave, P.estado, { volta: P.podeVoltar, podeMover: !P.moveu, maxTurnos: 8 }), l = [];
  for (const no of P.fichasMapa.keys()) {
    const s = M.nos[no].site, r = no === P.no ? { turnos: P.operou ? 2 : 1, perigos: 0, gastos: 0 } : V.resumo(no); if (!r) continue;
    let valor = md[s.tipo].media; const razoes = [`ficha ${s.tipo}: em média ${valor.toFixed(1).replace('.', ',')} VP; o mais comum é ${TIPOS[md[s.tipo].tipo]}`];
    for (const m of P.missoes) {
      if (m.feita) continue; const g = m.regra, falta = Math.max(1, P.progresso(m).n - P.progresso(m).feito); let peso = 0;
      if (g.sites?.some(x => M.porNome.get(x) === no)) peso = 1 / falta; else if (g.k === 'sinodico' && s.sinodico) peso = 1; else if (g.k === 'zona' && g.zonas.includes(M.nos[no].z)) peso = 1 / falta;
      else if (g.k === 'tipo' && !P.progresso(m).ok) peso = md[s.tipo].chance(g.tipo) / falta; else if (g.k === 'espectros' && !P.fichas.some(f => f.esp === s.tipo)) peso = .4 / falta; else if (g.k === 'total') peso = .15;
      if (peso >= .15) { valor += m.vp * peso; razoes.push(`ajuda na missão ${m.nome}`); }
    }
    if (P.foguete && s.agua) { valor += Math.min(s.agua, 4) * (P.passos < 10 ? .5 : .15); razoes.push(`tem água: ${s.agua} por ISRU Refuel`); }
    if (r.perigos) { valor -= r.perigos * (.4 + P.fichas.length * .35); razoes.push(`passa por ${r.perigos} ${r.perigos === 1 ? 'espaço' : 'espaços'} de perigo`); }
    l.push({ no, ...r, valor, nota: valor / (r.turnos + .6) - r.gastos * (P.foguete ? .05 : 0), razoes });
  }
  l.sort((a, b) => b.nota - a.nota); const casa = P.podeVoltar && V.resumo(M.leo); return { lista: l.slice(0, n), casa: casa || null, V };
}
/** O que fazer agora: o índice da opção e a razão. `meta` = com quantas fichas voltar. */
export function joga(P, meta = 6) {
  const o = P.pedido.opcoes, i = k => o.findIndex(x => x.k === k);
  if (P.pedido.k === 'perder') return o.map((x, j) => [P.fichas[x.i].vp, j]).sort((a, b) => a[0] - b[0])[0][1];
  if (P.pedido.k === 'mover') { const p = P._plano; if (p?.length) { const j = o.findIndex(x => x.rota === p[0].rota && x.para === p[0].no); if (j >= 0) { p.shift(); return j; } } P._plano = null; return i('parar'); }
  if (i('descobrir') >= 0) return i('descobrir');
  const { lista, casa, V } = destinos(P, 1), resta = P.turnoRival ? P.turnoRival + 3 - P.turno : 99, alvo = casa && (P.fichas.length >= meta || !lista.length || casa.turnos + lista[0].turnos >= resta) ? P.M.leo : lista[0]?.no;
  if (i('isru') >= 0 && (P.passos < 12 || !alvo)) return i('isru');
  if (!P.moveu && alvo !== undefined && alvo !== P.no) { const v = V.para(alvo); P._plano = v.passos.filter(x => x.turno === 1); const a = P._plano.shift(), j = a ? o.findIndex(x => x.rota === a.rota && x.para === a.no) : -1; if (j >= 0) return j; }
  return i('fim');
}
