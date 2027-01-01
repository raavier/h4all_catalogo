// O que os Módulos 1 e 2 têm em comum: escolher que nave se move, promover cartas e o Epic Hazard. Uma camada entre o Core e os módulos.
import { plural } from './voo.js';

export const CUPULA = { sub: 'submarina (site com o ícone de ondas)', bio: 'de astrobiologia (site com a folha)', atm: 'atmosférica (site com a nuvem)', push: 'push (site com o ícone push)' };
export const cupulaTxt = c => CUPULA[c] ?? `num site de tipo ${c}`;
const aquas = n => plural(n, 'Aqua', 'Aquas');
/** As cartas pretas dos módulos não têm lado branco. No motor: f é a carta na mão, v é o preto no espaço e r é o roxo. */
export const tresLados = c => ({ ...c, f: { ...c.f, soPreta: true }, v: c.f, r: c.v });

export const comFrota = Base => class extends Base {
  prepara() { super.prepara(); this.sel = 'foguete'; this.cuboSel = null; }
  limpaAno() { this.viajou = new Set(); this.ftViajou = new Set(); }
  lancaveis() { return super.lancaveis().filter(id => !this.carta.get(id).f.soPreta); }

  // ---------- qual nave se move ----------
  get nave() { return this.sel; }
  /** A nave escolhida usa a Fuel Strip? */
  get deTanque() { return this.sel === 'foguete' || this.sel.startsWith('bernal'); }
  get tanque() { return this.sel.startsWith('bernal') ? this.sel : 'foguete'; }
  preso(s) { return s.cartas.some(c => this.viajou.has(c.id)) || this.ftViajou.has(s); }
  /** As naves que existem, com o motivo das que não podem se mover. */
  naves() { return this.p.foguete ? [{ nave: 'foguete', no: this.p.foguete.no, nome: 'Foguete', motivo: this.moveu ? 'Já se moveu este ano.' : null }] : []; }
  /** A nave escolhida é esta da lista? */
  ehSel(n) { return n.nave === this.sel; }
  travaMovimento() {
    if (this.sel === 'foguete') { const f = this.p.foguete; return super.travaMovimento() ?? (this.preso(f) ? ['O foguete leva algo que já viajou este ano em outra nave. Nada se move duas vezes no mesmo ano.', 'H1b'] : null); }
    const n = this.naves().find(x => this.ehSel(x)); return !n ? ['Esta nave não existe mais.', '1B'] : n.motivo ? [n.motivo, '1A3'] : this.deTanque ? super.travaMovimento() : null;
  }
  faz_nave(r) { this.sel = r.nave; this.cuboSel = null; if (this.deTanque) this.ligaSozinho(); }
  marcaViagem(s) { for (const c of s.cartas) this.viajou.add(c.id); this.ftViajou.add(s); }
  fimDoMove() { const f = this.p.foguete; if (f) this.marcaViagem(f); return super.fimDoMove(); }
  /** Tanques que já viajaram levam a marca para o stack novo (H1b). */
  levaMarca(r, faz) { const de = this.p[r.de ?? this.tanque], m = this.ftViajou.has(de); faz(); if (m && r.para && this.p[r.para] && r.para !== 'leo') this.ftViajou.add(this.p[r.para]); if (m && !r.para && this.tq) this.ftViajou.add(this.tq); }
  faz_ft(r) { this.levaMarca(r, () => super.faz_ft(r)); }
  faz_encher(r) { this.levaMarca(r, () => super.faz_encher(r)); }
  faz_esvaziar(r) { this.levaMarca({ ...r, de: this.tanque }, () => super.faz_esvaziar(r)); }
  faz_trocar(r) { const a = this.ftViajou.has(this.p.foguete), b = this.ftViajou.has(this.p[r.com]); super.faz_trocar(r); if (a) this.ftViajou.add(this.p[r.com]); if (b) this.ftViajou.add(this.p.foguete); }
  livres(nao) {
    const l = super.livres(nao); for (const n of this.naves()) { const sel = this.ehSel(n), o = { k: 'nave', nave: n.nave, de: n.no, ...(n.i != null ? { i: n.i } : {}), sel, texto: `Mover: ${n.nome}` }; if (n.motivo) nao.push({ ...o, motivo: n.motivo, regra: '1A3' }); else if (!sel && !this.mov) l.push(o); } return l;
  }
  antes() { super.antes(); if (!this.naveP && this.sel !== 'foguete') { this.sel = 'foguete'; this.cuboSel = null; } }
  * viraAno() { const fim = yield* super.viraAno(); this.sel = 'foguete'; this.cuboSel = null; this.limpaAno(); return fim; }

  // ---------- promoção (1A5, 2A3) ----------
  /** O site tem a letra ou a marca que a cúpula pede? */
  cupulaServe(cup, no) { const y = this.M.nos[no].site; return !!y && (y.tipo === cup || !!y[cup]); }
  /** Por que esta carta não pode ser promovida em `no`, ou null. */
  semPromover(c, no) { const x = this.carta.get(c.id), s = this.M.nos[no].site; if (!s || !this.colonias.has(no) || !this.cupulaServe(x.cupula, no)) return `${this.face(c).nome} só é promovida numa colônia sua ${cupulaTxt(x.cupula)}. ${!s ? 'Ela não está num site.' : !this.cupulaServe(x.cupula, no) ? `${this.nome(no)} não serve.` : `${this.nome(no)} serve, mas falta a colônia.`}`; return null; }
  promovivel(c) { const x = this.carta.get(c.id); return !!x.cupula && c.lado !== 'r' && !!x.r; }
  operacoes(nao) {
    const l = super.operacoes(nao), ja = this.operou, op = (pode, o, motivo, regra) => pode && !ja ? l.push(o) : !ja && nao.push({ ...o, motivo, regra });
    for (const k in this.p) for (const c of this.p[k]?.cartas ?? []) if (this.promovivel(c)) { const m = this.semPromover(c, this.p[k].no); op(!m, { k: 'promover', id: c.id, de: k, texto: `Promote: ${this.face(c).nome} vira ${this.carta.get(c.id).r.nome}` }, m, this.carta.get(c.id).regraPromo ?? '1A5'); }
    return l;
  }
  * op_promover(r) {
    if (this.p[r.de].glitch) this.gatilho([r.de], 'esta operação'); const c = this.p[r.de]?.cartas.find(x => x.id === r.id); this.operou = true; if (!c) return; const antes = this.face(c).nome; c.lado = 'r'; this._mot = null; for (const s of Object.values(this.p)) if (s?.wet !== undefined) s.wet = Math.max(s.wet, this.secoDe(s)); this.ligaSozinho(); this.diz(`Promote: ${antes} virou ${this.face(c).nome}, o lado roxo (${this.carta.get(c.id).regraPromo ?? '1A5'}).`, { k: 'cumpriu' });
  }

  // ---------- Epic Hazard (1A6) ----------
  * epico(oque, risco) { const r = yield* this.escolhe(`Epic Hazard: ${oque}`, [{ k: 'rolar', texto: 'Rolar 1 dado', v: 0 }, ...(this.aquas >= this.finao ? [{ k: 'finao', texto: `Pagar FINAO: ${aquas(this.finao)}`, v: 1 }] : [])], { k: 'perigo', sempre: true, oque, epico: true, ...(risco ? { risco } : {}) }); if (r.v) { this.p.leo.ft -= this.finao; this.diz(`FINAO: pagou ${aquas(this.finao)} e passou sem dado (1A6a).`, { k: 'perigo' }); return true; } const d = this.d6('um dado de Epic Hazard'); this.diz(`Epic Hazard, ${oque}: saiu ${d}. ${d === 1 ? 'Falhou' : 'Deu certo: só o 1 falha'}.`, { k: d === 1 ? 'dano' : 'perigo', dado: d }); return d !== 1; }
};
