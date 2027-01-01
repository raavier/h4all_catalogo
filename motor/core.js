// O jogo Core sozinho: CEO Solitaire (Appendix V6) e Altruism (V4). Suportes (J), eventos do Sol (K), Radiation Belts (H10) e Glitches por cima da campanha.
import { kpi } from './regua-ceo.js';
import { Campanha, novaConfig as novaBase, mesmoMotor } from './campanha.js';
import { U, alivia } from './regua.js';
import { plural } from './voo.js';
import { cadeias, motores, porque } from './cadeia.js';

export const VERSAO_CORE = 1;
export const CENARIOS_CORE = {
  ceo: { nome: 'CEO Solitaire', discos: 4, aquas: 6, zonaMax: 8, glorias: [0, 1, 2, 3, 4, 5, 6, 7, 8], fixo: 48, max: 48, ceo: true, texto: 'O conselho se reúne a cada 12 anos e cobra VP: 0, 8, 18 e 30. Quem fica devendo é demitido. 48 anos.' },
  altruismo: { nome: 'Altruism', discos: 4, aquas: 6, zonaMax: 8, glorias: [0, 1, 2, 3, 4, 5, 6, 7, 8], fixo: 48, max: 48, texto: 'O mesmo jogo sem reuniões. Meta: 40 VP no fim dos 48 anos. Bom para aprender sem pressão.' },
};
export const TIPOS_CORE = ['thruster', 'robonaut', 'refinery', 'reactor', 'generator', 'radiator'], SEASON = { blue: 'azul', yellow: 'amarela', red: 'vermelha' };
/** A cobrança do conselho com `n` discos na pilha e `f` fatalidades (V6c). */
export { kpi };
const aquas = n => plural(n, 'Aqua', 'Aquas'), lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0];
const SUPORTE = { ger: 'generator', rea: 'reactor', term: 'radiator' };

export class Core extends Campanha {
  prepara() {
    super.prepara(); if (this.meioBaralho) for (const t of this.tipos) { const b = this.baralhos[t]; b.length = Math.floor(b.length / 2); }
    this.pilha = 0; this.fatalidades = 0; this.mortes = 0; this.anarquia = false; this.reunioes = []; this.demitido = null; this._pesados = new Map(); this._mot = null;
  }
  /** V4b: no solo, joga-se com metade de cada baralho. */
  /** Os VP que o conselho olha numa reunião. */
  get vpConselho() { return this.placar().total; }
  get meioBaralho() { return true; }
  /** O que se tira dos dados de Radiation Belt e de Solar Flare. */
  get escudo() { return 0; }
  fonte() { return this.dados.core; }
  cenario() { return CENARIOS_CORE[this.config.cenario]; }
  get tipos() { return TIPOS_CORE; }
  /** V4b: três privilégios que valem pouco sozinho começam com 6 Aquas a mais. */
  aquasExtras() { return (this.privCarta === 'secretary' ? 2 : 0) + (['secretary', 'taxes', 'felonious'].includes(this.privCarta) ? 6 : 0) + (this.config.extra || 0); }
  get priv() { return this.anarquia ? 'felonious' : this.privCarta; }

  // ---------- o relógio do Sol (K1) ----------
  casaDe(ano) { return (ano - 1) % 12 + 1; }
  seasonDe(ano) { return this.dados.core.sol.casas[this.casaDe(ano) - 1]; }
  get season() { return this.seasonDe(this.ano); }
  /** O próximo evento: no fim de que ano, e em que season ele cai. */
  get proximoEvento() { let a = this.ano; while (!this.dados.core.sol.evento.includes(this.casaDe(a))) a++; return { ano: a, season: this.seasonDe(a + 1) }; }
  /** A próxima reunião do conselho. */
  get reuniao() { const ano = Math.ceil(Math.max(1, this.ano) / 12) * 12; return { ano, kpi: kpi(this.pilha, this.fatalidades) }; }

  // ---------- cartas, suportes e frio (J) ----------
  face(c) {
    const f = this.carta.get(c.id)[c.lado]; if (!f.pesado || c.peso !== 'p') return f; const k = c.id + c.lado; if (!this._pesados.has(k)) this._pesados.set(k, { ...f, ...f.pesado, pesado: undefined, ehPesado: true, umUso: f.hab === 'umuso' }); return this._pesados.get(k);
  }
  emStack(k) { return (this.p[k]?.cartas ?? []).map(c => ({ id: c.id, f: this.face(c) })); }
  ctxDe(k, x = {}) { return { zona: this.M.nos[this.p[k].no].z, push: this.powersat, ...x }; }
  opera(k, id, x) { const c = this.emStack(k).find(y => y.id === id); return !!c && (!c.f.pede && !(c.f.mod?.solar) ? true : !porque(this.emStack(k), id, this.ctxDe(k, x))); }
  /** Por que uma carta deste stack não funciona, ou null. */
  parada_(k, id, x) { return porque(this.emStack(k), id, this.ctxDe(k, x)); }
  motores() {
    const f = this.tq, t = this.tanque; if (!f) return []; const k = `${t}:${f.no}:${this.powersat}:${this.temPriv('felonious')}:${f.cartas.map(c => c.id + c.lado + (c.peso ?? '')).join()}${this.marcaMotor()}`; if (this._mot?.k === k) return this._mot.l;
    const l = motores(this.emStack(t), this.ctxDe(t)), fraco = f.cartas.find(c => this.face(c).humano && this.face(c).rad < 4); for (const m of l) if (m.valkyrie && fraco && !this.temPriv('felonious')) m.motivo = 'O Project Valkyrie mataria a Crew, de Rad-Hard menor que 4. Isso é crime, e só quem é Felonious pode.';
    this._mot = { k, l }; return l;
  }
  /** O que mais muda os motores sem mudar as cartas do stack. */
  marcaMotor() { return ''; }
  tem(s, hab) { const k = Object.keys(this.p).find(x => this.p[x] === s); return s.cartas.some(c => this.face(c).hab === hab && (!k || this.opera(k, c.id))); }
  platsDe(k) { return this.p[k].cartas.filter(c => this.face(c).plat && this.opera(k, c.id)); }
  semPlat(no) { for (const k of this.aqui(no)) for (const c of this.p[k].cartas) if (this.face(c).plat) { const m = this.parada_(k, c.id); if (m) return m; } return super.semPlat(no); }
  isru(c, no) { const i = super.isru(c, no); if (i == null) return i; const s = this.M.nos[no].site; return Math.max(0, i - (s && /erostat/.test(s.nome) && this.temAqui(no, 'sugador') ? 2 : 0) - (this.face(c).hab === 'magbeam' && this.powersat ? 1 : 0)); }
  /** Os radiadores de um uso só viram para o lado leve quando o frio deles foi preciso. */
  gastaFrio(k, ids) { for (const id of ids) { const c = this.p[k]?.cartas.find(x => x.id === id); if (c?.peso === 'p') { this.viraLeve(k, c); this.diz(`${this.face(c).nome} já foi usado: virou para o lado leve.`, { k: 'dano' }); } } }
  viraLeve(k, c) { this.ajusta(() => { c.peso = 'l'; }); }
  usouPlat(k, id) { const l = cadeias(this.emStack(k), id, this.ctxDe(k)).filter(x => x.ok).sort((a, b) => a.gasta.length - b.gasta.length)[0]; if (l) this.gastaFrio(k, l.gasta); }
  formas(id) { return this.carta.get(id).tipo === 'radiator' ? ['l', 'p'] : [undefined]; }

  // ---------- pesquisa (I2g e V4c) ----------
  pesquisa(t) {
    const id = this.baralhos[t][0]; if (!id) return { ids: [], custo: 0 }; const p = this.carta.get(id).f.pede ?? {}, ids = [id, ...Object.entries(SUPORTE).filter(([k, s]) => p[k] && s !== t && this.baralhos[s][0]).map(([, s]) => this.baralhos[s][0])], custo = ids.length >= 3 && this.temPriv('marketeer') ? ids.length - 1 : ids.length;
    return { ids, custo, motivo: this.aquas < custo ? `Custa ${aquas(custo)}: 1 por carta, contando ${ids.length > 1 ? 'os suportes que vêm junto' : 'só ela'}. Você tem ${aquas(this.aquas)}.` : null };
  }

  // ---------- perdas ----------
  /** Uma carta sai de serviço à força. Radiador pesado só vira para o lado leve (E7d), menos na explosão em LEO. */
  perde(k, c, total) {
    const f = this.p[k], antes = f?.wet !== undefined ? this.secoDe(f) : 0, nome = this.face(c).nome; let r;
    if (c.peso === 'p' && !total) { this.viraLeve(k, c); r = `${nome} virou para o lado leve`; } else if (c.id === this.crew.id) { this.fatalidades++; this.mortes++; r = `${nome} se perdeu${this.cen.ceo ? ', e é uma fatalidade: +3 na próxima reunião' : ''}`; this.volta(k, c); } else { this.volta(k, c); r = `${nome} voltou para a mão`; }
    if (antes && this.mov && k === this.nave && !this.mov.n.frete) this.mov.perdas = (this.mov.perdas || 0) + Math.max(0, (antes - this.secoDe(f)) / U); if (this.p[k] && k !== 'leo' && !this.p[k].cartas.length) this.p[k] = null; return r;
  }
  perdeTodas(k, serve, total) { const s = this.p[k], l = s ? s.cartas.filter(serve) : []; return l.map(c => this.perde(k, c, total)); }
  /** H7: com 1 no dado, tudo sai; radiador pesado sobrevive do lado leve. */
  desmancha(k) { const s = this.p[k]; for (const c of [...s.cartas]) this.perde(k, c); if (this.p[k]) { this.p[k].ft = 0; if (this.p[k].iso) this.p[k].iso = 0; this.zera(k); this.limpa(k); this.ligaSozinho(); } }
  /** O motor ligado ainda funciona? Se não, o foguete só desliza (H2a). */
  confereMotor() {
    if (!this.mov || !this.naveP || this.mov.e.semMotor || this.mov.n.frete) return; const m = this.mov.n.m; if (this.motores().some(x => mesmoMotor(x, m) && !x.motivo)) return; this.mov.e = { ...this.mov.e, burns: 0, semMotor: true }; this.diz(`${m.nome} parou de funcionar: o foguete só desliza até parar (H2a).`, { k: 'dano' });
  }

  // ---------- no caminho: Glitch e Radiation Belts ----------
  riscoCinto(net, t = 1, cartas = this.cartasNave) { const mais = (this.seasonDe(this.ano + t - 1) === 'red' ? 2 : 0) - this.escudo, l = cartas.map(c => this.face(c)).filter(f => f.hab !== 'imune'); return [1, 2, 3, 4, 5, 6].map(d => l.filter(f => f.rad < d - Math.max(0, net) + mais)); }
  /** As cartas que um Radiation Belt ameaça nesta nave. */
  get cartasNave() { return this.naveP?.cartas ?? []; }
  get regras() { return { ...super.regras, season: t => this.seasonDe(this.ano + t - 1), cinto: (net, t) => .7 * this.riscoCinto(net, t).filter(l => l.length).length, paraquedas: !!this.naveP && this.tem(this.naveP, 'paraquedas') }; }
  * ligou() {
    const m = this.mov.n.m; if (m.valkyrie) { const l = this.perdeTodas(this.nave, c => this.face(c).rad < 4); if (l.length) this.diz(`Project Valkyrie: as explosões tiram de serviço quem tem Rad-Hard menor que 4. ${lista(l)}.`, { k: 'dano' }); this.confereMotor(); } return !!this.naveP;
  }
  * chegada(d) {
    if (d.flyby && this.naveP.glitch) { this.gatilho([this.nave], 'o flyby'); this.confereMotor(); if (!this.naveP) return false; }
    if (d.t === 'radhaz') {
      const net = this.mov.e.semMotor ? 0 : Math.max(0, this.mov.n.net), mais = this.season === 'red' ? 2 : 0, x = this.d6('um dado de Radiation Belt'), esc = this.escudo, res = x - net + mais - esc, l = this.perdeTodas(this.nave, c => this.face(c).hab !== 'imune' && this.face(c).rad < res, false, true);
      this.diz(`Radiation Belt: saiu ${x}${net ? ` − ${net} de net thrust` : ''}${mais ? ' + 2 da season vermelha' : ''}${esc ? ` − ${esc} de Shielded` : ''} = ${res}. ${l.length ? `Cai quem tem Rad-Hard menor que ${res}: ${lista(l)}.` : 'Nada se perdeu.'}`, { k: l.length ? 'dano' : 'perigo', dado: x }); this.confereMotor();
    }
    return !!this.naveP;
  }
  parou() { if (this.mov.n.frete) return; const mv = this.mov, f = this.tq; if (mv.perdas) f.wet = Math.max(this.seco, alivia(f.wet, Math.round(mv.perdas)) ?? this.seco); if (mv.n.m.gasta?.length) this.gastaFrio(this.nave, mv.n.m.gasta); this.ligaSozinho(); }
  /** Glitch Roll: cai quem tem Rad-Hard igual ao dado. */
  gatilho(ks, oque) { const d = this.d6('um dado de Glitch'), l = ks.flatMap(k => this.perdeTodas(k, c => this.face(c).rad === d)); this.diz(`Glitch, por causa de ${oque}: saiu ${d}. ${l.length ? `Cai quem tem Rad-Hard ${d}: ${lista(l)}.` : `Ninguém aqui tem Rad-Hard ${d}: nada se perdeu.`}`, { k: l.length ? 'dano' : 'perigo', dado: d }); this.ligaSozinho(); }
  humanoEm(no) { return this.emCasa(no) || this.colonias.has(no) || this.p[this.crewEm()]?.no === no; }
  antes() { for (const k of this.fora) { const s = this.p[k]; if (s?.glitch && (this.humanoEm(s.no) || this.temPriv('scrum'))) { delete s.glitch; this.diz(`Glitch consertado em ${this.nome(s.no)}: ${this.temPriv('scrum') && !this.humanoEm(s.no) ? 'o Scrum Troubleshooters conserta à distância' : 'há gente junto'} (G7).`, { k: 'bonus' }); } } }
  /** O Glitch derrubou a nave que ia receber a carta? */
  semDestino() { return false; }
  faz_carta(r) { const g = [r.de, r.para].filter(k => this.p[k]?.glitch), no = this.p[r.de].no; if (g.length) { this.gatilho([r.de, r.para].filter(k => k !== 'leo' && this.p[k]), 'mexer na carga'); if (this.p[r.de]?.no !== no || !this.p[r.de].cartas.some(c => c.id === r.id) || this.semDestino(r)) return; } super.faz_carta(r); if (g.length && r.para !== 'leo') this.p[r.para].glitch = true; }
  /** Numa operação com stack em Glitch, o dado vem antes; se faltar carta depois, a operação se perde. */
  glitchOp(r, ks) {
    const g = [...new Set(ks)].filter(k => this.p[k]?.glitch); if (!g.length) return r; this.gatilho(g, 'esta operação'); const o = this.operacoes([]).find(o => ['k', 'no', 'id', 'robo', 'ref', 'de'].every(c => o[c] === r[c]) && String(o.sup) === String(r.sup)); if (!o) { this.operou = true; this.diz('Sem a carta perdida, a operação não se completa, e o ano dela se vai.', { k: 'dano' }); } return o;
  }
  * op_isru(r) { const m = this.platsEm(r.no)[0]; if (!(r = this.glitchOp(r, [m.k]))) return; const n = this.platsEm(r.no)[0]; yield* super.op_isru(r); if (this.p[n.k]) this.usouPlat(n.k, n.c.id); }
  * op_prospectar(r) { const k = this.ondeEsta(r.id); if (!(r = this.glitchOp(r, [k]))) return; const ja = this.operou; yield* super.op_prospectar(r); if (!ja && this.operou && this.p[k]) this.usouPlat(k, r.id); }
  * op_entregar(r) { if (!(r = this.glitchOp(r, [r.de]))) return; yield* super.op_entregar(r); }
  * op_industrializar(r) { if (!(r = this.glitchOp(r, [r.robo, r.ref, ...r.sup].filter(Boolean).map(id => this.ondeEsta(id))))) return; yield* super.op_industrializar(r); }

  // ---------- industrializar com os suportes (I7) ----------
  industrias() {
    const l = []; for (const no of this.claims) if (!this.fabricas.has(no) && this.cubos < 7) for (const x of this.montagens(no)) l.push({ k: 'industrializar', no, ...x, texto: `Industrialize em ${this.nome(no)}: ${x.texto}` }); return l;
  }
  /** Cada conjunto de robonaut, refinery e suportes que há em `no`. */
  montagens(no, frio = false) {
    const l = [], ks = this.aqui(no), cs = t => ks.flatMap(k => this.p[k].cartas.filter(c => this.carta.get(c.id).tipo === t).map(c => ({ c, k }))), cad = x => { const e = this.emStack(x.k); return cadeias(e, x.c.id, this.ctxDe(x.k, { semFrio: !frio, veta: y => y.f.semIndustria })).filter(y => !frio || y.ok).map(y => frio ? [...y.sup, ...y.radiadores] : y.sup); };
      for (const f of cs('refinery')) { const sf = cad(f), semRobo = this.face(f.c).hab === 'arcology' && this.M.nos[no].z <= 2; for (const rb of semRobo ? [null] : cs('robonaut')) {
        let us = (rb ? cad(rb) : [[]]).flatMap(a => sf.map(b => [...new Set([...a, ...b])].sort())); us = us.filter((a, i) => !us.some((b, j) => j !== i && b.every(x => a.includes(x)) && (b.length < a.length || j < i))).sort((a, b) => a.length - b.length).slice(0, 4);
        for (const sup of us) l.push({ robo: rb?.c.id ?? null, ref: f.c.id, sup, texto: [rb?.c.id, f.c.id, ...sup].filter(Boolean).map(id => this.face(this.p[this.ondeEsta(id)].cartas.find(c => c.id === id)).nome).join(' + ') });
      } } return l;
  }
  semIndustria(no) {
    if (this.fabricas.has(no) || this.cubos >= 7 || !this.claims.has(no)) return null; const ks = this.aqui(no), faltam = []; let rb = 0, rf = 0;
    for (const k of ks) for (const c of this.p[k].cartas) { const t = this.carta.get(c.id).tipo; if (t !== 'robonaut' && t !== 'refinery') continue; if (t === 'robonaut') rb++; else rf++; const m = this.parada_(k, c.id, { semFrio: true, veta: y => y.f.semIndustria }); if (m) faltam.push(m); }
    return rb && rf && faltam.length ? `${faltam.join(' ')} Os suportes também viram parte da fábrica; só o frio é dispensado (I7g).` : null;
  }
  chance(no, de, raio) { const q = super.chance(no, de, raio); return this.nome(no) === 'Kreutz Sungrazer' ? { ...q, certo: true, p: 1 } : q; }

  // ---------- planejar ----------
  imagina(faces) {
    const l = faces.map(f => ({ id: f.id, f })), rads = faces.filter(f => f.hab !== 'imune').map(f => f.rad), q = (net, t) => { const mais = (this.seasonDe(this.ano + t - 1) === 'red' ? 2 : 0) - this.escudo, min = Math.min(...rads) + Math.max(0, net) - mais; return .7 * Math.max(0, Math.min(6, 6 - min)); };
    return { motores: motores(l, { zona: 2, push: this.powersat }).filter(m => !m.motivo), regras: { ...this.regras, cinto: q, paraquedas: faces.some(f => f.hab === 'paraquedas') } };
  }
  isruDe(faces) { const l = faces.map(f => ({ id: f.id, f })); return Math.min(9, ...faces.filter(f => f.plat && !porque(l, f.id, { zona: 2, push: this.powersat })).map(f => f.plat.isru)); }

  // ---------- mais ações livres ----------
  maisLivres(l) { for (const k in this.p) for (const c of this.p[k]?.cartas ?? []) if (c.peso === 'p') l.push({ k: 'virar', de: k, id: c.id, texto: `${this.face(c).nome}: virar para o lado leve` }); }
  livres(nao) { const l = super.livres(nao); if (!this.p.foguete) this.maisLivres(l); return l; }
  faz_virar(r) { const c = this.p[r.de].cartas.find(x => x.id === r.id); this.viraLeve(r.de, c); this.ligaSozinho(); this.diz(`${this.face(c).nome} virou para o lado leve: massa ${this.face(c).massa}, ${this.face(c).frio} de frio.`, { k: 'carga' }); }
  faz_fogg(r) { const f = this.tq, c = f.cartas.find(x => x.id === r.id); if (c.peso !== 'p') return super.faz_fogg(r); const w = f.wet; this.viraLeve(this.tanque, c); f.wet = w; f.cor = 'terra'; this.ligaSozinho(); this.diz(`Parte de ${this.face(c).nome} foi moída e virou combustível de terra (G2c).`, { k: 'agua' }); }

  // ---------- o fim de cada ano: eventos (K2) e o conselho (V6c) ----------
  * viraAno() {
    const casa = this.casaDe(this.ano), antes = this.season, nova = this.seasonDe(this.ano + 1);
    if (this.ehReuniao(casa)) { const fim = this.conselho(); yield* this.poeDisco(fim); if (fim) return true; }
    if (antes !== nova) { this.diz(`Começa a season ${SEASON[nova]}.`, { k: 'sol' }); if (this.anarquia && nova !== 'blue' && !this.anarquiaPresa) { this.anarquia = false; this.diz(this.priv ? 'A anarquia acabou: o privilégio da sua Crew voltou a valer.' : 'A anarquia acabou. O privilégio da sua Crew continua trancado, até você ancorar um Home Bernal.', { k: 'sol' }); } if (antes === 'yellow') this.kreutz(); }
    if (this.dados.core.sol.evento.includes(casa)) yield* this.evento(nova); return false;
  }
  /** O fim deste ano tira um Seniority Disk? */
  ehReuniao(casa) { return casa === 12; }
  /** A Anarchy de agora não acaba com a season azul? */
  get anarquiaPresa() { return false; }
  conselho() {
    const vp = this.vpConselho, k = kpi(this.pilha, this.fatalidades);
    if (this.cen.ceo) {
      const conta = [this.pilha && `${plural(this.pilha, 'disco', 'discos')} × ${7 + this.pilha}`, this.fatalidades && `${plural(this.fatalidades, 'fatalidade', 'fatalidades')} × 3`].filter(Boolean).join(' + '); this.reunioes.push({ ano: this.ano, vp, kpi: k });
      if (vp < k) { this.demitido = { ano: this.ano, vp, kpi: k }; this.diz(`Reunião do conselho, ano ${this.ano}: pediram ${k} VP (${conta}), e você tem ${vp}. Você foi demitido.`, { k: 'conselho' }); return true; }
      this.diz(`Reunião do conselho, ano ${this.ano}: ${k ? `pediram ${k} VP (${conta})` : 'ainda não pediram nada'}, e você tem ${vp}. Aprovado.`, { k: 'conselho' });
    }
    this.fatalidades = 0; this.discos--; this.pilha++; if (!this.discos) { this.diz('Saiu o último Seniority Disk: o jogo termina.', { k: 'disco' }); return true; }
    this.diz(`Sai um Seniority Disk. Restam ${this.discos}.${this.cen.ceo ? ` Na próxima reunião, no ano ${this.ano + 12}, o conselho vai pedir ${kpi(this.pilha, this.fatalidades)} VP.` : ''}`, { k: 'disco' }); return false;
  }
  /** O que fazer com o Seniority Disk que saiu. */
  * poeDisco() {}
  /** Alguém pode trocar o evento que saiu? Devolve o evento que vale; 0 se ele foi cancelado. */
  * mudaEvento(d) { return d; }
  /** Algo entra no lugar da Anarchy? */
  semAnarquia() { return false; }
  /** O que a Anarchy faz além de trocar o privilégio. */
  * purga() {}
  /** O seguro de uma carta perdida na explosão em LEO. */
  * seguroDe() {}
  inspira() { for (const t of this.tipos) { const b = this.baralhos[t]; if (b.length > 1) b.push(b.shift()); } }
  imuneExplosao() { return false; }
  /** Por que o Solar Flare não pega você, ou null. */
  semFlare() { return null; }
  /** Por que os Budget Cuts não pegam você, ou null. */
  semCortes() { return null; }
  /** Budget Cuts (K2f): uma carta da mão sai. */
  * cortes(rotulo, x) {
    if (this.semCortes()) { this.diz(`${rotulo}: ${this.semCortes()}`, x); return; } if (!this.mao.length) { this.diz(`${rotulo}: sua mão está vazia. Nada se perde (K2f).`, x); return; } if (this.mao.length > 1) this.diz(`${rotulo}: descarte 1 carta da mão.`, x);
    const r = yield* this.escolhe('Budget Cuts: qual carta da mão sai?', this.mao.map(id => ({ k: 'corte', id, texto: this.carta.get(id).f.nome })), { k: 'perder' }); this.mao.splice(this.mao.indexOf(r.id), 1); const c = this.carta.get(r.id); this.devolve(r.id); this.diz(`Budget Cuts: ${c.f.nome} foi para o fundo do baralho (K2f).`, { k: 'dano' });
  }
  * evento(season) {
    const d = yield* this.mudaEvento(this.d6('o evento do Sol'), season), x = { k: 'evento', dado: d }; if (!d) return;
    if (d <= 2) { this.inspira(); this.diz(`Evento ${d}, Inspiration: a carta de cima de cada baralho foi para o fundo (K2a).`, x); return; }
    if (d === 3) {
      const l = this.fora.filter(k => this.p[k]?.cartas.length && !this.p[k].glitch && !this.humanoEm(this.p[k].no)), m = Math.max(0, ...l.map(k => this.p[k].cartas.length)), e = l.filter(k => this.p[k].cartas.length === m); if (!e.length) { this.diz('Evento 3, Glitch: todo stack seu tem gente junto, ou já tem um Glitch. Nada acontece (K2b).', x); return; }
      const nomes = new Proxy({}, { get: (_, k) => this.pil(k) }); if (e.length > 1) this.diz('Evento 3, Glitch: dois stacks empatam em número de cartas.', x); const r = yield* this.escolhe('Glitch: qual stack fica com ele?', e.map(k => ({ k: 'glitch', d: k, texto: `${nomes[k]}, em ${this.nome(this.p[k].no)}` })), { k: 'perder' });
      this.p[r.d].glitch = true; this.diz(`${e.length > 1 ? '' : 'Evento 3, '}Glitch: ${nomes[r.d]}, em ${this.nome(this.p[r.d].no)}. Ao usar esse stack, um dado pode derrubar cartas. Gente no mesmo lugar conserta de graça (K2b).`, x); return;
    }
    if (d === 4) {
      const l = this.aqui(this.M.leo).flatMap(k => this.p[k].cartas.filter(c => c.id !== this.crew.id && c.lado === 'f' && !this.imuneExplosao(c)).map(c => ({ k, c, m: this.face(c).massa }))), m = Math.max(...l.map(y => y.m)), e = l.filter(y => y.m === m); if (!l.length) { this.diz('Evento 4, explosão em LEO: você não tem carta branca lá. Nada se perde (K2c).', x); return; }
      if (e.length > 1) this.diz(`Evento 4, explosão em LEO: ${e.length} cartas empatam na maior massa, ${m}.`, x); const r = yield* this.escolhe('Explosão em LEO: qual carta se perde?', e.map(y => ({ k: 'explode', d: y.k, id: y.c.id, texto: this.face(y.c).nome })), { k: 'perder' }), s = this.p[r.d].cartas.find(c => c.id === r.id), nome = this.face(s).nome; this.perde(r.d, s, true); this.ligaSozinho();
      this.diz(`${e.length > 1 ? 'E' : 'Evento 4, e'}xplosão em LEO: ${nome}, a mais pesada, voltou para a mão (K2c).`, { ...x, k: 'dano' }); yield* this.seguroDe(nome, m); return;
    }
    if (season === 'blue') { if (this.semAnarquia(x)) return; const ja = this.anarquia; this.anarquia = true; this.diz(`Evento ${d}, Anarchy: até acabar a season azul, o privilégio da sua Crew ${ja ? 'continua trocado' : 'é trocado'} por Felonious (K2e).`, x); yield* this.purga(); return; }
    if (season === 'yellow') { yield* this.cortes(`Evento ${d}, Budget Cuts`, x); return; }
    if (this.semFlare()) { this.diz(`Evento ${d}, Solar Flare: ${this.semFlare()}`, x); return; }
    const f = this.d6('a força do Solar Flare'), l = []; for (const k of this.fora) { const s = this.p[k]; if (!s || this.abrigo(s.no)) continue; const z = this.M.nos[s.no].z, res = f + this.M.zonas[z].solar - this.escudo, c = this.perdeTodas(k, c => this.face(c).hab !== 'imune' && this.face(c).rad < res, false, true); l.push(`${this.nome(s.no)}: ${f}${this.M.zonas[z].solar ? ` ${this.M.zonas[z].solar > 0 ? '+' : '−'} ${Math.abs(this.M.zonas[z].solar)} da zona` : ''}${this.escudo ? ` − ${this.escudo} de Shielded` : ''} = ${res}, ${c.length ? lista(c) : 'nada se perdeu'}`); } this.ligaSozinho();
    this.diz(`Evento ${d}, Solar Flare de força ${f}. ${l.length ? `${l.join('. ')}.` : 'Nenhuma carta sua estava desprotegida.'} (K2d)`, { k: l.length ? 'dano' : 'evento', dado: f });
  }
  /** Onde o Solar Flare não alcança, e por quê. */
  abrigo(no) { const n = this.M.nos[no]; return no === this.M.leo || n.nome === 'Cycler' ? 'o campo magnético da Terra' : n.site ? 'o chão protege' : n.z === 8 ? 'longe demais do Sol' : n.t === 'radhaz' && n.z >= 2 ? 'o campo magnético do planeta' : null; }
  /** Kreutz Sungrazer: ao fim da season amarela, o cometa mergulha no Sol. */
  kreutz() {
    const s = this.M.porNome.get('Kreutz Sungrazer'), nos = [s, ...this.M.nos.filter(n => n.cor === 'yellow' && !n.site && n.z === this.M.nos[s].z && Math.hypot(n.x - this.M.nos[s].x, n.y - this.M.nos[s].y) < .06).map(n => n.id)], l = []; for (const k of this.fora) if (this.p[k] && nos.includes(this.p[k].no)) { l.push(...this.perdeTodas(k, () => true, true)); if (nos.includes(this.p[k]?.no)) this.p[k] = null; }
    for (const c of [this.claims, this.fabricas, this.colonias]) if (c.delete(s)) l.push('o que era seu no cometa'); if (l.length) this.diz(`O Kreutz Sungrazer mergulhou no Sol. Perdas: ${lista(l)}.`, { k: 'dano' });
  }
  nivel(vp) { const n = super.nivel(vp); return this.demitido ? { nome: 'Demitido', prox: null } : n; }
}
export const novaCore = (x = {}) => ({ ...novaBase(), jogo: 'core', versao: VERSAO_CORE, cenario: 'ceo', modulos: [], ...x });
