// Um império pronto com Bernals e Colonists, para testar o Módulo 2 sem jogar 30 anos. Serve ao Node e ao navegador.
/** Onde uma Bernal pode servir fábricas: órbitas ao lado de sites, fora de Luna. */
export const orbitas = P => P.M.nos.filter(n => !n.site && !n.pouso && !n.perigo && n.casa !== 'terra' && P.perto(n.id).some(x => P.M.nos[x].site && !P.ehLuna(x))).map(n => n.id);
export function imperio2(P, r) {
  const pega = t => P.baralhos[t].shift(), os = orbitas(P), lar = P.M.nos.filter(n => n.casa === 'terra' && !n.site && !n.pouso && !n.perigo).map(n => n.id), o = os[(r * 37) % os.length], fs = P.perto(o).filter(x => P.M.nos[x].site && !P.ehLuna(x));
  for (const no of fs) { P.claims.add(no); P.fabricas.set(no, 0); } const sites = P.M.nos.filter(n => n.site && !P.ehLuna(n.id)).map(n => n.id); for (let i = 0; i < 2; i++) { const no = sites[(r * 31 + i * 57) % sites.length]; P.claims.add(no); P.fabricas.set(no, 0); if (i) P.colonias.add(no); }
  const a = pega('bernal'), b = pega('bernal'), sup = () => [{ id: pega('generator'), lado: 'f' }, { id: pega('reactor'), lado: 'f' }, { id: pega('reactor'), lado: 'f' }, { id: pega('radiator'), lado: 'f', peso: 'p' }, { id: pega('radiator'), lado: 'f', peso: 'p' }];
  P.cria('bernal1', P.M.nos[lar[r % lar.length]].id).cartas.push(...sup(), { id: a, lado: 'f' }); P.zera('bernal1'); P.cria('bernal2', o).cartas.push(...sup(), { id: b, lado: 'f' }); P.zera('bernal2');
  if (r % 2) P.colonias.add(fs[0]); P.p.leo.ft += 40; for (let i = 0; i < 2; i++) P.p.leo.cartas.push({ id: pega('robonaut'), lado: 'v' });
  P.it = P.jogo(); P.ano = 0; P.avanca(); return P;
}
const abre = P => { P.it = P.jogo(); P.ano = 0; P.avanca(); return P; };
/** Um império adiantado: casa ancorada, segunda Bernal servida por fábricas com colônia, e Colonists trabalhando. */
export function imperio3(P, r) {
  const pega = (t, f = () => true) => { const b = P.baralhos[t], i = b.findIndex(id => f(P.carta.get(id))); return b.splice(i, 1)[0]; }, os = orbitas(P).filter(n => P.perto(n).filter(x => P.M.nos[x].site && !P.ehLuna(x)).length > r % 2), lares = P.M.nos.filter(n => n.casa === 'terra' && !n.site && !n.pouso && !n.perigo).map(n => n.id);
  const serve = c => os.filter(o => P.perto(o).some(n => P.cupulaServe(c.cupula, n) && !P.ehLuna(n))), b = pega('bernal', c => serve(c).length), l = serve(P.carta.get(b)), o = l[(r * 7) % l.length], fs = P.perto(o).filter(x => P.M.nos[x].site && !P.ehLuna(x)), a = pega('bernal', c => c.f.hab !== 'geo' || r % 2), no = P.carta.get(a).f.hab === 'geo' ? P.M.nos.find(n => n.nome === 'GEO').id : lares[r % lares.length];
  for (const n of fs) { P.claims.add(n); P.fabricas.set(n, 0); } const certo = fs.find(n => P.cupulaServe(P.carta.get(b).cupula, n)); if (r % 3) P.colonias.add(certo);
  P.p.leo.ft += 60; P.p.leo.cartas.push({ id: pega('robonaut'), lado: 'v' }, { id: pega('refinery'), lado: 'f' }); P.cria('bernal1', no).cartas.push({ id: a, lado: 'f', ancora: 1 }); delete P.p.bernal1.wet; P.formaCasa('bernal1');
  P.cria('bernal2', o).cartas.push({ id: pega('robonaut'), lado: 'f' }, { id: pega('refinery'), lado: 'f' }, { id: pega('reactor'), lado: 'f' }, { id: pega('generator'), lado: 'f' }, { id: pega('radiator'), lado: 'f', peso: 'p' }, { id: b, lado: r % 5 === 4 ? 'r' : 'f', ancora: 2 }); delete P.p.bernal2.wet; delete P.p.bernal2.cor; P.marca();
  for (let i = 0; i < P.vagasColono; i++) P.exomigra(); const g = P.emJogo(); if (g.length) { const k = r % 2 ? 'posto1' : 'bernal2', x = g[0]; P.tira(x.k, x.c.id); P.cria(k, k === 'posto1' ? fs[0] : o).cartas.push({ ...x.c, lado: r % 4 === 1 ? 'r' : 'f' }); }
  if (!P.p.posto1) P.cria('posto1', fs[0]).cartas.push({ id: pega('thruster'), lado: 'f' }); if (P.tipos.includes('freighter')) P.p.cargueiro = { no: fs[0], cartas: [{ id: pega('freighter'), lado: r % 2 ? 'r' : 'v' }], ft: 0 };
  P.limite = 0; P.ligaSozinho(); return abre(P);
}
