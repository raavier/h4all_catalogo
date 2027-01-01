// Um império onde cada Future está pronto para ser tentado. Serve ao Node e ao navegador.
import { orbitas } from './imperio2.js';
const abre = P => { P.it = P.jogo(); P.ano = 0; P.avanca(); return P; };
const SITIO = { massbeam: s => s.nome.startsWith('Io'), fusioncandle: s => s.nome.startsWith('Neptune Aerostat'), protium: s => s.tipo === 'H', antimatter: s => s.tipo === 'S', terraform: s => s.atm && !s.nome.startsWith('Mars'), beehive: s => s.sinodico, aerostat: s => s.atm && /erostat/.test(s.nome), artificial: s => s.bio };
/** Suportes de sobra para um TW Thruster: geradores que não usam o Sol, reatores e radiadores. */
export const sobraDe = (P, pede) => { const l = [], poe = (t, n, g, x = {}) => { for (let i = 0; i < n; i++) { const b = P.baralhos[t], usada = y => P.todas().some(z => z.c.id === y.id) || l.some(z => z.id === y.id), a = [...P.carta.values()].filter(y => y.tipo === t && !usada(y) && g(y)).sort((y, z) => (y.v.pede ? 1 : 0) + (y.v.pede?.ger ? 2 : 0) - (z.v.pede ? 1 : 0) - (z.v.pede?.ger ? 2 : 0))[0]; if (a) { if (b.includes(a.id)) b.splice(b.indexOf(a.id), 1); l.push({ id: a.id, lado: 'v', ...x }); } } }; if (pede?.ger) poe('generator', 2, y => !y.v.mod?.solar && y.v.da?.ger?.includes(pede.ger)); poe('reactor', 3, () => true); poe('radiator', 6, () => true, { peso: 'p' }); return l; };
export function imperioF(P, f) {
  const M = P.M, no = n => M.porNome.get(n) ?? M.nos.find(x => x.nome === n).id, casa = n => { P.claims.add(n); P.fabricas.set(n, 0); }, achaCarta = id => { const t = P.carta.get(id).tipo, b = t === 'colonist' ? P.filaC : P.baralhos[t], i = b.indexOf(id); if (i >= 0) b.splice(i, 1); return id; }, pega = (t, g = () => true) => { const b = P.baralhos[t]; return b.splice(b.findIndex(id => g(P.carta.get(id))), 1)[0]; };
  const id = achaCarta([...P.carta.values()].find(c => c.r?.futuro === f).id), tipo = P.carta.get(id).tipo, humanos = () => { const i = P.filaC.findIndex(x => x !== id && !P.carta.get(x).robo); return { id: P.filaC.splice(i, 1)[0], lado: 'r' }; };
  const lar = M.nos.find(n => n.nome === 'L5' && n.casa === 'terra') ?? M.nos.find(n => n.casa === 'terra' && !n.site && !n.pouso && !n.perigo), casaB = pega('bernal', c => !['geo', 'lofstrom'].includes(c.f.hab)), fora = pega('bernal'); P.cria('bernal1', lar.id).cartas.push({ id: casaB, lado: 'f', ancora: 1 }); delete P.p.bernal1.wet; P.formaCasa('bernal1'); P.p.leo.ft += 60;
  const agua = o => P.perto(o).filter(n => M.nos[n].site && !P.ehLuna(n)), ancora = (o, lado = 'r', fs = agua(o)) => { fs.forEach(casa); P.cria('bernal2', o).cartas.push({ id: fora, lado, ancora: 2 }); delete P.p.bernal2.wet; delete P.p.bernal2.cor; return o; }, os = orbitas(P);
  let onde, gente = false;
  if (SITIO[f]) { const s = SITIO[f], o = os.find(x => agua(x).some(n => s(M.nos[n].site))); ancora(o); onde = f === 'artificial' ? agua(o).find(n => s(M.nos[n].site)) : o; if (f === 'fusioncandle') { const t = no('Triton: Mahilani plume'); casa(t); P.colonias.add(t); } gente = f === 'artificial'; }
  else if (f === 'spacefaring' || f === 'secession10' || f === 'secession' || f === 'uplift') { const quer = f === 'secession10' ? 5 : 8, o = os.find(x => agua(x).reduce((a, n) => a + M.nos[n].site.agua, 0) >= quer); onde = ancora(o, ['secession', 'uplift'].includes(f) ? 'r' : 'f'); gente = f.startsWith('sec'); }
  else if (f === 'miniblackhole') { onde = no('Chiron'); casa(onde); P.colonias.add(onde); }
  else if (f === 'enzmann' || f === 'lithiated') { onde = no('Jupiter-Sol-Jupiter Exit'); gente = true; if (f === 'enzmann') P.moveis.push({ no: onde, foi: false, cartas: [], ft: 0 }); }
  else if (f === 'exoplanet') { onde = no('Sedna'); P.claims.add(onde); gente = true; }
  else if (f === 'beanstalk' || f === 'pansapiens') { const e = P.dados.m1.elevadores; let n = 0; for (let i = 0; i < e.length && (P.elev.size < 3 || n < 3); i++) { P.elev.add(i); for (const x of e[i]) if (M.nos[x].site) { casa(x); n++; onde ??= x; } } gente = true; }
  else if (f === 'goldenapples') { onde = no('Kreutz Sungrazer'); casa(onde); gente = true; }
  else if (f === 'starwisp') { onde = no('EM Sunlens'); gente = true; }
  else if (f === 'newvenus' || f === 'footfall') { onde = no('Comet Halley'); casa(onde); casa(no('Venus Aerostat-Xity')); }
  else if (f === 'seti') { onde = no('Achilles'); casa(onde); casa(no('Antenor')); }
  else if (f === 'etlife') { const l = M.nos.filter(n => n.site?.bio && !P.ehLuna(n.id)).slice(0, 3).map(n => n.id); for (const n of l) { casa(n); P.colonias.add(n); } onde = l[0]; }
  else if (f === 'dyson') { onde = no('Mercury: North pole'); casa(onde); casa(no('Mercury: Discovery Rupes')); }
  else if (f === 'submariner') { const l = [no('Enceladus'), no('Ceres')]; for (const n of l) { casa(n); P.colonias.add(n); } onde = l[0]; const o = os.find(x => agua(x).includes(onde)); if (o != null) ancora(o); }
  else if (f === 'tno') { onde = no('Pluto'); casa(onde); casa(no('Nix')); }
  onde ??= ancora(os.find(x => agua(x).some(n => M.nos[n].z < 4)));
  if (f !== 'aerostat' && !P.p.bernal2) { const o = os.find(x => agua(x).length && agua(x).every(n => !P.fabricas.has(n) && !M.nos[n].site.nome.startsWith('Venus') && M.nos[n].z < 5)); ancora(o); }
  const k = P.p.bernal2?.no === onde ? 'bernal2' : 'posto1', junto = [];
  const sobra = pede => sobraDe(P, pede);
  if (tipo === 'gw') junto.push(...sobra(P.carta.get(id).r.pede));
  const s = P.cria(k, onde); s.cartas.unshift(...junto.map(c => ({ ...c }))); if (gente) s.cartas.unshift(humanos());
  if (tipo === 'freighter') { P.p.cargueiro = { no: onde, cartas: [{ id, lado: 'r' }], ft: 0 }; if (P.fabricas.has(onde)) P.grande = onde; } else s.cartas.unshift({ id, lado: 'r' });
  if (f === 'enzmann') s.cartas.unshift(humanos()); if (f === 'lithiated' || f === 'miniblackhole') s.iso = 10; if (f === 'newvenus' || f === 'footfall') { const g = pega('gw', c => c.r.tri.t >= 9); P.p.foguete = { no: onde, cartas: [{ id: g, lado: 'r' }, ...sobra(P.carta.get(g).r.pede)], ft: 0, wet: 32 * 36, cor: 'iso' }; }
  if (!s.cartas.length && !s.ft && !s.iso) P.p[k] = null; P.marca(); P.ligaSozinho(); return abre(P);
}
