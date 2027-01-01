// O conselheiro do Módulo 2: lançar uma Bernal, ancorar a casa, e usar os Colonists. Devolve null quando não tem nada a dizer.
import { U } from './regua.js';
import { viagens, liga, plural } from './voo.js';
import { cadeias } from './cadeia.js';

const soma = (l, f) => l.reduce((a, x) => a + f(x), 0), SLOTS = ['bernal1', 'bernal2'];
const nota = r => r.turnos + r.perigos * 3 + (r.rad || 0) * 4, geo = (P, id) => P.carta.get(id).f.hab === 'geo';
const lares = (P, c) => P.M.nos.filter(n => n.casa === 'terra' && !P.ondeAncora(n.id, c)).map(n => n.id);
/** O net thrust da Bernal com estes suportes e um pouco de combustível. Um gerador fraco pode deixá-la parada. */
function forca(P, id, xs) { const fs = [{ ...P.face({ id, lado: 'f' }), id, tipo: 'bernal' }, ...xs.map(x => ({ ...P.face(x), id: x.id, tipo: P.carta.get(x.id).tipo }))], seco = soma(fs, f => f.massa) * U, e = { no: P.M.leo, wet: seco + 5 * U, seco, cor: 'terra' }; return Math.max(-9, ...P.imagina(fs).motores.filter(m => m.id === id && !m.motivo).map(m => liga(P.M, e, m, P.ctx)).filter(n => !n.motivo).map(n => n.net)); }
/** Os suportes mais leves que ancorariam esta Bernal com as cartas de `l`, ou null. Cada um: { id, peso, onde }. */
export function suportes(P, id, l) {
  const cs = l.filter(x => x.id !== id && ['generator', 'reactor', 'radiator'].includes(P.carta.get(x.id).tipo)).flatMap(x => P.carta.get(x.id).tipo === 'radiator' && x.onde === 'mao' ? [{ ...x, peso: 'l' }, { ...x, peso: 'p' }] : [x]); let m = null;
  for (const pesado of [false, true]) { const us = cs.filter(x => !x.peso || x.onde !== 'mao' || (x.peso === 'p') === pesado), b = [{ id, f: P.face({ id, lado: 'f' }) }, ...us.map(x => ({ id: x.id, f: P.face(x) }))]; for (const k of cadeias(b, id, { zona: 2, push: P.powersat })) if (k.ok) { const xs = [...new Set([...k.sup, ...(k.radiadores ?? [])])].map(i => us.find(u => u.id === i)), q = soma(xs, x => P.face(x).massa + (x.onde === 'mao' ? P.face(x).massa : 0)); if (forca(P, id, xs) < 1) continue; if (!m || q < m.q) m = { xs, q }; } } return m?.xs ?? null;
}
/** As perguntas que só este módulo faz. */
export function perguntaM2(P, { o, i, diz }) {
  const k = o[0].k, x = q => P.carta.get(q.id); if (k === 'dispensa') return diz(o.findIndex(q => q.d === 'fila'), o[0].texto, 'Uma Bernal a menos sustenta menos gente.');
  if (k === 'escudo') return diz(i(q => q.n === 6), 'Ponha 6 tanques', 'Dá para dois burns, sem pesar demais.') || diz(0, o[0].texto, 'O tanque não aceita mais.');
  if (k === 'entrega') { const l = o.filter(q => q.id).sort((a, b) => (x(a).esp === 'any' ? 0 : P.preco(x(a).esp)) - (x(b).esp === 'any' ? 0 : P.preco(x(b).esp))); return diz(o.indexOf(l[0]), l[0].texto, 'É a que menos dinheiro renderia.'); }
  if (k === 'domo') { const v = q => { const s = P.M.nos[q.no].site; return (s.sub ? 2 : 0) + (s.bio ? 1 : 0); }, l = o.filter(q => q.no != null).sort((a, b) => v(b) - v(a)); return diz(o.indexOf(l[0]), l[0].texto, 'É a colônia que mais vale.'); }
  if (k === 'morador') return diz(0, o[0].texto, 'Outro Colonist chega no lugar dele.'); if (k === 'escolhida') return diz(0, o[0].texto, 'Ela vem com os suportes dos outros baralhos.'); return null;
}
/** A Bernal no meio do voo. */
export function bernalVoando(P, { o, i, diz }, mem) {
  const V = mem.alvoB != null ? viagens(P.M, P.motores(), P.ligavel, P.ctx, P.regras, { alvo: mem.alvoB, agora: P.estado() }).para(mem.alvoB) : null, p = V?.passos[0];
  return (p?.turno === 1 && diz(i(x => x.rota === p.rota && x.para === p.no), `Siga para ${P.nome(p.no)}`, 'É o caminho da Bernal.')) || diz(i('parar'), 'Pare aqui', 'No ano que vem ela anda de novo.') || diz(0, o[0].texto, 'Num lander burn não se para.');
}
/** O que fazer sem gastar plano: promover, mudar gente, ancorar. */
export function conselhoM2(P, { o, i, diz }) {
  const h = i('homestead'); if (h >= 0) return diz(h, o[h].texto, 'A colônia fica para sempre, e vale mais que o dinheiro do produto. Outro Colonist chega de graça.');
  const pr = i(x => x.k === 'promover' && P.carta.get(x.id).regraPromo === '2A3'); if (pr >= 0) return diz(pr, o[pr].texto, 'O lado roxo é melhor em tudo.');
  const an = i('ancorar'); if (an >= 0) return diz(an, o[an].texto, P.home ? 'Uma segunda Bernal vale 4 VP mais a água das fábricas ao lado, e traz outro Colonist.' : 'Vira o seu Home Bernal: 10 VP no fim, 1 Aqua por ano, o privilégio da Crew e um Colonist.');
  const na = i('nano'); if (na >= 0) return diz(na, o[na].texto, 'Cada cubo no mapa vale VP.');
  const sobra = i(x => x.k === 'decom' && x.de === 'orbita'); if (sobra >= 0 && P.mao.length < 4) return diz(sobra, o[sobra].texto, 'Em LEO ela não tem de onde tirar combustível. Na mão, pode ser lançada direto para a casa.'); return null;
}
/** O plano da casa. Devolve { a } com a próxima ação, ou { junta, usa, total } se falta dinheiro, ou null. */
export function planoCasa(P, { o, i, diz }, mem, mao) {
  if (P.home) return null; const M = P.M, k = SLOTS.find(x => P.cartaB(x) && !P.cartaB(x).ancora), resta = P.cen.max - P.ano, porque = 'Um Home Bernal vale 10 VP, rende 1 Aqua por ano e destrava o privilégio da sua Crew.';
  if (k) {
    const s = P.p[k], c = P.cartaB(k), alvos = lares(P, c), l = [...mao, ...s.cartas.map(x => ({ ...x, onde: k }))], xs = suportes(P, c.id, l), nome = P.face(c).nome; if (!xs) { const a = busca(c.id, l); return a && { a, usa: new Set() }; } const usa = new Set(xs.map(x => x.id));
    const sobe = xs.filter(x => x.onde === 'mao'), custo = soma(sobe, x => P.face(x).massa); if (sobe.length) { if (P.operou) return { usa, total: custo }; if (P.aquas >= custo) { mem.boost = sobe.map(x => ({ id: x.id, peso: x.peso })); const a = diz(i('boost'), `Lance ${sobe.map(x => P.nomeDe(x.id, x.peso)).join(', ')}`, `É o suporte que falta para ancorar ${nome}.`); return a && { a, usa }; } return { junta: true, usa, total: custo, nome }; }
    const falta = xs.find(x => x.onde !== k); if (falta) { const a = diz(i(x => x.k === 'carta' && x.id === falta.id && x.para === k), `Passe ${P.face(falta).nome} para a Bernal`, 'Ancorar gasta os suportes, e eles precisam estar com ela.'); return a && { a, usa }; }
    if (P.bernalMoveu) return { usa, total: 0 }; if (P.sel !== k) { const a = diz(i(x => x.k === 'nave' && x.nave === k), `Escolha a Bernal ${nome}`, 'É a vez dela de voar até uma Home Orbit.'); return a && { a, usa }; }
    const seco = P.seco, wet0 = P.p[k].wet, rota = t => { const V = viagens(M, P.motores(), { ...P.ligavel, wet: wet0 + t * U }, P.ctx, P.regras, { maxTurnos: 5 }); return alvos.map(no => ({ no, r: V.resumo(no), p: () => V.para(no) })).filter(x => x.r).sort((a, b) => nota(a.r) - nota(b.r))[0]; };
    const ja = rota(0); if (ja) { mem.alvoB = ja.no; const p = ja.p(), q = p?.passos[0], a = q && diz(i(x => x.k === 'passo' && x.rota === q.rota && x.para === q.no), `Voe com a Bernal rumo a ${P.nome(ja.no)}`, `Chega em ${plural(ja.r.turnos, 'ano', 'anos')}, contando este. ${porque}`); return a && { a, usa }; }
    for (const t of [1, 2, 3, 4, 5, 6, 7, 8, 10, 12]) { const r = rota(t); if (!r) continue; if (P.aquas < t) return { junta: true, usa, total: t, nome }; const a = diz(i(x => x.k === 'encher' && x.de === 'leo' && x.n === t), `Ponha ${plural(t, 'tanque', 'tanques')} na Bernal`, `Dá para chegar a ${P.nome(r.no)}. No tanque dela, a água vira terra.`); return a && { a, usa }; } return null;
  }
  const id = P.mao.find(x => P.ehBernal(x) && !geo(P, x)); if (!id) { if (P.operou || resta < 12 || P.mao.some(x => P.ehBernal(x))) return null; const j = i(x => x.k === 'pesquisar' && x.tipo === 'bernal'); return j < 0 ? null : { a: diz(j, `Pesquise ${P.carta.get(o[j].id).f.nome}`, porque, 'Ela vem com um gerador, que é o suporte que ela pede.'), usa: new Set() }; }
  const xs = suportes(P, id, mao), usa = new Set([id, ...(xs ? xs.map(x => x.id) : mao.filter(x => P.face(x).da?.ger?.includes('e')).slice(0, 1).map(x => x.id))]); if (!xs) { const a = busca(id, mao); return a ? { a, usa } : { junta: true, usa, total: 18, nome: P.carta.get(id).f.nome }; }
  const sobe = xs.filter(x => x.onde === 'mao'), lanca = 10 + soma(sobe, x => P.face(x).massa), total = lanca + 4; if (resta < 4) return null; if (P.operou) return { usa, total }; if (P.aquas < total) return { junta: true, usa, total, nome: P.carta.get(id).f.nome };
  mem.boost = [{ id, peso: undefined }, ...sobe.map(x => ({ id: x.id, peso: x.peso }))]; const a = diz(i('boost'), `Lance ${P.carta.get(id).f.nome}${sobe.length ? ` com ${sobe.map(x => P.nomeDe(x.id, x.peso)).join(', ')}` : ''}`, porque, `Custa ${plural(lanca, 'Aqua', 'Aquas')}, e mais uns 4 de combustível até uma Home Orbit.`); return a && { a, usa };
  /** A pesquisa que completa os suportes dela. */
  function busca(b, l) {
    if (P.operou) return null; const ps = o.map((x, j) => ({ x, j })).filter(({ x }) => x.k === 'pesquisar'), bom = ps.find(({ x }) => suportes(P, b, [...l, ...x.ids.map(id => ({ id, lado: 'f', onde: 'mao' }))])); if (bom) return diz(bom.j, `Pesquise ${P.carta.get(bom.x.id).f.nome}`, `Com ela, ${P.carta.get(b).f.nome} já pode ser ancorada.`);
    const ger = l.some(x => P.face(x).da?.ger?.includes('e')), q = ps.find(({ x }) => x.tipo === (ger ? 'reactor' : 'generator')) ?? ps.find(({ x }) => x.tipo === 'radiator'); return q ? diz(q.j, `Pesquise ${P.carta.get(q.x.id).f.nome}`, `${P.carta.get(b).f.nome} precisa de um gerador elétrico (e) que funcione. Esta carta aproxima disso, e a próxima do baralho pode servir melhor.`) : null;
  }
}
