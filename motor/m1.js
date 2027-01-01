// Módulo 1, Terawatt: Freighters, Mobile Factories, GW/TW Thrusters com isótopos, promoção e elevadores espaciais. Uma camada por cima do Core.
import { PILHAS } from './campanha.js';
import { U } from './regua.js';
import { liga, plural } from './voo.js';

export const CUPULA = { sub: 'submarina (site com o ícone de ondas)', bio: 'de astrobiologia (site com a folha)', atm: 'atmosférica (site com a nuvem)', push: 'push (site com o ícone push)' };
export const cupulaTxt = c => CUPULA[c] ?? `num site de tipo ${c}`;
const ZONA_SOLAR = { solar4: [4, 'Ceres'], solar5: [5, 'Jupiter'] }, aquas = n => plural(n, 'Aqua', 'Aquas'), FRETE = 'CZ';
/** As cartas do módulo têm preto e roxo, e nenhum lado branco. No motor: f é a carta na mão, v é o preto no espaço e r é o roxo. */
export const tresLados = c => ({ ...c, f: { ...c.f, soPreta: true }, v: c.f, r: c.v });

export const comModulo1 = Base => class extends Base {
  prepara() { super.prepara(); this.p.cargueiro = null; this.sel = 'foguete'; this.cuboSel = null; this.moveis = []; this.grande = null; this.isoTipo = null; this.elev = new Set(); this.limpaAno(); }
  limpaAno() { this.freteMoveu = false; this.pousados = new Set(); this.viajou = new Set(); this.ftViajou = new Set(); for (const c of this.moveis) c.foi = false; }
  fonte() { const f = super.fonte(); return this.dados._m1 ??= { ...f, cartas: [...f.cartas, ...this.dados.m1.cartas.map(tresLados)] }; }
  get tipos() { return [...super.tipos, 'gw', 'freighter']; }
  lancaveis() { return super.lancaveis().filter(id => !this.carta.get(id).f.soPreta); }
  produzAqui(c, s) { return c.esp === 'any' || super.produzAqui(c, s); }

  // ---------- o que existe ----------
  ehFrete(c) { return this.carta.get(c.id ?? c)?.tipo === 'freighter'; }
  /** Onde está a sua carta deste tipo: { k, c } num stack, { mao } na mão, ou null. */
  minha(tipo) { const id = this.mao.find(x => this.carta.get(x).tipo === tipo); if (id) return { mao: true, id }; for (const k in this.p) { const c = this.p[k]?.cartas.find(x => this.carta.get(x.id).tipo === tipo); if (c) return { k, c, id: c.id }; } return null; }
  get frete() { const m = this.minha('freighter'); return m?.c ? { ...m, f: this.face(m.c) } : null; }
  /** O Freighter promovido faz de toda fábrica uma Mobile Factory (1B6). */
  get frota() { return this.frete?.c.lado === 'r'; }
  get cubos() { return this.fabricas.size - (this.grande != null ? 1 : 0) + this.moveis.length; }
  carga(s = this.p.cargueiro) { return s ? this.massa(s) - s.cartas.filter(c => this.ehFrete(c)).reduce((a, c) => a + this.face(c).massa, 0) : 0; }
  /** O Freighter leva alguma coisa? Uma carta de massa 0 também é carga. */
  get carregado() { const s = this.p.cargueiro; return !!s && (s.cartas.length > 1 || s.ft > 0 || s.iso > 0); }
  /** Por que isto não entra no Freighter, ou null. */
  naoCabe(m, no, c) {
    const s = this.p.cargueiro; if (!s) return c && this.ehFrete(c) ? null : 'O stack do Freighter só existe com a carta Freighter nele.'; const f = this.frete?.f; if (!f) return 'O Freighter não está aqui.';
    if (f.soFabrica && !this.fabricas.has(no)) return `${f.nome} é Factory Loading Only: só recebe carga numa fábrica sua. Tirar a carga pode em qualquer lugar.`;
    const j = this.carga(); return j + m > f.carga ? `O limite de carga de ${f.nome} é ${f.carga}, sem contar a massa dele. ${j ? `Já leva ${j}, e isto` : 'Isto'} pesa ${m}.` : null;
  }
  cabe(d, m, no, c) { return d !== 'cargueiro' || !this.naoCabe(m, no, c); }
  podeSair(k, c) { return k !== 'cargueiro' || !this.ehFrete(c) || (this.grande == null && !this.carregado); }
  destinos(no, menos) { const c = this.p.cargueiro; return [...super.destinos(no, menos), ...(menos !== 'cargueiro' && (!c || c.no === no) ? ['cargueiro'] : [])]; }

  // ---------- qual nave se move ----------
  get nave() { return this.sel; }
  get naveP() { return this.sel === 'cubo' ? this.cuboSel : this.p[this.sel]; }
  get naveNome() { return this.sel === 'cubo' ? 'a Mobile Factory' : this.sel === 'cargueiro' ? 'o Freighter' : 'o foguete'; }
  get naveMoveu() { return this.sel === 'foguete' ? this.moveu : this.sel === 'cargueiro' ? this.freteMoveu : false; }
  get freteMotor() { const f = this.frete?.f; return f && { id: 'frete', nome: this.sel === 'cubo' ? 'Mobile Factory' : f.nome, frete: true, hab: f.hab, pivo: f.pivo, ab: 0 }; }
  motoresNave() { return this.sel === 'foguete' ? super.motoresNave() : this.freteMotor ? [this.freteMotor] : []; }
  get ligavelNave() { if (this.sel === 'foguete') return super.ligavelNave; const s = this.naveP; if (!s) return null; const w = Math.max(1, this.sel === 'cubo' ? this.frete?.f.massa ?? 1 : this.massa(s)) * U; return { no: s.no, wet: w, seco: w, cor: 'agua' }; }
  get ctx() { return { ...super.ctx, fabricas: this.fabricas }; }
  ligadoNave(m) { return this.sel === 'foguete' ? super.ligadoNave(m) : this.freteMotor && this.naveP ? liga(this.M, this.ligavelNave, this.freteMotor, this.ctx) : null; }
  get cartasNave() { return this.sel === 'foguete' ? super.cartasNave : this.frete ? [this.frete.c] : []; }
  get regras() {
    const r = super.regras; if (this.sel === 'foguete' || !this.frete) return r; const z = !this.powersat && ZONA_SOLAR[this.frete.f.hab];
    return { ...r, ...(this.frota ? { fabricas: { has: no => this.fabricas.has(no) || this.claims.has(no) } } : {}), ...(z ? { zonaMax: Math.min(r.zonaMax, z[0]), zonaTxt: `${this.frete.f.nome} é aquecido pelo Sol: sem Powersat, só vai até a zona de ${z[1]}.` } : {}) };
  }
  /** As naves que existem, com o motivo das que não podem se mover. */
  naves() {
    const l = [], f = this.p.cargueiro, preso = s => s.cartas.some(c => this.viajou.has(c.id)) || this.ftViajou.has(s); if (this.p.foguete) l.push({ nave: 'foguete', no: this.p.foguete.no, nome: 'Foguete', motivo: this.moveu ? 'Já se moveu este ano.' : null });
    if (f) l.push({ nave: 'cargueiro', no: f.no, nome: this.frete.f.nome, motivo: this.freteMoveu ? 'Já se moveu este ano.' : this.grande != null && this.colonias.has(this.grande) ? 'Este cubo virou uma colônia, e colônias não saem do lugar (1B6d).' : preso(f) ? 'Leva algo que já viajou este ano (H1b).' : null });
    if (this.frota) { for (const no of this.fabricas.keys()) if (no !== this.grande) l.push({ nave: 'cubo', no, nome: `Fábrica de ${this.nome(no)}`, motivo: this.colonias.has(no) ? 'Tem uma colônia, e colônias não saem do lugar (1B6d).' : this.pousados.has(no) ? 'Já se moveu este ano.' : null }); this.moveis.forEach((c, i) => l.push({ nave: 'cubo', i, no: c.no, nome: 'Mobile Factory', motivo: c.foi ? 'Já se moveu este ano.' : null })); }
    return l;
  }
  travaMovimento() {
    if (this.sel === 'foguete') { const f = this.p.foguete; return super.travaMovimento() ?? (f.cartas.some(c => this.viajou.has(c.id)) || this.ftViajou.has(f) ? ['O foguete leva algo que já viajou este ano em outra nave. Nada se move duas vezes no mesmo ano.', 'H1b'] : null); }
    const n = this.naves().find(x => x.nave === this.sel && (x.nave !== 'cubo' || (x.i != null ? this.moveis[x.i] === this.cuboSel : x.no === this.cuboSel?.no && this.cuboSel?.fab))); return !n ? ['Esta nave não existe mais.', '1B'] : n.motivo ? [n.motivo, '1A3'] : null;
  }
  faz_nave(r) { this.sel = r.nave; this.cuboSel = r.nave !== 'cubo' ? null : r.i != null ? this.moveis[r.i] : { no: r.de, fab: true, cartas: [], ft: 0 }; }
  /** O cubo saiu da Claim: a fábrica deixa de existir (1B6c). */
  abandona(no) { const t = this.M.nos[no].site.tipo, antes = this.preco(t); this.fabricas.delete(no); if (this.grande === no) this.grande = null; this.diz(`A fábrica de ${this.nome(no)} saiu do lugar: o preço do tipo ${t} vai de ${antes} para ${this.preco(t)} (1B6c).`, { k: 'dinheiro' }); }
  /** Um cubo em cima da sua Claim vira fábrica na hora (1B6c). */
  assenta(no) {
    if (!this.frota || !this.claims.has(no) || this.fabricas.has(no)) return; const i = this.moveis.findIndex(c => c.no === no), g = this.p.cargueiro?.no === no; if (i < 0 && !g) return; const t = this.M.nos[no].site.tipo, antes = this.preco(t);
    this.fabricas.set(no, this.ano); if (i >= 0) { if (this.moveis[i].foi) this.pousados.add(no); this.moveis.splice(i, 1); } else this.grande = no; this.diz(`Fábrica em ${this.nome(no)}: o cubo pousou na sua Claim. O preço do tipo ${t} vai de ${antes} para ${this.preco(t)} (1B6c).`, { k: 'cumpriu', no });
  }
  * move(r) {
    if (this.sel === 'foguete') return yield* super.move(r); const de = this.no;
    if (this.sel === 'cubo' && this.cuboSel.fab) this.abandona(de); else if (this.sel === 'cargueiro' && this.grande === de) this.abandona(de); if (this.sel === 'cubo' && !this.cuboSel.fab) this.moveis.splice(this.moveis.indexOf(this.cuboSel), 1);
    yield* super.move(r);
  }
  fimDoMove() {
    if (this.sel === 'foguete') { const f = this.p.foguete; if (f) { for (const c of f.cartas) this.viajou.add(c.id); this.ftViajou.add(f); } return super.fimDoMove(); }
    if (this.sel === 'cargueiro') { this.freteMoveu = true; const s = this.p.cargueiro; if (s) { for (const c of s.cartas) this.viajou.add(c.id); this.ftViajou.add(s); this.assenta(s.no); } }
    else if (this.cuboSel) { const no = this.cuboSel.no; this.moveis.push({ no, foi: true, cartas: [], ft: 0 }); this.assenta(no); }
    this.mov = null; this.sel = 'foguete'; this.cuboSel = null;
  }
  perdeNave() { if (this.sel !== 'cubo') return super.perdeNave(); this.cuboSel = null; }
  * chegada(d) {
    if (this.sel !== 'cubo') return yield* super.chegada(d); if (d.t !== 'radhaz') return true; const f = this.frete.f; if (f.hab === 'imune') return true;
    const net = Math.max(0, this.mov.n.net), mais = this.season === 'red' ? 2 : 0, x = this.d6('um dado de Radiation Belt'), res = x - net + mais, cai = f.rad < res; this.diz(`Radiation Belt: saiu ${x} − ${net} de net thrust${mais ? ' + 2 da season vermelha' : ''} = ${res}. A Mobile Factory tem Rad-Hard ${f.rad}: ${cai ? 'se perdeu' : 'nada aconteceu'} (1B6e).`, { k: cai ? 'dano' : 'perigo', dado: x }); if (cai) this.cuboSel = null; return !cai;
  }

  // ---------- perder o Freighter (1B6e, 1B7) ----------
  /** Carga que falha num cinto ou num flare só dá Glitch ao stack inteiro. */
  perdeTodas(k, serve, total, rad) {
    const s = this.p[k]; if (k !== 'cargueiro' || !s) return super.perdeTodas(k, serve, total, rad); const fr = s.cartas.find(c => this.ehFrete(c));
    if (!rad) { const l = s.cartas.filter(serve).sort((a, b) => this.ehFrete(a) - this.ehFrete(b)); return l.map(c => this.perde(k, c, total)); }
    if (serve(fr)) return [this.perde(k, fr, total)]; if (s.glitch || !s.cartas.some(serve)) return []; s.glitch = true; return ['a carga do Freighter falhou, e o stack inteiro ficou com um Glitch em vez de perder cartas'];
  }
  desmancha(k) { const s = this.p[k]; if (k !== 'cargueiro' || !s) return super.desmancha(k); s.ft = 0; s.iso = 0; for (const c of [...s.cartas].sort((a, b) => this.ehFrete(a) - this.ehFrete(b))) this.perde(k, c); }
  /** A carga que sobra vira um posto; sem vaga, volta para a mão. */
  largaCarga() {
    const s = this.p.cargueiro; if (!s) return; const resto = s.cartas.filter(c => !this.ehFrete(c)); if (!resto.length && !s.ft && !s.iso) return; const d = ['posto1', 'posto2'].find(x => this.p[x]?.no === s.no) ?? ['posto1', 'posto2'].find(x => !this.p[x]);
    if (!d) { for (const c of resto) this.volta('cargueiro', c); s.ft = 0; s.iso = 0; this.diz('Sem vaga para um posto, a carga do Freighter voltou para a mão.', { k: 'carga' }); return; }
    const p = this.cria(d, s.no); p.cartas.push(...resto); p.ft += s.ft; if (s.iso) p.iso = (p.iso || 0) + s.iso; if (this.ftViajou.has(s)) this.ftViajou.add(p); if (s.glitch) p.glitch = true; s.cartas = s.cartas.filter(c => this.ehFrete(c)); s.ft = 0; s.iso = 0; this.diz(`A carga do Freighter ficou num posto: ${PILHAS[d]}.`, { k: 'carga' });
  }
  perde(k, c, total) {
    if (!this.ehFrete(c) || k !== 'cargueiro') return super.perde(k, c, total); const nome = this.face(c).nome; this.largaCarga();
    if (c.lado === 'r') {
      const livre = this.moveis.findIndex(() => true), fab = [...this.fabricas.keys()].filter(no => no !== this.grande), no = livre >= 0 ? this.moveis[livre].no : fab.find(x => !this.colonias.has(x)) ?? fab[0];
      if (no != null) { if (this.grande != null) this.abandona(this.grande); if (livre >= 0) this.moveis.splice(livre, 1); else this.grande = no; this.p.cargueiro = { no, cartas: [c], ft: 0 }; this.freteMoveu = true; return `${nome} se perdeu, mas a frota continua: o cubo de ${this.nome(no)} passa a ser o Freighter (1B7a)`; }
    }
    this.volta(k, c); return `${nome} voltou para a mão`;
  }
  volta(k, c) { if (k === 'cargueiro' && this.ehFrete(c)) { this.largaCarga(); if (this.grande != null) this.abandona(this.grande); super.volta(k, c); this.p.cargueiro = null; if (this.sel === 'cargueiro' && !this.mov) this.sel = 'foguete'; return; } super.volta(k, c); }

  // ---------- pesquisa, isótopos e promoção ----------
  pesquisa(t) { const q = super.pesquisa(t); if (q.ids.length && (t === 'gw' || t === 'freighter') && this.minha(t)) q.motivo = `Você já tem um ${t === 'gw' ? 'GW Thruster' : 'Freighter'}, e só pode ter 1. Para trocar, descarte o que tem (1A4).`; return q; }
  entregas(no, op) { op(false, { k: 'entregar', no, texto: `Delivery de ${this.nome(no)}` }, 'Com o Módulo 1 não existe Delivery: quem traz os produtos para LEO é o Freighter (1A9).', '1A9'); }
  /** Por que esta carta não pode ser promovida em `no`, ou null. */
  semPromover(c, no) { const x = this.carta.get(c.id), s = this.M.nos[no].site, cup = x.cupula, serve = n => { const y = this.M.nos[n].site; return y && (y.tipo === cup || !!y[cup]); }; if (!s || !this.colonias.has(no) || !serve(no)) return `${this.face(c).nome} só é promovida numa colônia sua ${cupulaTxt(cup)}. ${!s ? 'Ela não está num site.' : !serve(no) ? `${this.nome(no)} não serve.` : `${this.nome(no)} serve, mas falta a colônia.`}`; return null; }
  operacoes(nao) {
    const l = super.operacoes(nao), ja = this.operou, op = (pode, o, motivo, regra) => pode && !ja ? l.push(o) : !ja && nao.push({ ...o, motivo, regra });
    for (const k in this.p) for (const c of this.p[k]?.cartas ?? []) if (c.lado === 'v' && this.carta.get(c.id).cupula) { const m = this.semPromover(c, this.p[k].no); op(!m, { k: 'promover', id: c.id, de: k, texto: `Promote: ${this.face(c).nome} vira ${this.carta.get(c.id).r.nome}` }, m, '1A5'); }
    for (const c of this.p.leo.cartas) if (c.lado === 'v' && this.carta.get(c.id).esp === 'any') op(false, { k: 'vender', id: c.id, texto: `Free Market: vender ${this.face(c).nome}` }, 'Um Freighter de tipo ANY qualquer fábrica faz: ninguém em LEO paga por ele.', '1A8a');
    if (this.isoTipo) { const fs = [...this.fabricas.keys()], bons = fs.filter(no => this.M.nos[no].site.tipo === this.isoTipo); for (const no of bons) op(this.vagas(no, 1).length, { k: 'isotopo', no, texto: `Factory Refuel em ${this.nome(no)}: 1 tanque de isótopo ${this.isoTipo}` }, 'Não há stack aqui nem vaga para um posto novo.', '1C1a'); if (fs.length && !bons.length) op(false, { k: 'isotopo', texto: 'Factory Refuel de isótopo' }, `O seu GW Thruster usa isótopo de tipo ${this.isoTipo}, e ele só se faz numa fábrica de tipo ${this.isoTipo}.`, '1Cb'); }
    this.dados.m1.elevadores.forEach((e, i) => { if (this.elev.has(i)) return; const ponta = no => this.fabricas.has(no) ? 'fab' : this.p.cargueiro?.no === no || this.moveis.some(c => c.no === no) ? 'cubo' : null, [a, b] = e.map(ponta); if (!a && !b) return; const t = `Space Elevator: ${e.map(n => this.nome(n)).join(' ↔ ')}`, ok = a && b && (a === 'fab' || b === 'fab'); op(ok, { k: 'elevador', i, texto: t }, `Precisa de uma fábrica sua numa ponta e de um cubo seu na outra (fábrica, Freighter ou Mobile Factory). ${a === 'fab' || b === 'fab' ? `Falta o cubo em ${this.nome(a ? e[1] : e[0])}.` : 'Falta a fábrica.'}`, '1B9'); });
    return l;
  }
  * op_isotopo(r) { this.operou = true; yield* this.guardaAgua(r.no, 1, `Factory Refuel de isótopo ${this.isoTipo} em ${this.nome(r.no)}`, true); }
  * op_promover(r) {
    if (this.p[r.de].glitch) this.gatilho([r.de], 'esta operação'); const c = this.p[r.de]?.cartas.find(x => x.id === r.id); this.operou = true; if (!c) return; const antes = this.face(c).nome; c.lado = 'r'; this._mot = null; this.ajusta(() => {}); if (this.p.foguete) this.p.foguete.wet = Math.max(this.p.foguete.wet, this.seco); this.ligaSozinho(); this.diz(`Promote: ${antes} virou ${this.face(c).nome}, o lado roxo (1A5).`, { k: 'cumpriu' });
    if (this.ehFrete(c)) { this.diz('A frota está completa: todas as suas fábricas agora são Mobile Factories e podem voar como o Freighter (1B6).', { k: 'cumpriu' }); for (const no of [...this.claims]) this.assenta(no); }
  }
  * op_produzir(r) { yield* super.op_produzir(r); const t = this.carta.get(r.id); if (t.tipo === 'gw' && this.isoTipo !== t.esp) { const velho = this.isoTipo; this.isoTipo = t.esp; this.diz(`O seu isótopo ${velho ? 'passa a ser' : 'é'} o de tipo ${t.esp}: fábricas de tipo ${t.esp} podem fazer 1 tanque dele por operação (1Cb).`, { k: 'agua' }); } }

  // ---------- Epic Hazard e elevadores (1A6, 1B9) ----------
  * epico(oque) { const r = yield* this.escolhe(`Epic Hazard: ${oque}`, [{ k: 'rolar', texto: 'Rolar 1 dado', v: 0 }, ...(this.aquas >= this.finao ? [{ k: 'finao', texto: `Pagar FINAO: ${aquas(this.finao)}`, v: 1 }] : [])], { k: 'perigo', sempre: true, oque, epico: true }); if (r.v) { this.p.leo.ft -= this.finao; this.diz(`FINAO: pagou ${aquas(this.finao)} e passou sem dado (1A6a).`, { k: 'perigo' }); return true; } const d = this.d6('um dado de Epic Hazard'); this.diz(`Epic Hazard, ${oque}: saiu ${d}. ${d === 1 ? 'Falhou' : 'Deu certo: só o 1 falha'}.`, { k: d === 1 ? 'dano' : 'perigo', dado: d }); return d !== 1; }
  * op_elevador(r) {
    const e = this.dados.m1.elevadores[r.i]; this.operou = true; const nome = e.map(n => this.nome(n)).join(' e ');
    if (!(yield* this.epico(`o elevador entre ${nome}`))) {
      const fr = this.p.cargueiro, i = this.moveis.findIndex(c => e.includes(c.no)); if (i >= 0) { this.moveis.splice(i, 1); this.diz('A Mobile Factory que fazia a obra se perdeu.', { k: 'dano' }); } else if (fr && e.includes(fr.no) && this.grande !== fr.no) this.diz(`${this.perde('cargueiro', fr.cartas.find(c => this.ehFrete(c)))}.`, { k: 'dano' });
      else { const no = e.filter(n => this.fabricas.has(n)).sort((a, b) => this.colonias.has(a) - this.colonias.has(b))[0]; if (this.grande === no && fr) this.diz(`${this.perde('cargueiro', fr.cartas.find(c => this.ehFrete(c)))}.`, { k: 'dano' }); else this.abandona(no); } return;
    }
    this.elev.add(r.i); this.diz(`Space Elevator entre ${nome}! Cartas e tanques passam de uma ponta à outra de graça, e cada fábrica ligada a ele vale o dobro do preço no fim (1B9).`, { k: 'cumpriu' });
    for (const no of e) if (this.M.nos[no].site) { if (!this.claims.has(no)) { this.busted.delete(no); yield* this.poeClaim(no); } this.assenta(no); }
  }
  * poeClaim(no) { yield* super.poeClaim(no); this.assenta(no); }
  /** A outra ponta do elevador que você pode usar a partir de `no`. */
  pontas(no) { return [...this.elev].map(i => this.dados.m1.elevadores[i]).filter(e => e.includes(no) && e.some(n => this.fabricas.has(n))).map(e => e.find(n => n !== no)); }

  // ---------- ações livres ----------
  livres(nao) {
    const l = super.livres(nao), s = this.p.cargueiro;
    for (const n of this.naves()) { const sel = n.nave === this.sel && (n.nave !== 'cubo' || n.no === this.cuboSel?.no), o = { k: 'nave', nave: n.nave, de: n.no, ...(n.i != null ? { i: n.i } : {}), sel, texto: `Mover: ${n.nome}` }; if (n.motivo) nao.push({ ...o, motivo: n.motivo, regra: '1A3' }); else if (!sel && !this.mov) l.push(o); }
    if (s) for (const k of this.aqui(s.no)) if (k !== 'cargueiro') for (const c of this.p[k].cartas) { const m = this.naoCabe(this.face(c).massa, s.no, c); if (m) nao.push({ k: 'carta', id: c.id, de: k, para: 'cargueiro', texto: `${this.face(c).nome}: ${PILHAS[k]} → Freighter`, motivo: m, regra: '1B3' }); }
    if (s && !this.podeSair('cargueiro', this.frete.c)) nao.push({ k: 'decom', id: this.frete.id, de: 'cargueiro', texto: `Tirar ${this.frete.f.nome} do stack`, motivo: this.grande != null ? 'Este cubo é a fábrica daqui. Para tirá-lo, voe com ele.' : 'Tire antes a carga que ele leva.', regra: '1B2' });
    for (const k in this.p) for (const para of this.p[k] ? this.pontas(this.p[k].no) : []) for (const d of this.destinos(para, k)) {
      const t = `${PILHAS[k]} → ${PILHAS[d]}, pelo elevador até ${this.nome(para)}`, x = this.p[k]; if (d === 'cargueiro' && !this.p.cargueiro) continue;
      for (const c of x.cartas) if (!(k === 'cargueiro' && this.ehFrete(c)) && this.cabe(d, this.face(c).massa, para, c)) l.push({ k: 'carta', id: c.id, de: k, para: d, no: para, risco: !!(x.glitch || this.p[d]?.glitch), texto: `${this.face(c).nome}: ${t}` });
      for (const [q, iso] of [[x.ft], [x.iso || 0, true]]) for (let n = 1; n <= q && this.cabe(d, n, para); n++) l.push({ k: 'ft', de: k, para: d, no: para, n, ...(iso ? { iso } : {}), texto: `${plural(n, 'tanque', 'tanques')}${iso ? ' de isótopo' : ''}: ${t}` });
    }
    if (s && this.frota && !this.carregado && !s.glitch) for (const no of [...[...this.fabricas.keys()].filter(x => x !== this.grande), ...new Set(this.moveis.map(c => c.no))]) if (no !== s.no) l.push({ k: 'trocacubo', no, texto: `Big Cube Swap: o Freighter troca de lugar com o cubo de ${this.nome(no)}` });
    return l;
  }
  /** Tanques que já viajaram levam a marca para o stack novo (H1b). */
  levaMarca(r, faz) { const de = this.p[r.de ?? 'foguete'], m = this.ftViajou.has(de); faz(); if (m && r.para && this.p[r.para] && r.para !== 'leo') this.ftViajou.add(this.p[r.para]); if (m && !r.para && this.p.foguete) this.ftViajou.add(this.p.foguete); }
  faz_ft(r) { this.levaMarca(r, () => super.faz_ft(r)); }
  faz_encher(r) { this.levaMarca(r, () => super.faz_encher(r)); }
  faz_esvaziar(r) { this.levaMarca({ ...r, de: 'foguete' }, () => super.faz_esvaziar(r)); }
  faz_trocar(r) { const a = this.ftViajou.has(this.p.foguete), b = this.ftViajou.has(this.p[r.com]); super.faz_trocar(r); if (a) this.ftViajou.add(this.p[r.com]); if (b) this.ftViajou.add(this.p.foguete); }
  faz_trocacubo(r) {
    const s = this.p.cargueiro, a = s.no, i = this.moveis.findIndex(c => c.no === r.no), eraFab = this.fabricas.has(r.no) && i < 0; if (i >= 0) this.moveis.splice(i, 1); if (this.grande === a) { this.grande = null; this.pousados.add(a); } else this.moveis.push({ no: a, foi: true, cartas: [], ft: 0 });
    s.no = r.no; if (eraFab) this.grande = r.no; this.freteMoveu = true; this.diz(`Big Cube Swap: o Freighter agora está em ${this.nome(r.no)}, e uma Mobile Factory ficou em ${this.nome(a)}. Nenhum dos dois se move mais este ano (1B8).`, { k: 'carga' }); this.assenta(a); this.assenta(r.no);
  }

  // ---------- o ano e os pontos ----------
  antes() { super.antes(); if (!this.naveP && this.sel !== 'foguete') { this.sel = 'foguete'; this.cuboSel = null; } if (!this.p.foguete && this.sel === 'foguete' && this.p.cargueiro && !this.freteMoveu && !this.naves().find(n => n.nave === 'cargueiro').motivo) this.sel = 'cargueiro'; }
  * viraAno() {
    for (const i of this.elev) { const e = this.dados.m1.elevadores[i]; if (!e.some(n => this.fabricas.has(n))) { this.elev.delete(i); this.diz(`O elevador entre ${e.map(n => this.nome(n)).join(' e ')} caiu: nenhuma ponta tem fábrica (1B9f).`, { k: 'dano' }); } }
    const fim = yield* super.viraAno(); this.sel = 'foguete'; this.cuboSel = null; this.limpaAno(); return fim;
  }
  * evento(season) {
    const n0 = this.log.length; yield* super.evento(season); const l = this.log.slice(n0).find(x => /Solar Flare de força/.test(x.t)); if (!l || !this.frota || this.frete.f.hab === 'imune') return; const rad = this.frete.f.rad, cai = this.moveis.filter(c => !this.abrigo(c.no) && rad < l.dado + this.M.zonas[this.M.nos[c.no].z].solar); if (!cai.length) return;
    this.moveis = this.moveis.filter(c => !cai.includes(c)); this.diz(`O flare também tirou de serviço ${plural(cai.length, 'Mobile Factory', 'Mobile Factories')} em voo: a Rad-Hard delas é ${rad} (1B6e).`, { k: 'dano' });
  }
  kreutz() { super.kreutz(); if (this.grande != null && !this.fabricas.has(this.grande)) this.grande = null; const s = this.M.porNome.get('Kreutz Sungrazer'); this.moveis = this.moveis.filter(c => c.no !== s); }
  placar() {
    const p = super.placar(), liga = new Set([...this.elev].flatMap(i => this.dados.m1.elevadores[i])), fab = p.l.find(x => x.k === 'fabricas'); [...this.fabricas.keys()].forEach((no, i) => { if (!liga.has(no)) return; const v = this.preco(this.M.nos[no].site.tipo); fab.vp += v; p.total += v; fab.como[i] = `${this.nome(no)} (${this.M.nos[no].site.tipo}): 1 + ${v} × 2, pelo elevador`; });
    const soltos = this.moveis.length + (this.p.cargueiro && this.grande == null ? 1 : 0); if (soltos || this.frete) { p.l.push({ k: 'cubos', nome: 'Freighter e Mobile Factories', n: soltos, vp: soltos, como: ['1 VP por cubo no mapa que não é fábrica'] }); p.total += soltos; } return p;
  }
};
