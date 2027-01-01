// Módulo 2, Colonization: Bernals que viram colônias em órbita, o Home Bernal, a fila de Colonists, profissões, Homestead e Labs. Uma camada por cima do Core (e do Módulo 1, se ele estiver ligado).
import { U, MAX_WET, abastece, escreve } from './regua.js';
import { ZONAS } from './mapa.js';
import { plural } from './voo.js';
import { cadeias } from './cadeia.js';
import { cupulaTxt, tresLados } from './frota.js';

const aquas = n => plural(n, 'Aqua', 'Aquas'), tanques = n => plural(n, 'tanque', 'tanques'), SLOTS = ['bernal1', 'bernal2'], ehSlot = k => k.startsWith('bernal');
export const PROF = { miner: 'mineiro', prospector: 'prospector', industrialist: 'industrialista', engineer: 'engenheiro' };
/** O que cada profissão faz, em uma linha (2C1). */
export const OFICIO = { miner: 'Onde ele está, cada reabastecimento em site rende uma vez a mais.', prospector: 'Onde ele está, 1 Prospect ou 1 Promote por ano é ação livre.', industrialist: 'Onde ele está, 1 Industrialize, Anchor ou Nanofacture por ano é ação livre.', engineer: 'Na fábrica onde ele está, cada ET Production faz 1 carta a mais do mesmo tipo.' };
/** Bernal e Human nascem brancos no espaço; o Robot nasce preto, numa fábrica. Os três têm o lado roxo em `r`. */
export const ladosM2 = c => c.robo ? { ...tresLados(c), regraPromo: '2A3' } : { ...c, r: c.v, v: c.f, regraPromo: '2A3' };

export const comModulo2 = Base => class extends Base {
  prepara() {
    this.habs = new Set(); this._faces = new Map(); this.p = {}; super.prepara(); Object.assign(this.p, { bernal1: null, bernal2: null, orbita: null });
    const l = this.embaralha(this.dados.m2.cartas.filter(c => c.tipo === 'colonist').map(c => c.id)); this.filaC = l.slice(0, l.length >> 1); this.secretario = false; this.emancipados = false; this.novoAno(); this.limpaAno();
  }
  novoAno() { this.bernalMoveu = false; this.oficioUsado = new Set(); }
  fonte() { const f = super.fonte(), k = `_m2_${f.cartas.length}`; return this.dados[k] ??= { ...f, cartas: [...f.cartas, ...this.dados.m2.cartas.map(ladosM2)] }; }
  get tipos() { return [...super.tipos, 'bernal']; }
  /** 2A7a: o privilégio começa trancado, então os 2 Aquas do Secretary-General só vêm com o Home Bernal. */
  aquasExtras() { return super.aquasExtras() - (this.privCarta === 'secretary' ? 2 : 0); }

  // ---------- o que existe ----------
  tipoDe(c) { return this.carta.get(c.id ?? c)?.tipo; }
  ehBernal(c) { return this.tipoDe(c) === 'bernal'; }
  ehColono(c) { return this.tipoDe(c) === 'colonist'; }
  ehHumano(c) { return this.ehColono(c) && (!this.carta.get(c.id ?? c).robo || this.emancipados); }
  robosNaMao() { return this.mao.filter(id => this.ehColono(id)); }
  todas() { return Object.keys(this.p).flatMap(k => (this.p[k]?.cartas ?? []).map(c => ({ k, c, no: this.p[k].no }))); }
  ancoradas() { return this.todas().filter(x => x.c.ancora).map(x => ({ ...x, home: x.k === 'leo', r: x.c.lado === 'r' })).sort((a, b) => a.c.ancora - b.c.ancora); }
  get home() { return this.p.leo?.cartas.find(c => c.ancora) ?? null; }
  emJogo() { return this.todas().filter(x => this.ehColono(x.c)); }
  /** Quantos Colonists as suas Bernals sustentam (2Ca). */
  get vagasColono() { return this.ancoradas().reduce((a, b) => a + (b.r ? 2 : 1), 0); }
  /** O Colonist promovido com esta habilidade está em jogo? */
  promovido(hab) { return this.todas().some(x => x.c.lado === 'r' && this.ehColono(x.c) && this.carta.get(x.c.id).r.hab === hab); }
  perto(no) { const m = this.M._perto ??= new Map(); if (!m.has(no)) m.set(no, this.vizinhos(no)); return m.get(no); }
  /** As fábricas que servem cada Bernal ancorada. Cada fábrica serve a uma só; Luna nenhuma (2Ba). */
  mapaDirt() { const usa = new Set(), m = new Map(); for (const b of this.ancoradas()) { const l = b.home ? [] : this.perto(b.no).filter(n => this.fabricas.has(n) && !usa.has(n) && !this.ehLuna(n)); l.forEach(n => usa.add(n)); m.set(b.c.id, l); } return m; }
  ehLuna(n) { return !!this.M.nos[n].site?.nome.startsWith('Luna'); }
  dirtsides(b) { return this.mapaDirt().get(b.c.id) ?? []; }
  /** A Bernal servida por esta fábrica. */
  bernalDe(no) { const m = this.mapaDirt(); return this.ancoradas().find(b => m.get(b.c.id).includes(no)) ?? null; }
  /** A fábrica e, se ela é um Dirtside, a Bernal dela. */
  lados(no) { const b = this.fabricas.has(no) && this.bernalDe(no); return b ? [no, b.no] : [no]; }
  oficiais(prof, no) { const ns = this.lados(no); return this.emJogo().filter(x => this.carta.get(x.c.id).prof === prof && ns.includes(x.no)); }
  temPerto(no, hab) { return this.lados(no).some(n => this.temAqui(n, hab)); }
  marca() { this.habs = new Set(this.ancoradas().filter(b => b.r || b.home).map(b => this.carta.get(b.c.id)[b.r ? 'r' : 'f'].hab)); this._mot = null; }
  face(c) {
    const f = super.face(c), h = this.habs; if (!h.size || !f.humano) return f; const crew = c.id === this.crew.id, am = crew && (h.has('antimateria2') ? 2 : h.has('antimateria') ? 1 : 0), rad = h.has('hospital2') && f.rad < 7; if (!am && !rad) return f;
    const k = `${c.id}${c.lado}${am}${rad}`; if (!this._faces.has(k)) this._faces.set(k, { ...f, ...(am ? { da: { ...f.da, rea: am === 2 ? ['est', 'burst', 'exo'] : ['exo'] } } : {}), ...(rad ? { rad: 7 } : {}) }); return this._faces.get(k);
  }
  marcaMotor() { return [...this.habs].join(); }

  // ---------- privilégios (2A7a, 2B3b, 2B4) ----------
  get priv() { return this.anarquia ? 'felonious' : this.home ? this.privCarta : null; }
  temPriv(x) {
    if (x === 'felonious' && (this.anarquia || this.promovido('casta'))) return true; if (this.anarquia && !this.promovido('peregrinos')) return false;
    return (this.home && this.privCarta === x) || (x === 'powersat' && (this.habs.has('colimador') || this.habs.has('colimador2'))) || (x === 'skunkworks' && (this.habs.has('farma') || this.habs.has('farma2'))) || (!this.anarquia && this.promovido('mente') && this.crew[this.crew.lado === 'f' ? 'v' : 'f'].hab === x);
  }
  get finao() { const f = super.finao; return this.promovido('finaoMeio') ? f >> 1 : f; }
  get ctx() { return { ...super.ctx, solarMais: this.habs.has('celula2') ? 2 : this.habs.has('celula1') ? 1 : 0, pushPivo: this.habs.has('colimador2') }; }
  semCinto(no) { const n = this.M.nos[no]; return this.habs.has('turismo') && n.t === 'radhaz' && n.z === 2; }
  get regras() { return { ...super.regras, semLander: this.habs.has('semLander'), semCinto: no => this.semCinto(no) }; }
  * chegada(d, a) { if (!this.semCinto(d.id)) return yield* super.chegada(d, a); this.diz('O Tourism Cycler, em casa, guia a nave pelo Radiation Belt: sem dado (2B4j).', { k: 'perigo' }); return yield* super.chegada({ ...d, t: 'lagrange' }, a); }

  // ---------- stacks ----------
  pil(k) { return ehSlot(k) ? `Bernal ${this.p[k] ? this.nomeB(k) : 'nova'}` : k === 'leo' && this.home ? 'Home Bernal' : k === 'orbita' ? 'LEO' : super.pil(k); }
  /** A carta Bernal que dá nome a este stack. */
  cartaB(k) { return this.p[k]?.cartas.find(c => this.ehBernal(c)); }
  nomeB(k) { const c = this.cartaB(k); return c ? this.carta.get(c.id)[c.lado].nome : ''; }
  get casas() { return this.home ? [this.p.leo.no, this.M.leo] : super.casas; }
  vendaveis() { return (this.home ? [...this.p.leo.cartas, ...(this.p.orbita?.cartas ?? [])] : super.vendaveis()).filter(c => !this.ehHumano(c)); }
  destinos(no, menos) {
    const l = super.destinos(no, menos); if (this.home && menos !== 'orbita' && no === this.M.leo) l.push('orbita'); const novo = menos && ehSlot(menos) ? null : SLOTS.find(k => !this.p[k]); for (const k of SLOTS) if (k !== menos && (this.p[k] ? this.p[k].no === no : k === novo)) l.push(k); return l;
  }
  cabe(d, m, no, c) { const b = c && this.ehBernal(c); if (ehSlot(d)) return this.p[d] ? !b : !!b; if (b && (d === 'leo' || d === 'orbita' || d.startsWith('posto'))) return false; return super.cabe(d, m, no, c); }
  podeSair(k, c, decom) { if (c.ancora) return false; if (this.ehBernal(c) && ehSlot(k)) { const s = this.p[k]; return s.cartas.length === 1 && !s.ft && !s.iso; } if (decom && this.ehHumano(c)) return false; return super.podeSair(k, c, decom); }
  /** A Bernal saiu do stack dela: o que sobra vira um posto ou, sem vaga, volta para a mão. */
  largaBernal(k) {
    const s = this.p[k]; if (!s || this.cartaB(k)) return; if (!s.cartas.length && !s.ft && !s.iso) { this.p[k] = null; return; } const d = ['posto1', 'posto2'].find(x => this.p[x]?.no === s.no) ?? ['posto1', 'posto2'].find(x => !this.p[x]);
    if (!d) { for (const c of [...s.cartas]) this.volta(k, c); this.p[k] = null; this.diz('Sem vaga para um posto, a carga da Bernal voltou para a mão.', { k: 'carga' }); return; }
    const p = this.cria(d, s.no); p.cartas.push(...s.cartas); p.ft += s.ft; if (s.iso) p.iso = (p.iso || 0) + s.iso; if (s.glitch) p.glitch = true; if (this.ftViajou.has(s)) this.ftViajou.add(p); this.p[k] = null; this.diz(`A carga da Bernal ficou num posto: ${this.pil(d)}.`, { k: 'carga' });
  }
  ordena(k) { if (ehSlot(k)) this.p[k]?.cartas.sort((a, b) => this.ehBernal(a) - this.ehBernal(b)); }
  perdeTodas(k, ...x) { this.ordena(k); return super.perdeTodas(k, ...x); }
  desmancha(k) { this.ordena(k); if (ehSlot(k) && this.p[k]) { this.p[k].ft = 0; this.p[k].iso = 0; } super.desmancha(k); }
  perde(k, c, total) { const h = this.ehHumano(c), nome = this.face(c).nome; if (h) { this.fatalidades++; this.mortes++; } const r = super.perde(k, c, total); return h ? `${nome} se perdeu${this.cen.ceo ? ', e é uma fatalidade: +3 na próxima reunião' : ''}` : r; }
  volta(k, c) {
    if (this.ehColono(c)) { this.tira(k, c.id); if (c.gloria !== undefined) { this.guardadas.push({ zona: c.gloria, vp: 1 }); this.diz(`A glória de ${ZONAS[c.gloria]} fica com você, mas só pelo lado de 1 VP (Lb).`, { k: 'gloria' }); } if (this.ehHumano(c)) this.filaDe(c.id).push(c.id); else this.mao.push(c.id); return; }
    super.volta(k, c); if (ehSlot(k) && this.ehBernal(c)) this.largaBernal(k);
  }
  faz_decom(r) { super.faz_decom(r); }
  devolve(id) { if (this.tipoDe(id) === 'colonist') this.filaDe(id).push(id); else super.devolve(id); }
  humanoEm(no) { return super.humanoEm(no) || this.promovido('semGlitch') || this.ancoradas().some(b => b.no === no) || this.emJogo().some(x => x.no === no && this.ehHumano(x.c)); }
  abrigo(no) { return super.abrigo(no) ?? (this.ancoradas().some(b => b.no === no) ? 'o escudo da Bernal ancorada' : null); }
  semDestino(r) { return super.semDestino(r) || (ehSlot(r.para) && !this.p[r.para] && !this.ehBernal(r.id)); }
  imuneExplosao(c) { return this.ehBernal(c) || this.ehColono(c) || super.imuneExplosao(c); }
  semCortes() { return this.habs.has('hospital') ? 'o Cancer Hospital, em casa, protege a sua mão (2B4b).' : super.semCortes(); }
  inspira() { super.inspira(); if (this.filaC.length > 1) this.filaC.push(this.filaC.shift()); }

  // ---------- a Bernal como nave (2B2) ----------
  get naveNome() { return ehSlot(this.sel) ? `a Bernal ${this.nomeB(this.sel)}` : super.naveNome; }
  get naveMoveu() { return ehSlot(this.sel) ? this.bernalMoveu : super.naveMoveu; }
  get tqMoveu() { return ehSlot(this.tanque) ? this.bernalMoveu : super.tqMoveu; }
  naves() {
    const l = super.naves(); for (const k of SLOTS) { const s = this.p[k], c = this.cartaB(k); if (c) l.push({ nave: k, no: s.no, nome: `Bernal ${this.nomeB(k)}`, motivo: c.ancora ? 'Está ancorada. Para voar, desancore primeiro: é ação livre.' : this.bernalMoveu ? 'Só uma Bernal voa por ano, e uma já voou (2B2d).' : this.preso(s) ? 'Leva algo que já viajou este ano (H1b).' : null }); } return l;
  }
  fimDoMove() { if (!ehSlot(this.sel)) return super.fimDoMove(); this.bernalMoveu = true; const s = this.p[this.sel]; if (s) this.marcaViagem(s); this.mov = null; this.sel = 'foguete'; this.ligaSozinho(); }
  antes() { super.antes(); if (this.sel === 'foguete' && !this.p.foguete) { const n = this.naves().find(x => ehSlot(x.nave) && !x.motivo); if (n) { this.sel = n.nave; this.ligaSozinho(); } } }
  temTerra(f) { return super.temTerra(f) || this.ancoradas().some(b => b.no === f.no && this.dirtsides(b).length); }

  // ---------- o ano ----------
  * umTurno() { this.novoAno(); if (this.home) { this.p.leo.ft++; this.diz(`O Home Bernal presta serviços à Terra: +1 Aqua. Você tem ${this.aquas} (2B3d).`, { k: 'dinheiro' }); } yield* super.umTurno(); }
  /** O que precisa estar certo antes de cada ação: Bernal sem fábrica se solta, e o número de Colonists acompanha as Bernals. */
  * arruma() {
    yield* super.arruma(); for (const b of this.ancoradas()) if (!b.home && !this.dirtsides(b).length) { this.diz(`${this.face(b.c).nome} ficou sem nenhum Dirtside e se soltou (2B6f).`, { k: 'dano' }); this.solta(b); }
    while (this.emJogo().length > this.vagasColono) {
      const l = this.dispensaveis(), n = this.vagasColono;
      const r = yield* this.escolhe(`Suas Bernals sustentam ${plural(n, 'Colonist', 'Colonists')}, e há ${this.emJogo().length}. Quem sai?`, l.flatMap(({ k, c }) => [{ k: 'dispensa', id: c.id, d: 'fila', texto: `${this.face(c).nome} volta para a fila` }, ...(this.ehHumano(c) ? [] : [{ k: 'dispensa', id: c.id, d: 'mao', texto: `${this.face(c).nome} volta para a sua mão` }])]), { k: 'perder' });
      const x = this.emJogo().find(y => y.c.id === r.id), nome = this.face(x.c).nome; this.volta(x.k, x.c); if (r.d === 'fila' && this.mao.includes(r.id)) { this.mao.splice(this.mao.indexOf(r.id), 1); this.filaDe(r.id).push(r.id); } this.limpa(x.k); this.ligaSozinho(); this.diz(`${nome} saiu de serviço: as suas Bernals não sustentam mais gente (2Ca).`, { k: 'carga' });
    }
    this.recente = null; while (this.emJogo().length < this.vagasColono && this.temFila()) if (!(yield* this.chega())) break;
  }
  dispensaveis() { return this.emJogo().filter(x => x.c.id !== this.recente || this.emJogo().length === 1); }
  /** Há quem chamar na fila? */
  temFila() { return this.filaC.length > 0 || (!this.emancipados && this.robosNaMao().length > 0); }
  /** Um Colonist chega. Devolve false se ninguém veio. */
  * chega() { return this.exomigra(); }
  /** A fila de onde este Colonist saiu. */
  filaDe() { return this.filaC; }
  /** Exomigração (2A6): a carta de cima da fila. Robot vai para a mão, e sai outra, até vir um Human. */
  exomigra() {
    while (this.filaC.length || (!this.emancipados && this.robosNaMao().length)) {
      if (!this.filaC.length) { const l = this.robosNaMao(); this.trava('qual Robot sai primeiro'); this.emancipados = true; this.mao = this.mao.filter(id => !l.includes(id)); this.filaC = this.embaralha(l); this.diz('A fila acabou: os Robots foram emancipados. Saem da sua mão, voltam para a fila e, daqui em diante, contam como Humans (2A6b).', { k: 'cumpriu' }); }
      this.trava('a próxima carta da fila de Colonists'); const id = this.filaC.shift(), c = this.carta.get(id); if (c.robo && !this.emancipados) { this.mao.push(id); this.diz(`Exomigração: ${c.f.nome} é um Robot e vai para a sua mão. Uma fábrica de tipo ${c.esp} pode fazê-lo (2A6a).`, { k: 'carta', id }); continue; } this.p.leo.cartas.push({ id, lado: c.robo ? 'v' : 'f' }); this.diz(`Exomigração: ${c.f.nome} chega ${this.home ? 'ao Home Bernal' : 'a LEO'}. Profissão: ${PROF[c.prof]}. ${OFICIO[c.prof]}`, { k: 'cumpriu', id }); return true; } return false;
  }

  // ---------- ancorar (2A5) ----------
  /** Por que esta Bernal não pode ser ancorada onde está: [motivo, regra], ou null. */
  semAncora(k) { const c = this.cartaB(k), q = this.ondeAncora(this.p[k].no, c); if (q) return q; const m = this.parada_(k, c.id); return m ? [`Ancorar gasta os suportes da Bernal. ${m} Ponha-os no stack dela.`, '2A5b'] : null; }
  /** Por que uma Bernal não pode ser ancorada em `no`, ou null. Sem `c`, fala de uma Bernal qualquer. */
  ondeAncora(no, c) {
    const n = this.M.nos[no], lar = n.casa === 'terra';
    if (n.site || n.pouso || n.perigo) return [`A Bernal é uma estação em órbita: não ancora num ${n.site ? 'site' : n.pouso ? 'lander burn' : 'espaço de perigo'}.`, '2A5a']; if (this.ancoradas().some(b => b.no === no)) return ['Já há uma Bernal sua ancorada neste espaço.', '2A5a'];
    const fs = this.perto(no).filter(x => this.fabricas.has(x)), livres = fs.filter(x => !this.ehLuna(x) && !this.bernalDe(x));
    if (!livres.length) {
      if (lar && this.home) return ['Você já tem um Home Bernal, e só pode ter um. A segunda Bernal precisa de uma fábrica ao lado.', '2A5a']; if (lar && c && this.face(c).hab === 'geo' && n.nome !== 'GEO') return ['O GEO Elevator só serve de casa em GEO, onde o elevador desce até a Terra.', '2B4i'];
      if (!lar) return [fs.some(x => this.ehLuna(x)) ? 'O Moon Treaty proíbe usar as fábricas de Luna como Dirtside (2Ba).' : fs.length ? 'A fábrica ao lado já serve a outra Bernal.' : 'Só se ancora numa Home Orbit (a estrela de 7 pontas, perto da Terra) ou ao lado de uma fábrica, que fornece água e escudo. Aqui não há nenhuma.', '2A5a'];
    }
    return null;
  }
  /** Os suportes que ancorar gasta: o conjunto menor. Colonists não entram. */
  gastos(k) { const c = this.cartaB(k), l = cadeias(this.emStack(k), c.id, this.ctxDe(k, { veta: y => this.ehColono(y) })).filter(x => x.ok).map(x => [...new Set([...x.sup, ...x.radiadores])]).sort((a, b) => a.length - b.length); return l[0] ?? []; }
  * op_ancorar(r) {
    const k = r.de; this.operou = true; if (this.p[k].glitch) { this.gatilho([k], 'ancorar'); if (!this.p[k] || !this.cartaB(k) || this.semAncora(k)) { this.diz('Sem a carta perdida, a Bernal não ancora, e a operação deste ano se vai.', { k: 'dano' }); return; } delete this.p[k].glitch; }
    const s = this.p[k], c = this.cartaB(k), nome = this.face(c).nome, lar = this.M.nos[s.no].casa === 'terra' && !this.home, ids = this.gastos(k), hab = this.face(c).hab, risco = lar && (hab === 'lofstrom' || hab === 'geo'), ok = !risco || (yield* this.epico(`erguer ${nome}`)), nomes = ids.map(id => this.face(s.cartas.find(x => x.id === id)).nome);
    for (const id of ids) this.volta(k, s.cartas.find(x => x.id === id)); if (!ok) { this.diz(`${nome} não ancorou. Os suportes se perderam na tentativa e voltaram para a mão: ${nomes.join(', ')} (2A5a).`, { k: 'dano' }); this.ligaSozinho(); return; }
    c.ancora = this.ano * 10 + this.ancoradas().length + 1; delete s.wet; delete s.cor; this.diz(`${nome} ancorou em ${this.nome(s.no)}: virou uma colônia em órbita. Suportes gastos, de volta para a mão: ${nomes.join(', ')} (2A5).`, { k: 'cumpriu', no: s.no });
    if (lar) this.formaCasa(k); else { const d = this.dirtsides({ c }); this.diz(`${d.length > 1 ? 'Fábricas que a servem' : 'Fábrica que a serve'}: ${d.map(n => this.nome(n)).join(' e ')}. A água delas vale ${d.reduce((a, n) => a + this.M.nos[n].site.agua, 0)} VP no fim (2B5).`, { k: 'agua' }); }
    if (this.tanque === k) this.sel = 'foguete'; this.marca(); this.ligaSozinho();
  }
  /** O Home Bernal vira o banco: o dinheiro e a Crew vão para lá, e o que fica em LEO fica num stack à parte (2B3a). */
  formaCasa(k) {
    const s = this.p[k], b = this.p.leo, vai = b.cartas.filter(c => c.id === this.crew.id || this.ehHumano(c)), fica = b.cartas.filter(c => !vai.includes(c)); this.p.orbita = fica.length ? { no: this.M.leo, cartas: fica, ft: 0 } : null; b.no = s.no; b.cartas = [...vai, ...s.cartas]; b.ft += s.ft; if (s.iso) b.iso = (b.iso || 0) + s.iso; this.p[k] = null;
    const h = this.dados.rfg.hab[this.privCarta]?.[0] ?? this.privCarta; this.diz(`É o seu Home Bernal. O dinheiro agora fica aqui, o privilégio da Crew (${h}) passou a valer, e todo ano rende 1 Aqua (2B3).`, { k: 'cumpriu' }); if (this.privCarta === 'secretary' && !this.secretario) { this.secretario = true; b.ft += 2; this.diz('Secretary-General: +2 Aquas, na primeira vez (2B3b).', { k: 'dinheiro' }); }
  }
  /** Solta uma Bernal: o domo desce para um Dirtside sem colônia, e ela volta a ser uma nave (2B6). */
  solta(b) {
    const c = b.c, d = b.home ? [] : this.perto(b.no).filter(n => this.fabricas.has(n) && !this.ehLuna(n) && !this.colonias.has(n)), vp = n => { const s = this.M.nos[n].site; return (s.sub ? 2 : 0) + (s.bio ? 1 : 0); }, alvo = d.sort((x, y) => vp(y) - vp(x))[0]; delete c.ancora; if (alvo != null) { this.colonias.add(alvo); this.diz(`O domo desceu: colônia em ${this.nome(alvo)} (2B6a).`, { k: 'cumpriu' }); } let k = b.k;
    if (b.home) { k = SLOTS.find(x => !this.p[x]); const l = this.p.leo; this.p[k] = { no: l.no, cartas: l.cartas, ft: 0 }; this.p.leo = { no: this.M.leo, cartas: this.p.orbita?.cartas ?? [], ft: l.ft + (this.p.orbita?.ft ?? 0), ...(l.iso || this.p.orbita?.iso ? { iso: (l.iso || 0) + (this.p.orbita?.iso || 0) } : {}) }; this.p.orbita = null; this.diz('Sem casa, o dinheiro volta para LEO, e o privilégio da Crew fica trancado (2B6d).', { k: 'dinheiro' }); }
    const s = this.p[k]; s.cor = 'terra'; s.wet = U; this.zera(k); this.marca(); return k;
  }
  * faz_desancorar_(r) {
    const b = this.ancoradas().find(x => x.c.id === r.id), nome = this.face(b.c).nome, k = this.solta(b), s = this.p[k], cabe = Math.max(0, Math.floor((MAX_WET - s.wet) / U)); this.diz(`${nome} foi desancorada e voltou a ser uma nave (2B6).`, { k: 'carga' });
    const q = yield* this.escolhe('O escudo de terra vira combustível. Quantos tanques?', [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 18].filter(n => n <= cabe).map(n => ({ k: 'escudo', n, texto: n ? tanques(n) : 'Nenhum' })), { k: 'guardar', sempre: true }); if (q.n) { s.wet = abastece(s.wet, q.n).wet; this.diz(`${tanques(q.n)} do escudo viraram combustível de terra: Wet Mass ${escreve(s.wet)} (2B6c).`, { k: 'agua' }); } this.sel = k; this.ligaSozinho();
  }

  // ---------- promover (2A3) ----------
  semPromover(c, no) {
    const x = this.carta.get(c.id); if (x.tipo !== 'bernal') { if (this.ancoradas().some(b => b.r && b.no === no)) return null; const m = super.semPromover(c, no); return m && `${m} Um Lab, que é uma Bernal sua já promovida, também serve.`; }
    const b = this.ancoradas().find(y => y.c === c), nome = this.face(c).nome, qual = cupulaTxt(x.cupula); if (!b) return `${nome} só é promovida depois de ancorada.`; if (b.home) return `${nome} só é promovida ao lado de uma colônia sua ${qual}. Em casa não há Dirtside: seria preciso levá-la para perto de uma fábrica.`;
    const d = this.dirtsides(b), s = d.filter(n => this.cupulaServe(x.cupula, n)); return s.some(n => this.colonias.has(n)) ? null : `${nome} só é promovida ao lado de uma colônia sua ${qual}. ${s.length ? `${this.nome(s[0])} serve, mas falta a colônia.` : 'Nenhum Dirtside dela serve.'}`;
  }
  * op_promover(r) { yield* super.op_promover(r); this.marca(); const c = this.p[r.de]?.cartas.find(x => x.id === r.id); if (c?.lado === 'r' && this.ehBernal(c)) this.diz('A Bernal virou um Lab: sustenta 2 Colonists, e nela se promove qualquer Colonist, Freighter ou GW Thruster (2A3c).', { k: 'cumpriu' }); }

  // ---------- operações ----------
  colhe(no) { return super.colhe(no) + this.oficiais('miner', no).length; }
  rendeIso(no) { return this.colhe(no) * (this.temPerto(no, 'alquimia') ? 2 : 1); }
  lugares(no, m, c) { const l = super.lugares(no, m, c), b = this.fabricas.has(no) && this.bernalDe(no); return b ? [...l, ...this.vagas(b.no, m, c).map(d => ({ d, no: b.no }))] : l; }
  produzAqui(c, s) { return super.produzAqui(c, s) || (c.esp === 'C' && this.temPerto(this.M.porNome.get(s.nome), 'bluegoo')); }
  pesquisa(t) { const q = super.pesquisa(t); if (t === 'bernal' && q.ids.length && this.minhasBernais().length >= 2) q.motivo = 'Você já tem 2 Bernals, e esse é o limite (2A7c).'; return q; }
  minhasBernais() { return [...this.mao.filter(id => this.tipoDe(id) === 'bernal'), ...this.todas().filter(x => this.ehBernal(x.c)).map(x => x.c.id)]; }
  chance(no, de, raio) {
    const q = super.chance(no, de, raio); if (no !== de || q.certo) return q; let d = this.temAqui(de, 'tamanho1') ? 1 : 0; if (this.M.nos[no].site.sinodico) d += (this.temAqui(de, 'sinodico2') ? 2 : 0) + (this.temAqui(de, 'sinodico1') ? 1 : 0) + (this.temAqui(de, 'peregrinos') ? 1 : 0); if (!d) return q; const desc = q.desc + d, alvo = Math.min(6, q.tam + desc); return { ...q, desc, alvo, certo: alvo >= 6, p: alvo / 6 };
  }
  /** O Colonist que faz esta operação de graça, ou null (2C1). */
  oficioPara(o) {
    const livre = l => l.find(x => !this.oficioUsado.has(x.c.id))?.c.id ?? null;
    if (o.k === 'prospectar') return livre(this.oficiais('prospector', o.no)); if (o.k === 'promover') return livre(this.oficiais('prospector', this.p[o.de].no)); if (o.k === 'industrializar' || o.k === 'nano') return livre(this.oficiais('industrialist', o.no)); if (o.k === 'ancorar') return livre(this.oficiais('industrialist', this.p[o.de].no));
    if (o.k === 'elevador') return livre(this.dados.m1.elevadores[o.i].flatMap(n => this.emJogo().filter(x => x.no === n && x.c.lado === 'r' && this.carta.get(x.c.id).r.hab === 'iceworms'))); return null;
  }
  operacoes(nao) {
    const ja = this.operou, l = this.operacoesM2(nao); if (!this.emJogo().some(x => !this.oficioUsado.has(x.c.id) && (['prospector', 'industrialist'].includes(this.carta.get(x.c.id).prof) || (x.c.lado === 'r' && this.carta.get(x.c.id).r.hab === 'iceworms')))) return l;
    let base = l; if (ja) { this.operou = false; base = this.operacoesM2([]); this.operou = true; } const tem = new Set(l.map(o => o.texto)), livres = [];
    for (const o of base) { const id = !o.livre && this.oficioPara(o); if (!id) continue; const x = { ...o, livre: true, oficio: id, texto: `${o.texto} (ação livre: ${this.carta.get(id).f.nome})` }; if (ja) { if (!tem.has(o.texto)) livres.push(x); } else l[l.indexOf(o)] = x; } return [...l, ...livres];
  }
  operacoesM2(nao) {
    const l = super.operacoes(nao), ja = this.operou, op = (pode, o, motivo, regra) => pode && !ja ? l.push(o) : !ja && nao.push({ ...o, motivo, regra });
    for (const k of SLOTS) { const c = this.cartaB(k); if (!c || c.ancora) continue; const m = this.semAncora(k); op(!m, { k: 'ancorar', de: k, id: c.id, texto: `Anchor: ancorar ${this.face(c).nome} em ${this.nome(this.p[k].no)}` }, m?.[0], m?.[1]); }
    for (const c of this.vendaveis()) if (c.lado === 'r' && this.ehColono(c) && !this.ehHumano(c) && this.carta.get(c.id).esp !== 'any') { const v = this.preco(this.carta.get(c.id).esp); op(true, { k: 'vender', id: c.id, leo: true, v, texto: `Free Market: vender ${this.face(c).nome} por ${aquas(v)}` }); }
    if (this.promovido('kaluga')) for (const o of l) if (o.k === 'vender' && o.v) { o.v *= 2; o.texto = o.texto.replace(/ por .*$/, ` por ${aquas(o.v)}, em dobro`); }
    const pretas = this.pretasDaCasa(), vazias = this.semDomo(), gente = this.emJogo().filter(x => this.ehHumano(x.c)); if (this.ancoradas().length || gente.length) op(pretas.length && vazias.length && gente.length, { k: 'homestead', texto: 'Homestead: trocar um produto por uma colônia' }, !pretas.length ? `Falta uma carta preta ${this.home ? 'em casa ou em LEO' : 'em LEO'}: ela paga a mudança dos colonos.` : !vazias.length ? 'Falta uma fábrica sua sem colônia.' : 'Falta um Colonist Human para ir morar lá.', '2A4');
    for (const b of this.ancoradas()) if (!b.home) {
      for (const no of this.dirtsides(b)) for (const k of this.aqui(no)) if (this.p[k].cartas.some(c => !this.ehFreteM2(c))) op(true, { k: 'subir', de: k, para: b.k, no, texto: `Dirtside Ascent: ${this.pil(k)}, de ${this.nome(no)}, sobe para ${this.face(b.c).nome}` });
      if (this.frota) { const q = this.cubos < 7 ? this.montagens(b.no, true) : []; for (const x of q) op(true, { k: 'nano', no: b.no, ...x, texto: `Nanofacture em ${this.face(b.c).nome}: ${x.texto}` }); if (!q.length) op(false, { k: 'nano', no: b.no, texto: `Nanofacture em ${this.face(b.c).nome}` }, this.cubos >= 7 ? 'Seus 7 cubos já estão no mapa.' : 'Falta na Bernal um robonaut e uma refinery funcionando, com os suportes e os radiadores deles.', '1A7'); }
    }
    if (this.promovido('renascenca')) for (const t of this.tipos) if (l.some(o => o.k === 'pesquisar' && o.tipo === t) && this.baralhos[t].length > 1) op(true, { k: 'procurar', tipo: t, texto: `Renaissance Man: escolher a carta dentro do baralho de ${t}` });
    return l;
  }
  ehFreteM2(c) { return this.tipoDe(c) === 'freighter'; }
  pretasDaCasa() { return this.vendaveis().filter(c => c.lado === 'v' && c.id !== this.crew.id && !this.ehColono(c)); }
  semDomo() { return [...this.fabricas.keys()].filter(n => !this.colonias.has(n)); }
  * executa(r) { if (!r.oficio) return yield* super.executa(r); const o = this.operou; this.operou = false; const q = { ...r }; yield* super.executa(q); if (this.operou) this.oficioUsado.add(r.oficio); this.operou = o; }
  * op_homestead(r = {}) {
    const vpC = n => { const s = this.M.nos[n].site; return 1 + (s.sub ? 2 : 0) + (s.bio ? 1 : 0); }, sai = { k: 'desiste', texto: 'Cancelar', passa: true };
    const a = r.semCarta ? {} : yield* this.escolhe('Homestead: que produto você entrega?', [...this.pretasDaCasa().map(c => ({ k: 'entrega', id: c.id, texto: `${this.face(c).nome}${this.carta.get(c.id).esp === 'any' ? '' : `, que se venderia por ${aquas(this.preco(this.carta.get(c.id).esp))}`}` })), sai], { k: 'guardar', sempre: true }); if (a.k === 'desiste') return;
    const b = yield* this.escolhe('Em que fábrica nasce a colônia?', [...this.semDomo().map(n => ({ k: 'domo', no: n, texto: `${this.nome(n)}: +${vpC(n)} VP` })), sai], { k: 'guardar', sempre: true }); if (b.k === 'desiste') return;
    const g = yield* this.escolhe('Que Colonist vai morar lá? Ele volta para a fila, e outro chega no lugar.', [...this.emJogo().filter(x => this.ehHumano(x.c)).map(x => ({ k: 'morador', id: x.c.id, texto: `${this.face(x.c).nome}, ${PROF[this.carta.get(x.c.id).prof]}, em ${this.nome(x.no)}` })), sai], { k: 'guardar', sempre: true }); if (g.k === 'desiste') return;
    this.operou = true; let nome = null; if (a.id) { const k = this.ondeEsta(a.id); nome = this.face(this.p[k].cartas.find(x => x.id === a.id)).nome; this.tira(k, a.id); this.limpa(k); this.devolve(a.id); } const x = this.emJogo().find(y => y.c.id === g.id), quem = this.face(x.c).nome; this.volta(x.k, x.c); this.limpa(x.k); this.ligaSozinho(); this.colonias.add(b.no); this.diz(`Homestead: ${nome ? `${nome} pagou a mudança de ${quem}` : `${quem} se mudou, sem gastar carta,`} para ${this.nome(b.no)}. Colônia nova: +${vpC(b.no)} VP (2A4).`, { k: 'cumpriu', no: b.no });
  }
  * op_subir(r) { this.operou = true; if (this.p[r.de].glitch) { this.gatilho([r.de], 'esta operação'); if (!this.p[r.de]) return; } const s = this.p[r.de], l = s.cartas.filter(c => !this.ehFreteM2(c)); for (const c of l) { this.tira(r.de, c.id); this.ajusta(() => this.p[r.para].cartas.push(c)); } this.limpa(r.de); this.ligaSozinho(); this.diz(`Dirtside Ascent: ${l.map(c => this.face(c).nome).join(', ')} ${l.length > 1 ? 'subiram' : 'subiu'} de ${this.nome(r.no)} para ${this.pil(r.para)} (2A7f).`, { k: 'carga' }); }
  * op_nano(r) { this.operou = true; for (const id of [r.robo, r.ref, ...r.sup]) if (id) { const k = this.ondeEsta(id); this.volta(k, this.p[k].cartas.find(c => c.id === id)); this.limpa(k); } this.ligaSozinho(); this.moveis.push({ no: r.no, foi: false, cartas: [], ft: 0 }); this.diz(`Nanofacture: uma Mobile Factory nova em ${this.nome(r.no)} (1A7).`, { k: 'cumpriu', no: r.no }); }
  * op_procurar(r) {
    this.trava('as cartas deste baralho'); const b = this.baralhos[r.tipo], topo = b[0], l = b.map(id => { b.splice(b.indexOf(id), 1); b.unshift(id); return { id, q: this.pesquisa(r.tipo) }; }).filter(x => !x.q.motivo); b.splice(b.indexOf(topo), 1); b.unshift(topo);
    const e = yield* this.escolhe('Qual carta deste baralho você quer?', l.map(({ id, q }) => ({ k: 'escolhida', id, texto: `${this.carta.get(id).f.nome}, por ${aquas(q.custo)}` })), { k: 'guardar', sempre: true }); if (!e) return; b.splice(b.indexOf(e.id), 1); b.unshift(e.id); const q = this.pesquisa(r.tipo); yield* this.op_pesquisar({ k: 'pesquisar', tipo: r.tipo, id: e.id, ids: q.ids, custo: q.custo }); this.baralhos[r.tipo] = this.embaralha(this.baralhos[r.tipo]);
  }
  * op_produzir(r) {
    const eng = this.oficiais('engineer', r.no).map(x => x.c), esp = this.carta.get(r.id).esp, tipo = this.M.nos[r.no].site?.tipo; yield* super.op_produzir(r); if (this.ehColono(r.id)) this.recente = r.id;
    for (const c of eng) {
      const goo = c.lado === 'r' && this.carta.get(c.id).r.hab === 'bluegoo', l = this.mao.filter(id => { const x = this.carta.get(id); return x.esp && x.esp !== '-' && (x.esp === (esp === 'any' ? tipo : esp) || (goo && x.esp === 'C')) && this.lugares(r.no, x.v.massa, x).length; }); if (!l.length) continue;
      const q = yield* this.escolhe(`${this.face(c).nome}, engenheiro, faz mais 1 carta:`, [...l.map(id => ({ k: 'produzir', id, no: r.no, texto: this.carta.get(id).v.nome })), { k: 'desiste', texto: 'Nenhuma', passa: true }], { k: 'guardar', sempre: true }); if (q.k === 'desiste') break; yield* super.op_produzir(q); if (this.ehColono(q.id)) this.recente = q.id;
    }
  }
  * op_industrializar(r) { const gente = [r.robo, r.ref, ...(r.sup ?? [])].filter(id => id && (id === this.crew.id || this.ehHumano({ id }))), novo = !this.fabricas.has(r.no); yield* super.op_industrializar(r); if (novo && this.fabricas.has(r.no) && gente.length) { this.colonias.add(r.no); this.diz(`${gente.map(id => this.carta.get(id)[id === this.crew.id ? this.crew.lado : 'f'].nome).join(' e ')} deu o suporte com o reator que leva, e ficou morando na fábrica: colônia em ${this.nome(r.no)} (2C3a).`, { k: 'cumpriu', no: r.no }); } }
  // Módulo 1: o Martian Assembly faz as vezes do Freighter num elevador
  cuboEm(no) { return super.cuboEm(no) || this.temAqui(no, 'marciano'); }
  perdeObra(e) { const x = !e.some(n => super.cuboEm(n)) && this.emJogo().find(y => e.includes(y.no) && y.c.lado === 'r' && this.carta.get(y.c.id).r.hab === 'marciano'); if (!x) return super.perdeObra(e); this.diz(`${this.perde(x.k, x.c)}.`, { k: 'dano' }); this.limpa(x.k); return true; }

  // ---------- lançar (2B3e, 2A7c) ----------
  get dobro() { return this.home && !this.semDobro ? 2 : 1; }
  get semDobro() { return this.habs.has('lofstrom') || this.habs.has('geo'); }
  rampas(custo) { const l = super.rampas(custo); if (!this.home) return l; l[0].texto = `Lançar para LEO por ${aquas(custo)}`; const c = this.semDobro ? custo : custo * 2; if (c <= this.aquas) l.push({ k: 'pronto', d: 'leo', custo: c, texto: `Lançar direto para o Home Bernal por ${aquas(c)}${this.semDobro ? '' : ', o dobro'}`, pri: true }); return l; }
  chegaLancada(c, d) { const no = d === 'leo' || !this.home ? this.p.leo.no : this.M.leo; if (this.ehBernal(c)) { const k = SLOTS.find(x => !this.p[x]); this.cria(k, no).cartas.push(c); this.zera(k); return; } if (d === 'leo' || !this.home) return super.chegaLancada(c); this.cria('orbita', this.M.leo).cartas.push(c); }

  // ---------- ações livres ----------
  livres(nao) {
    const l = super.livres(nao).filter(o => o.k !== 'fogg' || !(this.ehBernal(o.id) || this.ehHumano(o.id))); for (const b of this.ancoradas()) l.push({ k: 'desancorar', id: b.c.id, texto: `Unanchor: soltar ${this.face(b.c).nome}` });
    for (const id of this.mao) if (this.tipoDe(id) === 'bernal') { const o = { k: 'constroi', id, texto: `Montar ${this.carta.get(id).f.nome} no Home Bernal por 10 Aquas` }; if (this.home && this.aquas >= 10) l.push(o); else nao.push({ ...o, motivo: this.home ? `Custa 10 Aquas, e você tem ${this.aquas}.` : 'Só quem já tem um Home Bernal monta a segunda Bernal lá. Sem ele, lance a Bernal com um Boost.', regra: '2A7c' }); }
    const crime = this.temPriv('felonious'); for (const { k, c, no } of this.emJogo()) if (this.ehHumano(c)) {
      const s = this.M.nos[no].site, nome = this.face(c).nome, z = this.M.nos[no].z; if (s && this.fabricas.has(no) && !this.colonias.has(no)) l.push({ k: 'colonia', no, id: c.id, texto: `Fundar uma colônia em ${this.nome(no)} com ${nome}` }); if (s && this.glorias.has(z) && c.gloria === undefined) l.push({ k: 'gloria', zona: z, id: c.id, texto: `Pegar a glória de ${ZONAS[z]} com ${nome}` });
      if (!this.emCasa(no)) { const o = { k: 'crime', id: c.id, texto: `Trazer ${nome} de volta ${this.home ? 'para casa' : 'a LEO'}` }; if (crime && !this.usos.has('crime')) l.push(o); else if (!crime) nao.push({ ...o, motivo: 'Tirar um Human de serviço à força é crime, e só quem é Felonious pode.', regra: '2C2a' }); }
    } return l;
  }
  * livreComEscolha(r) { yield* this.faz_desancorar_(r); }
  faz_constroi(r) { this.p.leo.ft -= 10; this.mao.splice(this.mao.indexOf(r.id), 1); const k = SLOTS.find(x => !this.p[x]); this.cria(k, this.p.leo.no).cartas.push({ id: r.id, lado: 'f' }); this.zera(k); this.diz(`${this.carta.get(r.id).f.nome} foi montada no Home Bernal por 10 Aquas (2A7c).`, { k: 'dinheiro' }); }
  faz_colonia(r) { if (!r.id) return super.faz_colonia(r); const k = this.ondeEsta(r.id), c = this.p[k].cartas.find(x => x.id === r.id), s = this.M.nos[r.no].site, nome = this.face(c).nome; this.colonias.add(r.no); this.volta(k, c); this.limpa(k); this.ligaSozinho(); this.diz(`Colônia em ${s.nome}: +${1 + (s.sub ? 2 : 0) + (s.bio ? 1 : 0)} VP. ${nome} ficou morando lá, e outro Colonist chega no lugar (2A7b).`, { k: 'cumpriu', no: r.no }); }
  faz_gloria(r) { if (!r.id) return super.faz_gloria(r); const k = this.ondeEsta(r.id), c = this.p[k].cartas.find(x => x.id === r.id); c.gloria = r.zona; this.glorias.delete(r.zona); this.diz(`${this.face(c).nome} pegou a glória de ${ZONAS[r.zona]}: 1 VP aqui, ${this.dados.rfg.glorias[r.zona]} VP se voltar para casa (G5).`, { k: 'cumpriu' }); }
  faz_crime(r) { if (!r.id) return super.faz_crime(r); const k = this.ondeEsta(r.id), c = this.p[k].cartas.find(x => x.id === r.id); this.usos.add('crime'); this.tira(k, c.id); if (c.gloria !== undefined) this.guardadas.push({ zona: c.gloria, vp: 1 }); this.p.leo.cartas.push({ id: c.id, lado: this.carta.get(c.id).robo ? 'v' : 'f' }); this.limpa(k); this.ligaSozinho(); this.diz(`${this.carta.get(c.id).f.nome} voltou à força para ${this.home ? 'casa' : 'LEO'}, sem a promoção (2C2a).`, { k: 'crew' }); }

  // ---------- pontos (M2) ----------
  placar() {
    const p = super.placar(), bs = this.todas().filter(x => this.ehBernal(x.c)), ds = this.mapaDirt(); let vp = 0; const como = []; if (!bs.length) return p;
    for (const { k, c } of bs) { const nome = this.face(c).nome; if (!c.ancora) { const v = ehSlot(k) ? 1 : 0; vp += v; como.push(`${nome}: ${v}, sem ancorar`); continue; } const d = ds.get(c.id), ag = k === 'leo' ? 6 : d.reduce((a, n) => a + this.M.nos[n].site.agua, 0), x = c.lado === 'r' && this.face(c).hab === 'porDirtside' ? 2 * d.length : 0; vp += 4 + ag + x; como.push(`${nome}: 1 da Bernal + 3 do domo + ${ag} ${k === 'leo' ? 'por ser a casa' : 'da água das fábricas'}${x ? ` + ${x} da habilidade` : ''}`); }
    if (this.habs.has('hospital2')) { const n = this.colonias.size + this.ancoradas().length; vp += n; como.push(`Cancer Lab: +${n}, 1 por colônia`); }
    for (const { c } of this.emJogo()) if (c.gloria !== undefined) { const g = p.l.find(x => x.k === 'glorias'); g.n++; g.vp++; g.como.push(`${ZONAS[c.gloria]}: 1, e ${this.dados.rfg.glorias[c.gloria]} se ${this.face(c).nome} voltar para casa`); p.total++; }
    p.l.push({ k: 'bernais', nome: 'Bernals', n: bs.length, vp, como }); p.total += vp; return p;
  }
};
