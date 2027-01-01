// Voar com as regras do Core: net thrust, burns, lander burns, pouso e decolagem, aerobrake, flybys e combustível.
import { gasta, passos, classe, escreve, U } from './regua.js';
const EPS = 1e-9, teto = x => Math.ceil(x - EPS);
export const num = x => { const i = Math.floor(x + EPS), r = x - i; return r < 1e-6 ? String(i) : (i || '') + ({ 50: '½', 33: '⅓', 67: '⅔', 25: '¼', 75: '¾' }[Math.round(r * 100)] ?? r.toFixed(2).slice(1).replace('.', ',')); };
export const plural = (n, um, varios) => `${typeof n === 'number' ? num(n) : n} ${n === 1 ? um : varios}`;

/** Liga um motor: a conta do net thrust, peça por peça, ou o motivo de não dar. `f` = { no, wet, seco, cor }. */
export function liga(M, f, m, ctx) {
  if (m.frete) return ligaFrete(M, f, m, ctx);
  const t = m.tri, mod = m.mod, solar = !ctx.semSol && (t.solar || mod?.solar), partes = [{ t: `Thrust da carta ${m.nome}`, v: t.t, regra: 'H3' }], z = M.nos[f.no].z, push = !!(t.push && ctx.powersat), consumo = t.c[0] / t.c[1] * (mod ? mod.c[0] / mod.c[1] : 1), nao = (motivo, regra) => ({ motivo, regra, m });
  if (m.motivo) return nao(m.motivo, 'J3');
  if (solar && z === 8 && !push) return nao('Cartas de energia solar não funcionam na zona de Neptune (J3a).', 'J3a');
  if (m.iso && (f.cor !== 'iso' || !passos(f.wet, f.seco))) return nao(`${m.nome} só funciona com isótopo no tanque, ao menos uma parte de um tanque. O seu ${passos(f.wet, f.seco) ? `está com ${f.cor === 'terra' ? 'terra' : 'água'}` : 'está vazio'}.`, 'F4c');
  const grau = consumo === 0 || t.cor === 'terra' || f.cor !== 'terra'; let wet = f.wet;
  if (m.ab) {
    if (!t.ab) return nao('Este motor não tem afterburn.', 'H3a'); if (!grau) return nao('O tanque está com terra, e este motor só queima água.', 'F4c');
    wet = gasta(f.wet, f.seco, t.ab); if (wet === null) return nao(`O afterburn gasta ${plural(t.ab, 'passo', 'passos')} de combustível, e você tem ${passos(f.wet, f.seco)}.`, 'H3a');
    partes.push({ t: `Afterburn: gasta ${plural(t.ab, 'passo', 'passos')} de combustível`, v: t.mais || 1, regra: 'H3a' });
  }
  for (const x of mod?.l ?? []) if (x.t) partes.push({ t: `Suporte ${x.nome}`, v: x.t, regra: 'J5a' });
  const c = classe(wet); partes.push({ t: `Classe ${c.nome}: Wet Mass ${escreve(wet)}`, v: c.mod, regra: 'H3b' });
  if (solar) partes.push({ t: `Energia solar na zona`, v: M.zonas[z].solar, regra: 'H3c', zona: z });
  if (push) partes.push({ t: 'Push do Powersat', v: m.magbeam ? 3 : ctx.feixe ? 2 : 1, regra: ctx.feixe ? '1D3c' : 'H3d' });
  if (solar && ctx.solarMais) partes.push({ t: 'Energia solar reforçada pela Bernal', v: ctx.solarMais, regra: '2B4h' });
  const net = partes.reduce((a, p) => a + p.v, 0);
  return { m, net, base: t.t, consumo, grau, seco: f.seco, wet, max: passos(wet, f.seco), partes, vela: !!m.vela, ab: !!m.ab, pivos: (t.pivo || 0) + (push && ctx.pushPivo ? 1 : 0), magsail: !!m.magsail, ...(m.iso ? { mais: t.mais, tw: m.tw } : {}) };
}
/** Freighters e Mobile Factories: 1 burn por ano, sem combustível (1B4). `m.frete` diz as habilidades; `ctx.fabricas`, onde há fábrica sua. */
function ligaFrete(M, f, m, ctx) {
  const partes = [m.estelar ? { t: 'Nave estelar: o net thrust é sempre 1', v: 1, regra: '4D3d' } : { t: `${m.nome}: todo Freighter tem 1`, v: 1, regra: '1B4c' }]; if (ctx.powersat) partes.push({ t: 'Push do Powersat', v: ctx.feixe ? 2 : 1, regra: ctx.feixe ? '1D3c' : '1B4c' });
  if (m.ab) partes.push({ t: 'Afterburn: gasta 1 isótopo', v: 1, regra: '4D3d' }); if (m.mais) partes.push({ t: 'Future Warden Starshot', v: m.mais, regra: '4Im' });
  if (m.hab === 'poodle' && ctx.fabricas.has(f.no)) partes.push({ t: 'Começa numa fábrica', v: 2, regra: 'carta' }); if (m.hab === 'colhedor' && M.nos[f.no].t === 'radhaz') partes.push({ t: 'Começa num Radiation Belt', v: 1, regra: 'carta' });
  return { m, net: partes.reduce((a, p) => a + p.v, 0), base: 1, consumo: 0, grau: true, seco: f.wet, wet: f.wet, max: 0, partes, vela: false, ab: false, pivos: (m.pivo || 0) + (ctx.powersat && ctx.pushPivo ? 1 : 0), frete: true, tw: !!m.estelar, ergue: m.estelar ? 0 : m.hab === 'ergue6' ? 5 : 1 };
}
/** O começo de um movimento com a nave ligada `n`. `f` conta os passos gastos, com fração; `max` é o que havia. */
export const sai = (no, n, x = {}) => ({ no, entrou: null, burns: Math.max(0, n.net), bonus: 0, pivos: n.pivos || 0, f: 0, max: n.max, oberth: false, ...x });
export const wetDe = (n, e) => gasta(n.wet, n.seco, teto(e.f)) ?? n.seco;
const CORES = { blue: 'azul', yellow: 'amarela', red: 'vermelha' };
export const BURN = x => plural(x, 'burn', 'burns');

/** Avalia um passo. R = { fabricas, colonias, powersat, zonaMax, tanques(no) }. Quando não dá, o motivo é para quem joga ler. */
export function avalia(M, n, e, v, R) {
  const o = M.nos[e.no], d = M.nos[v.para], vira = M.vira(e.no, e.entrou, v.rota), usaPivo = vira && e.pivos > 0, pivo = vira && !usaPivo ? 2 : 0, net = e.semMotor ? -99 : n.net; let entra = d.t === 'burn' || d.rotulo === 'saida' ? 1 : 0, metodo = null, agua = 0, livre = !!d.perigo && !!R.semPerigo?.(v.para), perigos = d.perigo && !livre ? 1 : 0;
  const c = { pivo, entra, total: pivo + entra, lander: d.pouso || 0 }, nao = (motivo, regra, cod) => ({ pode: false, custo: c, motivo, regra, cod });
  if (d.perigo === 'aerobrake' && R.semAero) return nao(R.semAero, 'carta', 'aero');
  if (v.contra) return nao('Esta linha é um caminho de aerobrake: só se anda no sentido da seta.', 'B7e', 'seta');
  if (v.rota === e.entrou && o.rotulo !== 'saida') return nao('Você acabou de vir por esta linha. No mesmo turno não se volta por onde veio.', 'H4e', 'volta');
  if (d.z > (R.zonaMax ?? 8)) return nao(R.zonaTxt ?? 'Fica fora da área deste cenário.', R.zonaTxt ? 'carta' : 'iiD', 'area');
  if (o.cor !== d.cor && R.season && !n.tw) { const s = R.season(e.turno ?? 1), c = [o.cor, d.cor].find(x => x && x !== s); if (c) return nao(`O aro da cor ${CORES[c]} é de um cometa: só se entra ou sai dali na season ${CORES[c]}, e ${(e.turno ?? 1) > 1 ? 'naquele ano será' : 'agora é'} a ${CORES[s]}.`, 'B7h', 'sinodico'); }
  const safe = no => R.colonias.has(no) || R.powersat, forte = s => net > s.tam || (R.igual && net === s.tam) || (n.ergue >= s.tam && !e.semMotor), desce = no => R.semLander || !!R.semLanderEm?.(no), trilho = !!d.pouso && (desce(e.no) || M.viz[v.para].some(x => desce(x.para))) && ((o.site && R.fabricas.has(e.no)) || M.viz[v.para].some(x => M.nos[x.para].site && R.fabricas.has(x.para)));
  if (o.site && e.entrou == null && !forte(o.site)) {
    if (!R.fabricas.has(e.no)) return nao(`Decolar daqui exige net thrust maior que o tamanho do site, ${o.site.tam}. O seu é ${n.net}.`, 'H6a', 'decolar');
    if (d.pouso && !trilho) {
      agua = 2 * Math.ceil(n.wet / U); if (R.ferrovia && o.site.atm) agua /= 2; if (!o.site.atm && !R.ferrovia) return nao(`Seu net thrust (${n.net}) não passa do tamanho ${o.site.tam}, e a ajuda da fábrica não serve para sair por um lander burn.`, 'H6c', 'decolar');
      if (R.tanques(e.no) < agua) return nao(`O avião de acetileno da fábrica gastaria ${agua} tanques de água do site (o dobro da sua Wet Mass), e há ${R.tanques(e.no)}.`, 'H6c', 'decolar'); metodo = 'aviao'; c.entra = entra = 0; c.total = pivo; if (!safe(e.no)) perigos++;
    } else { metodo = 'fabrica'; perigos = safe(e.no) ? 0 : 1; }
  }
  if (d.site) {
    if (v.pontilhada) metodo = 'aerobrake';
    else if (!forte(d.site)) {
      if (!R.fabricas.has(v.para)) return e.semMotor ? nao('O motor parou de funcionar no caminho, e sem motor não há pouso com thrust.', 'H2a', 'pousar') : nao(`Pousar em ${M.nome(v.para)} exige net thrust maior que o tamanho do site, ${d.site.tam}. O seu é ${n.net}.`, 'H6a', 'pousar');
      if (o.pouso && !desce(v.para)) return nao(`Seu net thrust (${n.net}) não passa do tamanho ${d.site.tam}, e a ajuda da fábrica não vale quando se chega por um lander burn.`, 'H6c', 'pousar');
      metodo = 'fabrica'; if (!safe(v.para)) perigos++;
    }
  }
  // bônus paga viradas e burns comuns; lander burn é sempre do próprio motor
  const comum = d.pouso && !trilho ? pivo : c.total, doBonus = Math.min(comum, e.bonus), doThrust = c.total - doBonus, porque = pivo && entra ? 'virar num Hohmann (2) e entrar num espaço de burn (1)' : pivo ? 'virar num Hohmann' : d.pouso ? 'entrar num lander burn, que não aceita bônus' : 'entrar num espaço de burn';
  if (doThrust > e.burns) return nao(`Custa ${BURN(c.total)} (${porque}), e ${e.burns + e.bonus ? `você só tem ${BURN(e.burns)}${e.bonus ? ` e ${e.bonus} de bônus` : ''}` : 'você não tem mais nenhum'} neste turno.`, pivo ? 'H4c' : 'H5c', 'burns');
  const comb = (doThrust - (entra && d.pouso === .5 ? .5 : 0)) * n.consumo;
  if (comb > 0 && !n.grau) return nao('O tanque está com terra, e este motor só queima água.', 'F4c', 'combustivel');
  if (comb > 0 && teto(e.f + comb) > e.max) return nao(`${BURN(doThrust)} ${doThrust === 1 ? 'gasta' : 'gastam'} ${plural(comb, 'passo', 'passos')} de combustível, e restam ${num(Math.max(0, e.max - e.f))}.`, 'H5d', 'combustivel');
  const azul = d.azul && R.season && R.season(e.turno ?? 1) !== 'blue', cinto = d.t === 'radhaz', fly = e.semMotor ? 0 : d.flyby === 'thrust' ? (e.oberth ? 0 : n.base + (n.ab ? n.mais || 1 : 0)) : azul ? 0 : d.flyby || (cinto && R.cinto && ((n.magsail && !e.cintos?.includes(v.para)) || ((e.cintos?.length ?? 0) < R.plasma && !e.cintos?.includes(v.para))) ? 1 : 0);
  if (d.perigo === 'aerobrake' && R.paraquedas && !livre) perigos--;
  const r = { pode: true, livre, custo: c, doBonus, doThrust, comb, metodo, agua, perigos, fly, azul, usaPivo, paraquedas: !!R.paraquedas, rad: cinto && R.cinto && !R.semCinto?.(v.para) ? R.cinto(net, e.turno ?? 1) : 0 };
  if (d.pouso && !e.testando) { const s = { ...anda(M, n, e, v, r), testando: true }; const pq = saidaDoLander(M, n, s, R, 0); if (pq !== true) return nao(`Num lander burn não se para, e daí não há como seguir: ${pq}`, 'H5e', 'lander'); }
  return r;
}
/** Dá para sair deste lander burn e parar em algum lugar? true ou o motivo. */
function saidaDoLander(M, n, e, R, prof) {
  let pq = 'não há saída.'; if (prof > 6) return pq;
  for (const v of M.viz[e.no]) { const a = avalia(M, n, e, v, R); if (!a.pode) { if (a.cod !== 'volta') pq = a.motivo; continue; } if (!M.nos[v.para].pouso) return true; const x = saidaDoLander(M, n, { ...anda(M, n, e, v, a), testando: true }, R, prof + 1); if (x === true) return true; pq = x; }
  return pq;
}
/** O estado depois do passo, sem contar os dados. */
export function anda(M, n, e, v, a) {
  const d = M.nos[v.para], ob = d.flyby === 'thrust', s = { ...e, no: v.para, entrou: v.rota, burns: e.burns - a.doThrust, bonus: e.bonus - a.doBonus, f: e.f + a.comb, oberth: e.oberth || ob };
  s.bonus += a.fly; if (a.usaPivo) s.pivos--; if (d.t === 'radhaz' && a.fly > 0) s.cintos = [...(e.cintos || []), v.para];
  if (d.perigo === 'aerobrake' && n.vela && !a.paraquedas && !a.livre) { s.burns = 0; s.semMotor = true; }
  return s;
}
class Fila {
  constructor() { this.h = []; } get n() { return this.h.length; }
  poe(k, v) { const h = this.h; let i = h.length; h.push([k, v]); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= k) break; h[i] = h[p]; i = p; } h[i] = [k, v]; }
  tira() { const h = this.h, r = h[0], u = h.pop(); if (h.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= h.length) break; if (f + 1 < h.length && h[f + 1][0] < h[f][0]) f++; if (h[f][0] >= u[0]) break; h[i] = h[f]; i = f; } h[i] = u; } return r[1]; }
}
const caminho = r => { const l = []; for (; r; r = r.de) l.push(r); return l.reverse(); };
/** Até onde dá para ir e parar neste movimento. Mapa: espaço → rotas, da mais barata para a mais segura. */
export function alcance(M, n, e, R) {
  const fila = new Fila(), vistos = new Map(), out = new Map(); let giros = 0;
  const nova = r => { const k = r.no + ':' + r.entrou, l = vistos.get(k) ?? []; if (l.some(o => o.f <= r.f + EPS && o.burns >= r.burns && o.burns + o.bonus >= r.burns + r.bonus && (o.pivos || 0) >= (r.pivos || 0) && o.perigos + o.rad <= r.perigos + r.rad + EPS)) return; l.push(r); vistos.set(k, l); fila.poe(r.f * 1e4 + r.gastos * 1e3 + (r.perigos + r.rad) * 150 + r.tam, r); };
  nova({ ...e, de: null, perigos: 0, rad: 0, tam: 0, fly: [], gastos: 0 });
  while (fila.n && giros++ < 40000) {
    const r = fila.tira(), no = M.nos[r.no]; if (r.de && !no.pouso) { const l = out.get(r.no) ?? []; if (!l.some(o => o.perigos + o.rad <= r.perigos + r.rad + EPS)) { l.push(r); out.set(r.no, l); } }
    if (r.de && no.site) continue;
    for (const v of M.viz[r.no]) { const a = avalia(M, n, r, v, R); if (!a.pode) continue; const s = anda(M, n, r, v, a), fly = M.nos[v.para].flyby; if (fly && r.fly.includes(v.para)) s.bonus = r.bonus - a.doBonus; nova({ ...s, de: r, perigos: r.perigos + a.perigos, rad: r.rad + a.rad, tam: r.tam + 1, fly: fly ? [...r.fly, v.para] : r.fly, gastos: r.gastos + a.doThrust }); }
  }
  return new Map([...out].map(([no, l]) => [no, l.map(r => ({ gastos: r.gastos, f: r.f, perigos: r.perigos, rad: r.rad, wet: wetDe(n, r), passos: caminho(r).slice(1).map(x => ({ no: x.no, rota: x.entrou })) }))]));
}
/** Viagens de vários turnos, trocando de motor entre um turno e outro. `ini` = { no, wet, seco, cor }; `motores` = cartas ligáveis. Devolve espaço → { turnos, wet, perigos, passos }.
 *  `agora`: um estado a meio do movimento, { n, e }. */
export function viagens(M, motores, ini, ctx, R, { maxTurnos = 8, alvo = null, agora = null, comeca = 1, seguro = false } = {}) {
  const fila = new Fila(), vistos = new Map(), out = new Map(), lig = new Map(); let giros = 0;
  const ligados = (no, wet, semVela) => { const k = `${motores[0]?.frete ? no : M.nos[no].z}:${wet}:${semVela}`; if (!lig.has(k)) lig.set(k, motores.filter(m => !(semVela && m.vela)).map(m => liga(M, { ...ini, no, wet }, m, ctx)).filter(x => !x.motivo)); return lig.get(k); };
  /** As visitas já feitas a este espaço por esta rota; null se alguma foi melhor em tudo que esta. */
  const melhor = (r, n, turno, risco) => { let q = vistos.get(r.no); if (!q) vistos.set(r.no, q = new Map()); let l = q.get(r.entrou); if (!l) { q.set(r.entrou, l = []); return l; } const resta = r.max - r.f, b = r.burns + r.bonus, net = n?.net ?? 0; for (const o of l) if (o.turno <= turno && o.resta >= resta - EPS && o.risco <= risco + EPS && (o.turno < turno || (o.m === n?.m && o.b >= b && o.burns >= r.burns && o.net >= net && o.pivos >= (r.pivos || 0)))) return null; // só o mesmo motor se compara: outro pode gastar menos
     return l.length > 24 ? null : l; };
  const nova = (r, l = melhor(r, r.n, r.turno, r.perigos + r.rad)) => { if (!l) return; const resta = r.max - r.f, risco = r.perigos + r.rad; l.push({ turno: r.turno, resta, b: r.burns + r.bonus, burns: r.burns, risco, m: r.n?.m, net: r.n?.net ?? 0, pivos: r.pivos || 0 }); fila.poe(r.turno * 1e6 - resta * 1e3 + risco * 2500 + r.tam, r); };
  const inicia = (no, wet, turno, de, perigos, rad, tam, semVela) => { for (const n of ligados(no, wet, semVela)) nova({ ...sai(no, n), n, turno, de, perigos, rad, tam, fly: [], inicio: true, semVela }); };
  if (agora) nova({ ...agora.e, n: agora.n, turno: 1, de: null, perigos: 0, rad: 0, tam: 0, fly: [], inicio: true }); else inicia(ini.no, ini.wet, comeca, null, 0, 0, 0, false);
  while (fila.n && giros++ < 70000) {
    const r = fila.tira(), no = M.nos[r.no]; if (r.turno > maxTurnos) break;
    if (!r.inicio && !no.pouso) { if (!out.has(r.no)) { out.set(r.no, r); if (r.no === alvo) break; } inicia(r.no, wetDe(r.n, r), r.turno + 1, r, r.perigos, r.rad, r.tam, r.semVela || r.semMotor); if (no.site) continue; }
    for (const v of M.viz[r.no]) { const d = M.nos[v.para]; if (seguro && d.perigo) continue; const a = avalia(M, r.n, r, v, R); if (!a.pode) continue; const s = anda(M, r.n, r, v, a); if (d.flyby && r.fly.includes(v.para)) s.bonus = r.bonus - a.doBonus; const perigos = r.perigos + a.perigos, rad = r.rad + a.rad, l = melhor(s, r.n, r.turno, perigos + rad); if (!l) continue; s.n = r.n; s.turno = r.turno; s.de = r; s.perigos = perigos; s.rad = rad; s.tam = r.tam + 1; s.fly = d.flyby ? [...r.fly, v.para] : r.fly; s.inicio = false; s.semVela = r.semVela || (d.perigo === 'aerobrake' && !R.paraquedas); nova(s, l); }
  }
  const monta = r => ({ turnos: r.turno, perigos: r.perigos, rad: r.rad, wet: wetDe(r.n, r), passos: caminho(r).filter(x => !x.inicio).map(x => ({ no: x.no, rota: x.entrou, turno: x.turno, m: x.n.m })) });
  return { giros, tem: no => out.has(no), para: no => out.has(no) ? monta(out.get(no)) : null, resumo: no => { const r = out.get(no); return r && { turnos: r.turno, perigos: r.perigos, rad: r.rad, wet: wetDe(r.n, r) }; }, todos: () => [...out.keys()] };
}
