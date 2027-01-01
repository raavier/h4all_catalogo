// Um império pronto só com o Core, para testar o Módulo 4 sem jogar 30 anos. Serve ao Node e ao navegador.
/** Fábricas, colônias, Claims e um foguete com robonaut e refinery. */
export function imperio4(P, r) {
  const pega = t => P.baralhos[t].shift(), sites = P.M.nos.filter(n => n.site && n.z > 1).map(n => n.id), M = P.M; for (const [i, no] of [0, 1, 2, 3].map(i => [i, sites[(r * 31 + i * 57) % sites.length]])) { P.claims.add(no); if (i < 3) P.fabricas.set(no, 0); if (i < 1 + r % 2) P.colonias.add(no); }
  const par = M.buggy[r % M.buggy.length]; if (!P.fabricas.has(par[0]) && P.cubos < 4) { P.claims.add(par[0]); P.fabricas.set(par[0], 0); P.cria('posto1', par[0]).cartas.push({ id: pega('refinery'), lado: 'f' }); P.p.posto1.ft = 2; }
  const f = P.cria('foguete', M.leo); for (const t of ['thruster', 'robonaut', 'refinery', 'generator', 'reactor', 'radiator']) f.cartas.push({ id: pega(t), lado: 'f', ...(t === 'radiator' ? { peso: 'p' } : {}) }); if (r % 3) { P.tira('leo', P.crew.id); f.cartas.push({ id: P.crew.id, lado: P.crew.lado }); } P.zera('foguete'); P.p.leo.ft += 40; P.p.leo.cartas.push({ id: pega('robonaut'), lado: 'v' }); P.faz_encher({ de: 'leo', n: 8 }); P.ligaSozinho();
  P.it = P.jogo(); P.ano = 0; P.avanca(); return P;
}
