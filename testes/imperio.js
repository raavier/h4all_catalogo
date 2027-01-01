// Um império pronto, para testar o Módulo 1 sem jogar 30 anos. Serve ao Node e ao navegador.
/** Dá à partida um império pronto, para o acaso chegar às regras do módulo: fábricas, colônias, Freighter e GW Thruster. */
export function imperio(P, r) {
  const sites = P.M.nos.filter(n => n.site).map(n => n.id), pega = t => { const id = P.baralhos[t].shift(); return id; }; for (const e of [r % 8, (r + 3) % 8]) for (const no of P.dados.m1.elevadores[e]) if (P.M.nos[no].site) { P.claims.add(no); P.fabricas.set(no, 0); }
  for (let i = 0; i < 2; i++) { const no = sites[(r * 31 + i * 57) % sites.length]; P.claims.add(no); P.fabricas.set(no, 0); P.colonias.add(no); }
  const no = [...P.fabricas.keys()][r % P.fabricas.size], f = pega('freighter'), g = pega('gw'); P.p.cargueiro = { no, cartas: [{ id: f, lado: r % 3 ? 'v' : 'r' }], ft: 0 }; P.p.posto1 = { no: [...P.colonias][0], cartas: [{ id: g, lado: 'v' }, ...['reactor', 'reactor', 'generator', 'radiator'].map(t => ({ id: pega(t), lado: 'f', ...(t === 'radiator' ? { peso: 'p' } : {}) }))], ft: 2, iso: 4 }; P.isoTipo = P.carta.get(g).esp; P.p.leo.ft += 40;
  // o pedido que está aberto foi montado antes do império: pede de novo
  P.it = P.jogo(); P.ano = 0; P.avanca(); return P;
}
