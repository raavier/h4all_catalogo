// A cadeia de suportes (J): que gerador, reator e radiador fazem cada carta funcionar, e o que eles mudam no motor.
export const REATOR = { est: 'estacionário (~)', burst: 'burst (bomba)', exo: 'exótico (X)' }, GERADOR = { e: 'elétrico (e)', p: 'pulsado (capacitor)' };
const ou = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} ou ${l.at(-1)}` : l[0];
export const pedidoTxt = p => p ? [p.ger && `gerador ${GERADOR[p.ger]}`, p.rea && (p.rea2 ? '2 reatores, de qualquer tipo' : `reator ${ou(p.rea.map(r => REATOR[r]))}`), p.term && `${p.term} ${p.term === 1 ? 'therm' : 'therms'} de frio`].filter(Boolean) : [];
const daGer = (x, t) => x.f.da?.ger?.includes(t), daRea = (x, l) => x.f.da?.rea?.some(r => l.includes(r));

/** Todas as cadeias que fazem `alvo` funcionar com as cartas do mesmo stack. `cartas` = [{ id, f }].
 *  ctx: zona e push (energia solar não funciona em Neptune sem push), semFrio (para industrializar), extra (therms do afterburn), veta (cartas que não servem).
 *  Cada uma: { ids, sup, pede, frio, gasta, diretos }. `diretos` são os suportes que mudam o motor (J5d). */
export function cadeias(cartas, alvo, ctx = {}) {
  const por = new Map(cartas.map(c => [c.id, c])), a = por.get(alvo); if (!a) return [];
  const serve = x => !(x.f.mod?.solar && ctx.zona === 8 && !ctx.push) && !ctx.veta?.(x), out = [], rads = cartas.filter(c => c.f.frio && !c.f.pede), ativos = cartas.filter(c => c.f.frio && c.f.pede);
  const fecha = (S, liga, comAtivo) => {
    const calor = [...S].reduce((n, id) => n + (por.get(id).f.pede?.term || 0), 0), pede = ctx.semFrio ? 0 : calor; let frio = ctx.extra || 0, gasta = [], usa = []; const poe = (c, f) => { frio += f; usa.push(c.id); };
    for (const c of comAtivo) frio += c.f.frio; if (pede > 0) { for (const c of rads) poe(c, c.f.umUso ? 1 : c.f.frio); for (const c of rads.filter(c => c.f.umUso).sort((x, y) => x.f.frio - y.f.frio)) if (frio < pede) { frio += c.f.frio - 1; gasta.push(c.id); } }
    const diretos = new Set(), anda = id => { const l = liga.get(id); if (!l) return; for (const s of [l.ger, ...l.rea]) if (s && !diretos.has(s)) { diretos.add(s); if (s === l.ger) anda(s); } }; anda(alvo); diretos.delete(alvo);
    out.push({ ids: [...S], sup: [...S].filter(id => id !== alvo), pede, calor, frio, ok: frio >= pede, gasta, diretos: [...diretos], radiadores: pede > 0 ? usa : [] });
  };
  const busca = (pend, S, liga, comAtivo) => {
    if (out.length > 400) return; if (!pend.length) return fecha(S, liga, comAtivo);
    const c = por.get(pend[0]), resto = pend.slice(1), p = c.f.pede || {}, gs = p.ger ? cartas.filter(x => x.id !== c.id && daGer(x, p.ger) && serve(x)) : [null], bons = p.rea ? cartas.filter(x => x.id !== c.id && daRea(x, p.rea) && serve(x)) : [], rs = !p.rea ? [[]] : p.rea2 ? bons.flatMap((x, i) => bons.slice(i + 1).map(y => [x, y])) : bons.map(x => [x]);
    for (const g of gs) for (const r of rs) { const S2 = new Set(S), l2 = new Map(liga), n = [...resto]; l2.set(c.id, { ger: g?.id, rea: r.map(x => x.id) }); for (const s of [g, ...r]) if (s && !S2.has(s.id)) { S2.add(s.id); n.push(s.id); } busca(n, S2, l2, comAtivo); }
  };
  busca([alvo], new Set([alvo]), new Map(), []); if (ativos.length && !ctx.semFrio && !out.some(x => x.ok)) busca([alvo, ...ativos.map(c => c.id)], new Set([alvo, ...ativos.map(c => c.id)]), new Map(), ativos);
  return out;
}
export const funciona = (cartas, alvo, ctx) => !cartas.find(c => c.id === alvo)?.f.pede ? !(cartas.find(c => c.id === alvo)?.f.mod?.solar && ctx?.zona === 8 && !ctx.push) : cadeias(cartas, alvo, ctx).some(x => x.ok);

/** O efeito dos suportes diretos no motor: thrust, consumo e energia solar. */
export function efeito(por, diretos) { const m = { t: 0, c: [1, 1], solar: false, l: [] }; for (const id of diretos) { const f = por(id), x = f.mod; if (!x) continue; m.t += x.t; m.c = [m.c[0] * x.c[0], m.c[1] * x.c[1]]; if (x.solar) m.solar = true; m.l.push({ id, nome: f.nome, ...x }); } return m; }

/** Os triângulos de thrust de um stack, um por cadeia que valha a pena. Os que não funcionam vêm com o motivo. */
export function motores(cartas, ctx = {}) {
  const por = id => cartas.find(c => c.id === id).f, out = [];
  for (const c of cartas) { const f = c.f; if (!f.tri) continue; const base = { id: c.id, nome: f.nome, tri: f.tri, vela: f.vela, humano: f.humano, magsail: f.hab === 'magsail', magbeam: f.hab === 'magbeam', ...(f.tri.cor === 'iso' ? { iso: true, tw: !!f.roxo } : {}) };
    for (const ab of f.tri.ab ? [0, 1] : [0]) {
      if (!f.pede) { out.push({ ...base, ab, k: '', sup: [], gasta: [] }); continue; }
      const l = cadeias(cartas, c.id, { ...ctx, extra: ab }).filter(x => x.ok).map(x => ({ ...x, m: efeito(por, f.tri.cor === 'iso' ? [] : x.diretos), val: x.sup.some(id => por(id).hab === 'valkyrie') })), q = x => x.m.c[0] / x.m.c[1], bons = [];
      for (const x of l.sort((a, b) => a.val - b.val || a.gasta.length - b.gasta.length || a.sup.length - b.sup.length || b.m.t - a.m.t)) if (!bons.some(b => b.m.solar === x.m.solar && b.m.t >= x.m.t && q(b) <= q(x) + 1e-9)) bons.push(x);
      for (const x of bons) out.push({ ...base, ab, k: [...x.diretos].sort().join('+'), mod: x.m, sup: x.sup, gasta: x.gasta, radiadores: x.radiadores, pede: x.pede, valkyrie: x.val, nomes: x.sup.map(id => por(id).nome) });
      if (!bons.length && !ab) out.push({ ...base, ab, k: '', sup: [], gasta: [], motivo: porque(cartas, c.id, ctx) });
    } }
  return out;
}

/** Por que a carta não funciona: qual suporte falta, ou quanto frio. */
export function porque(cartas, alvo, ctx = {}, prof = 0) {
  const a = cartas.find(c => c.id === alvo), f = a.f, p = f.pede; if (!p) return f.mod?.solar && ctx.zona === 8 && !ctx.push ? `${f.nome} usa energia solar, que não chega a Neptune (J3a).` : null;
  const l = cadeias(cartas, alvo, ctx); if (l.some(x => x.ok)) return null;
  if (l.length) { const x = l.sort((a, b) => (a.pede - a.frio) - (b.pede - b.frio))[0]; return `${f.nome}${x.sup.length ? ` e os suportes dela pedem` : ' pede'} ${x.pede} ${x.pede === 1 ? 'therm' : 'therms'} de frio, e os radiadores daqui dão ${x.frio}.`; }
  if (p.rea2 && cartas.filter(x => x.id !== alvo && daRea(x, p.rea)).length < 2) return `${f.nome} precisa de 2 reatores no mesmo stack, de qualquer tipo.`;
  const falta = (t, serve, pede) => { const tem = cartas.filter(x => x.id !== alvo && (t === 'gerador' ? x.f.da?.ger : x.f.da?.rea)), bons = tem.filter(serve); if (bons.length) { if (prof < 3) for (const b of bons) { const r = porque(cartas, b.id, ctx, prof + 1); if (r) return `${f.nome} usaria ${b.f.nome}, mas: ${r}`; } return null; } return `${f.nome} precisa de um ${pede}, e ${tem.length ? `o que há aqui é ${tem.map(x => `${x.f.nome}, ${t} ${ou(t === 'gerador' ? x.f.da.ger.map(g => GERADOR[g]) : x.f.da.rea.map(r => REATOR[r]))}`).join('; ')}` : `não há nenhum ${t} no mesmo stack`}.`; };
  return (p.ger && falta('gerador', x => daGer(x, p.ger), `gerador ${GERADOR[p.ger]}`)) || (p.rea && falta('reator', x => daRea(x, p.rea), `reator ${ou(p.rea.map(r => REATOR[r]))}`)) || `Falta um suporte para ${f.nome}.`;
}
