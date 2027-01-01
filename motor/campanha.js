// A campanha: as regras do Core que o Race for Glory usa. Os códigos (I6, H6a…) são os do Core Rulebook; iiD… são do Race for Glory.
import { Nucleo } from './nucleo.js';
import { Mapa, ZONAS } from './mapa.js';
import { U, abastece, alivia, gasta, passos, escreve, MAX_WET } from './regua.js';
import { liga, sai, avalia, anda, wetDe, plural, num, BURN } from './voo.js';

export const VERSAO = 1;
export const CENARIOS = {
  marte: { nome: 'Race to Mars', discos: 2, aquas: 4, zonaMax: 3, glorias: [3], fixo: 24, max: 30, texto: 'O do tutorial: ir a Marte, explorar e voltar. De 25 a 30 anos.', adaptado: true },
  felicidade: { nome: 'In Pursuit of Happiness', discos: 3, aquas: 6, zonaMax: 5, glorias: [0, 1, 2, 3, 4, 5], fixo: 36, max: 42, texto: 'O solo oficial: glórias e fábricas até Jupiter. De 37 a 42 anos.' },
};
export const PILHAS = { leo: 'LEO', foguete: 'Foguete', posto1: 'Posto 1', posto2: 'Posto 2', cargueiro: 'Freighter' };
/** Do pior ao melhor combustível: misturar deixa tudo no pior (F4d). */
export const GRAU = ['terra', 'agua', 'iso'], CORES_COMB = { terra: 'terra', agua: 'água', iso: 'isótopo' };
export const mesmoMotor = (a, b) => !!a && !!b && a.id === b.id && a.ab === b.ab && (a.k ?? '') === (b.k ?? '');
const MAR = s => s.startsWith('Mars'), tanques = n => plural(n, 'tanque', 'tanques'), aquas = n => plural(n, 'Aqua', 'Aquas'), JA = 'Você já fez a operação deste ano. É 1 por ano.';

export class Campanha extends Nucleo {
  prepara() {
    const d = this.dados.rfg, c = this.config, cartas = this.fonte().cartas; this.M = this.dados._M ??= new Mapa(this.dados.mapa); this.cen = this.cenario(); this.carta = new Map(); for (const x of cartas) this.carta.set(x.id, x);
    const cr = d.crews.find(x => x.id === c.crew[0]); this.crew = { ...cr, tipo: 'crew', lado: c.crew[1] }; this.carta.set(cr.id, this.crew); this.privCarta = cr[c.crew[1]].hab;
    this.baralhos = Object.fromEntries(this.tipos.map(t => [t, this.embaralha(cartas.filter(x => x.tipo === t).map(x => x.id))]));
    this.mao = []; this.p = { leo: { no: this.M.leo, cartas: [{ id: cr.id, lado: c.crew[1] }], ft: this.cen.aquas + this.aquasExtras() }, foguete: null, posto1: null, posto2: null };
    this.ano = 0; this.discos = this.cen.discos; this.claims = new Set(); this.busted = new Set(); this.fabricas = new Map(); this.colonias = new Set(); this.glorias = new Set(this.cen.glorias); this.guardadas = []; this.feitos = {}; this.powersatSempre = false; this.motor = null; this.mov = null; this.moveu = this.operou = false; this.usos = new Set(); this.trilha = [];
  }
  // o que muda de um jogo para o outro
  fonte() { return this.dados.rfg; }
  cenario() { return CENARIOS[this.config.cenario]; }
  aquasExtras() { return this.privCarta === 'secretary' ? 2 : 0; }
  get tipos() { return ['thruster', 'robonaut', 'refinery']; }
  get priv() { return this.privCarta; }
  temPriv(x) { return this.priv === x; }
  /** O nome de um stack. */
  pil(k) { return PILHAS[k]; }
  /** O stack que usa a Fuel Strip agora: o foguete ou, com o Módulo 2, uma Bernal. */
  get tanque() { return 'foguete'; }
  get tq() { return this.p[this.tanque]; }
  /** De onde o próximo foguete sai: onde estão os Aquas. */
  get porto() { return this.p.leo.no; }
  /** Quantas vezes se paga a massa para lançar até lá. */
  get dobro() { return 1; }
  /** A nave que se move usa a Fuel Strip? */
  get deTanque() { return true; }
  get tqMoveu() { return this.moveu; }
  /** Os lugares onde se vende, se volta e se conserta: LEO e, com o Módulo 2, o Home Bernal. */
  get casas() { return [this.M.leo]; }
  emCasa(no) { return this.casas.includes(no); }
  /** Escolhas obrigatórias no meio do ano, antes da próxima ação. */
  * arruma() {}
  * executa(r) { yield* this['op_' + r.k](r); }
  /** Stacks que recebem o que nasce em `no`, com o lugar de cada um. */
  lugares(no, m = 0, c) { return this.vagas(no, m, c).map(d => ({ d, no })); }
  /** Cartas pretas que estão onde se vende. */
  vendaveis() { return this.p.leo.cartas; }
  /** Uma carta sai do jogo: vai para o fundo do baralho dela. */
  devolve(id) { this.baralhos[this.carta.get(id).tipo].push(id); }
  /** Quantas vezes se colhe numa operação de reabastecer. */
  colhe() { return 1; }
  /** Quanto rende um reabastecimento: o que o lugar dá, vezes o que dobra ou repete. */
  rende(n, vezes) { return n * vezes; }
  temTerra(f) { return !!this.M.nos[f.no].site && (this.fabricas.has(f.no) || this.platsDe(this.tanque).length > 0); }
  /** Chamado antes de cada escolha do ano. */
  antes() {}
  /** Ao chegar a um espaço, antes dos bônus. Devolve false se o foguete acabou. */
  * chegada() { return true; }
  /** Depois de ligar o motor e depois de parar. */
  * ligou() { return true; }
  parou() {}
  /** A carta com plataforma está funcionando? */
  platsDe(k) { return this.p[k].cartas.filter(c => this.face(c).plat); }
  /** Por que nenhuma plataforma daqui serve. */
  semPlat() { return 'Nenhuma carta aqui tem plataforma ISRU.'; }
  /** O que custa pesquisar: as cartas que vêm, o preço e, se não der, o motivo. */
  pesquisa(t) { const id = this.baralhos[t][0]; return { ids: id ? [id] : [], custo: 0 }; }
  /** As formas de lançar uma carta: radiador tem lado leve e lado pesado. */
  formas() { return [undefined]; }
  /** Um foguete imaginário com estas cartas: os motores dele e as regras do voo. Para planejar. */
  imagina(faces) { return { motores: faces.flatMap(f => f.tri ? [0, 1].filter(a => !a || f.tri.ab).map(ab => ({ id: f.id, nome: f.nome, tri: f.tri, vela: f.vela, ab })) : []), regras: this.regras }; }
  /** A nave que se move: o foguete ou, com o Módulo 1, o Freighter e as Mobile Factories. */
  get nave() { return 'foguete'; }
  get naveP() { return this.p[this.nave]; }
  get naveNome() { return 'o foguete'; }
  get naveMoveu() { return this.moveu; }
  motoresNave() { return this.motores(); }
  get ligavelNave() { return this.ligavel; }
  ligadoNave(m) { return this.ligado(m); }
  fimDoMove() { this.moveu = true; this.mov = null; }
  perdeNave() { this.desmancha(this.nave); }
  /** Cabe neste stack? `m` é a massa a mais; `c` é a carta, se for uma. */
  cabe() { return true; }
  podeSair() { return true; }
  vagas(no, m = 0, c) { return this.destinos(no).filter(d => this.cabe(d, m, no, c)); }
  get fora() { return Object.keys(this.p).filter(k => k !== 'leo'); }
  /** Cubos no mapa: o limite é 7 (I7f). */
  get cubos() { return this.fabricas.size; }
  lancaveis() { return this.mao; }
  produzAqui(c, s) { return c.esp === s.tipo; }
  /** O melhor ISRU entre estas cartas. */
  isruDe(faces) { return Math.min(9, ...faces.filter(f => f.plat).map(f => f.plat.isru)); }
  // ---------- consultas ----------
  face(c) { return this.carta.get(c.id)[c.lado]; }
  nome(no) { return this.M.nome(no); }
  get aquas() { return this.p.leo.ft; }
  get finao() { return this.temPriv('opensource') ? 3 : 4; }
  /** O preço de `n` FINAOs, em palavras. */
  finaoTxt(n = 1) { return `${this.finao * n} Aquas`; }
  get powersat() { return this.temPriv('powersat') || this.powersatSempre || [...this.fabricas.keys()].some(n => this.M.nos[n].site.push); }
  get ctx() { return { powersat: this.powersat }; }
  get regras() { return { fabricas: this.fabricas, colonias: this.colonias, powersat: this.powersat, zonaMax: this.cen.zonaMax, tanques: no => this.aqui(no).reduce((a, k) => a + this.p[k].ft, 0) }; }
  /** Nomes dos stacks que existem neste espaço. */
  aqui(no) { return Object.keys(this.p).filter(k => this.p[k]?.no === no); }
  massa(s) { return s.cartas.reduce((a, c) => a + this.face(c).massa, 0) + s.ft + (s.iso || 0); }
  secoDe(s) { return Math.max(1, this.massa(s)) * U; }
  get seco() { const f = this.tq; return f ? this.secoDe(f) : U; }
  get no() { return this.naveP?.no ?? this.M.leo; }
  get passosTanque() { return this.tq ? passos(this.tq.wet, this.seco) : 0; }
  crewEm() { for (const k in this.p) if (this.p[k]?.cartas.some(c => c.id === this.crew.id)) return k; return null; }
  get gloriaNaCrew() { const k = this.crewEm(); return k ? this.p[k].cartas.find(c => c.id === this.crew.id).gloria : undefined; }
  /** Cartas com triângulo de thrust no foguete, com e sem afterburn. */
  motores(s = this.tq) { return !s ? [] : s.cartas.flatMap(c => { const f = this.face(c); return !f.tri ? [] : [0, 1].filter(ab => !ab || f.tri.ab).map(ab => ({ id: c.id, nome: f.nome, tri: f.tri, vela: f.vela, ab, humano: f.humano })); }); }
  get ligavel() { const f = this.tq; return f && { no: f.no, wet: f.wet, seco: this.seco, cor: f.cor }; }
  ligado(m = this.motor) { const l = this.motores(), x = m && (l.find(y => mesmoMotor(y, m)) ?? l.find(y => y.id === m.id && y.ab === m.ab)); return x ? liga(this.M, this.ligavel, x, this.ctx) : null; }
  preco(esp) { const n = [...this.fabricas.keys()].filter(x => this.M.nos[x].site.tipo === esp).length; return [10, 8, 5][n] ?? 4; }
  /** Hydration de um site, contando o que as cartas mudam. */
  agua(no) { const s = this.M.nos[no].site; return s.atm && /erostat/.test(s.nome) && Object.values(this.p).some(x => x && this.tem(x, 'scoop') && (x.no === no || this.vizinhos(x.no).includes(no))) ? Math.max(2, s.agua) : s.agua; }
  tem(s, hab) { return s.cartas.some(c => this.face(c).hab === hab); }
  temAqui(no, hab) { return this.aqui(no).some(k => this.tem(this.p[k], hab)); }
  isru(c, no) { const p = this.face(c).plat; return p ? Math.max(0, p.isru - (this.temAqui(no, 'divining') ? 1 : 0)) : null; }
  /** Sites ao lado, para o raygun: caveiras e lander burns não contam como espaço. */
  vizinhos(no) {
    const vis = new Set([no]), out = [], f = [no]; while (f.length) { const x = f.pop(); for (const v of this.M.viz[x]) { const d = this.M.nos[v.para]; if (vis.has(v.para)) continue; vis.add(v.para); if (d.pouso || d.perigo === 'crash') f.push(v.para); else out.push(v.para); } } return out;
  }

  // ---------- o jogo ----------
  * jogo() {
    this.diz(`${this.cen.nome}. ${this.crew[this.crew.lado].nome} em LEO, com ${aquas(this.aquas)}.`, { k: 'comeco' });
    for (;;) {
      this.ano++; this.moveu = this.operou = false; this.mov = null; this.usos = new Set(); this.trilha = this.p.foguete ? [this.no] : []; this.diz(`Ano ${this.ano}`, { k: 'turno', turno: this.ano });
      yield* this.umTurno(); this.parada = this.p.foguete?.no; if (yield* this.viraAno()) break;
    }
    this.acaba();
  }
  * viraAno() { return this.acabou(); }
  /** O relógio do Sol avança; diz se o jogo acabou. */
  acabou() {
    const c = this.cen; if (this.ano % 12 === 0 && this.discos) { this.discos--; this.diz(`O relógio completou 12 anos: sai um Seniority Disk. ${this.discos ? `Restam ${this.discos}.` : `Era o último. A partir de agora, no fim de cada ano, o dado 1 encerra o jogo; no ano ${c.max}, ele acaba de qualquer jeito.`}`, { k: 'disco' }); }
    if (this.config.cenario === 'marte' && this.feitos.pouso && this.feitos.fabrica && this.feitos.venda && !this.glorias.has(3)) { this.diz('Você cumpriu os três feitos de Marte e pegou a glória: o jogo termina (iiD1).', { k: 'disco' }); return true; }
    if (this.ano >= c.max) { this.diz(`Fim do ano ${c.max}: o jogo termina.`, { k: 'disco' }); return true; }
    if (this.ano > c.fixo) { const d = this.d6('o dado do fim do jogo'); this.diz(`Dado do fim: saiu ${d}. ${d === 1 ? 'O jogo termina agora.' : 'O jogo continua: só o 1 encerra.'}`, { k: 'disco', dado: d }); return d === 1; }
    return false;
  }
  /** O que acontece no começo do ano, antes da primeira escolha. */
  * abreAno() {}
  * umTurno() {
    yield* this.abreAno(); for (;;) {
      this.antes(); yield* this.arruma(); const nao = [], ops = [...(this.naveMoveu ? [] : this.saidas(nao)), ...this.operacoes(nao), ...this.livres(nao), { k: 'fim', texto: 'Encerrar o ano', passa: true }];
      const r = yield* this.escolhe(`Ano ${this.ano}`, ops, { sempre: true, k: 'turno', nao });
      if (r.k === 'fim') return; if (r.k === 'passo') { yield* this.move(r); this.fimDoMove(); this.tickerTape(); } else if (this['op_' + r.k]) yield* this.executa(r); else if (r.k === 'desancorar') yield* this.livreComEscolha(r); else this['faz_' + r.k](r);
    }
  }

  // ---------- movimento (H) ----------
  /** O movimento em curso ou, antes dele, como ele começaria com o motor ligado. */
  estado() { const n = this.mov?.n ?? this.ligadoNave(); return n && !n.motivo ? { n, e: this.mov?.e ?? sai(this.no, n) } : null; }
  travaMovimento() {
    const f = this.tq; if (!f) return ['Você ainda não tem um foguete. Ponha ao menos uma carta com triângulo de thrust no stack Foguete.', 'E5']; const ms = this.motores(); if (!ms.length) return ['Nenhuma carta do foguete tem triângulo de thrust.', 'H2'];
    if (ms.every(m => m.motivo)) return [ms[0].motivo, 'J3'];
    if (this.seco > 23 * U) return [`A Dry Mass (${escreve(this.seco)}) passa do limite de 23.`, 'F2a']; if (f.wet > MAX_WET) return ['A Wet Mass passa do limite de 32.', 'F3a']; return null;
  }
  saidas(nao) {
    const t = !this.mov && this.travaMovimento(); if (t) { nao.push({ k: 'passo', texto: `Mover ${this.naveNome}`, motivo: t[0], regra: t[1] }); return []; }
    const s = this.estado(); if (!s) return []; const l = [];
    for (const v of this.M.viz[s.e.no]) { const a = avalia(this.M, s.n, s.e, v, this.regras), o = { k: 'passo', para: v.para, rota: v.rota, texto: this.nome(v.para) }; if (a.pode) l.push({ ...o, custo: a.custo.total }); else nao.push({ ...o, motivo: a.motivo, regra: a.regra, cod: a.cod }); }
    return l;
  }
  * move(r) {
    const s = this.estado(); this.mov = s; if (!s.n.frete) this.naveP.wet = s.n.wet; this.diz(`${s.n.frete ? 'Move' : 'Liga'} ${s.n.m.nome}${s.n.ab ? ' com afterburn' : ''}: net thrust ${s.n.net}.`, { k: 'motor' }); if (!(yield* this.ligou())) return;
    for (;;) {
      if (r.k === 'parar') { this.diz(`Parou em ${this.nome(this.no)}.`, { k: 'parou' }); break; }
      if (!this.naveP || (yield* this.passo(r))) break; const nao = [], ops = this.saidas(nao); if (!this.M.nos[this.no].pouso) ops.push({ k: 'parar', texto: 'Parar aqui', passa: true });
      r = yield* this.escolhe('Para onde, agora?', ops, { sempre: true, k: 'mover', nao });
    }
    if (this.naveP && this.mov) { if (!this.mov.n.frete) this.naveP.wet = wetDe(this.mov.n, this.mov.e); if (this.mov.e.f % 1 > 1e-6) this.diz(`Fim do movimento: o combustível gasto (${num(this.mov.e.f)}) arredonda para cima (H5b).`, { k: 'agua' }); this.parou(); }
  }
  /** Um espaço. Devolve true se o movimento acabou. */
  * passo(r) {
    const { n, e } = this.mov, v = this.M.saida(e.no, r.rota), d = this.M.nos[v.para], de = this.M.nos[e.no], a = avalia(this.M, n, e, v, this.regras), nome = this.nome(v.para), x = [], f = this.naveP;
    if (a.metodo === 'aviao') { let q = a.agua; for (const k of this.aqui(e.no)) { const t = Math.min(q, this.p[k].ft); this.p[k].ft -= t; q -= t; if (k !== this.nave) this.limpa(k); } x.push(`decolou no avião de acetileno da fábrica, por ${tanques(a.agua)} do site (H6c)`); }
    if (a.metodo === 'aviao' || (a.metodo === 'fabrica' && de.site && e.entrou == null)) { if (a.metodo === 'fabrica') x.push('decolou com a ajuda da fábrica (H6c)'); if (!this.seguro(e.no) && !(yield* this.perigo(`a ajuda da fábrica em ${this.nome(e.no)}`))) return true; }
    this.mov = { n, e: anda(this.M, n, e, v, a) }; const s = this.mov.e, ignora = a.metodo === 'fabrica' && de.site && e.entrou == null;
    if (a.usaPivo) x.push('virou num Hohmann com o Bonus Pivot, de graça'); if (a.custo.pivo) x.push('virou num Hohmann (2 burns)'); if (a.custo.entra) x.push(d.pouso === .5 ? 'meio lander burn (1 burn, metade do combustível)' : d.pouso ? 'lander burn (1 burn)' : 'entrou num espaço de burn (1 burn)'); if (a.doBonus) x.push(a.doBonus === a.custo.total ? 'pago com bônus' : `${a.doBonus} pago com bônus`); if (a.comb) x.push(`gastou ${plural(a.comb, 'passo', 'passos')} de combustível`); if (!x.length) x.push('de graça');
    f.no = s.no; if (!n.frete) f.wet = wetDe(n, s); this.trilha.push(s.no); this.diz(`${nome}: ${x.join('; ')}.`, { k: 'passo', no: s.no }); this.passou(e.no, s.no);
    if (a.livre) this.ignorou(s.no, nome);
    else if (d.perigo === 'aerobrake' && a.paraquedas) this.diz('O paraquedas magnético protege o foguete: sem dado.', { k: 'perigo' });
    else if (d.perigo && !ignora) {
      if (d.perigo === 'aerobrake') { const velas = f.cartas.filter(c => this.face(c).vela); for (const c of velas) { this.volta(this.nave, c); this.diz(`${this.face(c).nome} queima ao entrar no aerobrake e volta para a mão (H6b).`, { k: 'dano' }); } if (velas.length && !f.cartas.length && !f.ft && !f.iso) { this.p[this.nave] = null; return true; } }
      if (!(yield* this.perigo(`${d.perigo === 'aerobrake' ? 'o aerobrake' : 'a caveira'} em ${nome}`))) return true;
    }
    if (!(yield* this.chegada(d, a))) return true;
    const b = a.fly; if (b > 0) this.diz(`${nome}: +${b} bonus ${b === 1 ? 'burn' : 'burns'}, só neste turno (${d.flyby ? 'H8' : 'H8f'}).`, { k: 'bonus' });
    if (d.site) {
      if (a.metodo === 'fabrica' && !this.seguro(s.no) && !(yield* this.perigo(`a ajuda da fábrica em ${nome}`))) return true;
      this.diz(`Pousou em ${nome}. Pousar encerra o movimento (H6).`, { k: 'pouso' }); if (this.config.cenario === 'marte' && MAR(d.site.nome)) this.feito('pouso', 'pousar um foguete em Marte'); return true;
    }
    return false;
  }
  seguro(no) { return this.colonias.has(no) || this.powersat; }
  feito(k, t) { if (this.config.cenario !== 'marte' || this.feitos[k]) return; this.feitos[k] = true; this.diz(`Primeiro a ${t}: +1 VP (iiD1).`, { k: 'cumpriu' }); }
  /** FINAO ou dado (H7). Devolve se a nave sobreviveu. */
  * perigo(oque) {
    const r = yield* this.escolhe(`Perigo: ${oque}`, [{ k: 'rolar', texto: 'Rolar 1 dado', v: 0 }, ...this.formasFinao(), ...this.outrasSaidas()], { k: 'perigo', sempre: true, oque });
    if (r.v === 2) return this.usaSaida(oque); if (r.v) { this.diz(`FINAO: pagou ${this.pagaFinao(r)} e passou sem dado (H7e).`, { k: 'perigo' }); return true; }
    const d = this.d6('um dado de perigo'); this.rolouPerigo = true; if (d !== 1) { this.diz(`Perigo, ${oque}: saiu ${d}. Passou: só o 1 destrói a nave.`, { k: 'perigo', dado: d }); return true; }
    if (yield* this.salva(oque)) return true; this.diz(`Perigo, ${oque}: saiu 1. ${this.nave === 'foguete' ? 'O foguete se perde: as cartas voltam para a sua mão, e os tanques somem' : `Você perde ${this.naveNome}`} (H7).`, { k: 'dano', dado: d }); this.perdeNave(); this.mov = null; return false;
  }
  /** Os jeitos de pagar o FINAO agora. */
  formasFinao() { return this.aquas >= this.finao ? [{ k: 'finao', texto: `Pagar FINAO: ${aquas(this.finao)}`, v: 1 }] : []; }
  /** Paga o FINAO e diz o que foi pago. */
  pagaFinao() { const n = this.finao; this.p.leo.ft -= n; return aquas(n); }
  /** Uma segunda chance depois do 1 no dado. */
  * salva() { return false; }
  /** Outros jeitos de passar por um perigo sem dado. */
  outrasSaidas() { return []; }
  /** A nave acabou de ir de um espaço a outro. */
  passou() {}
  /** Entrou num perigo que uma habilidade deixa ignorar. */
  ignorou() {}
  /** Quanto o ISRU melhora só para prospectar este site. */
  descProsp() { return 0; }
  /** Desfaz um stack à força: cartas para a mão, Crew para LEO, tanques somem. */
  desmancha(k) { const s = this.p[k]; for (const c of [...s.cartas]) this.volta(k, c); if (k !== 'leo') this.p[k] = null; }
  volta(k, c) {
    this.tira(k, c.id); if (c.id !== this.crew.id) { this.mao.push(c.id); return; }
    if (c.gloria !== undefined) { this.guardadas.push({ zona: c.gloria, vp: 1 }); this.diz(`A glória de ${ZONAS[c.gloria]} fica com você, mas só pelo lado de 1 VP (Lb).`, { k: 'gloria' }); } this.p.leo.cartas.push({ id: c.id, lado: c.lado }); this.diz(`A Crew volta ${this.emCasa(this.p.leo.no) && this.casas.length > 1 ? 'ao Home Bernal' : 'a LEO'}.`, { k: 'crew' });
  }
  /** Chegar a LEO com uma glória vira o lado mais valioso (La). */
  tickerTape() { for (const k of this.casas.flatMap(n => this.aqui(n))) for (const c of this.p[k].cartas) if (c.gloria !== undefined) { const vp = this.dados.rfg.glorias[c.gloria]; this.guardadas.push({ zona: c.gloria, vp }); this.diz(`Desfile em Nova York! A glória de ${ZONAS[c.gloria]} chegou a ${this.emCasa(this.M.leo) && this.casas.length > 1 ? 'casa' : 'LEO'}: vale ${vp} VP (La).`, { k: 'cumpriu' }); delete c.gloria; } }

  // ---------- massa e stacks (E, F, G) ----------
  /** Muda a carga do foguete mantendo o combustível: as duas fichas andam pela linha vermelha (F2b). */
  ajusta(faz) {
    const l = Object.values(this.p).filter(s => s?.wet !== undefined).map(f => [f, this.secoDe(f)]); faz();
    for (const [f, antes] of l) { if (f.wet === undefined || !Object.values(this.p).includes(f)) continue; const seco = this.secoDe(f), d = (seco - antes) / U; f.wet = d >= 0 ? abastece(f.wet, d).wet + Math.max(0, d - abastece(f.wet, d).postos) * U : alivia(f.wet, -d) ?? seco; if (f.wet < seco) f.wet = seco; }
  }
  /** Um stack com tanque acabou de nascer: o tanque começa vazio. */
  zera(k) { const s = this.p[k]; if (s?.wet !== undefined) s.wet = this.secoDe(s); }
  ondeEsta(id) { return Object.keys(this.p).find(k => this.p[k]?.cartas.some(c => c.id === id)); }
  tira(k, id) { this.ajusta(() => { const s = this.p[k]; s.cartas.splice(s.cartas.findIndex(c => c.id === id), 1); }); }
  limpa(k) { const s = this.p[k]; if (k !== 'leo' && s && !s.cartas.length && !s.ft && !s.iso) { if (s.wet !== undefined && passos(s.wet, this.secoDe(s))) this.diz('O combustível que restava se perde com o foguete.', { k: 'agua' }); this.p[k] = null; } }
  cria(k, no) { this.p[k] ??= k === 'foguete' || k.startsWith('bernal') ? { no, cartas: [], ft: 0, wet: U, cor: 'agua' } : { no, cartas: [], ft: 0 }; return this.p[k]; }
  /** Para onde algo que está em `no` pode ir: stacks que já estão aqui e vagas livres. */
  destinos(no, menos) { return ['leo', 'foguete', 'posto1', 'posto2'].filter((k, i, l) => k !== menos && (this.p[k] ? this.p[k].no === no : k !== 'leo' && !(k === 'posto2' && !this.p.posto1 && l.includes('posto1') && menos !== 'posto1'))); }
  livres(nao) {
    const l = [], M = this.M, f = this.tq, tk = this.tanque;
    for (const k in this.p) {
      const s = this.p[k]; if (!s) continue; const ds = this.destinos(s.no, k);
      for (const c of s.cartas) if (this.podeSair(k, c)) for (const d of ds) if (this.cabe(d, this.face(c).massa, s.no, c)) l.push({ k: 'carta', id: c.id, de: k, para: d, risco: !!(s.glitch || this.p[d]?.glitch), texto: `${this.face(c).nome}: ${this.pil(k)} → ${this.pil(d)}` });
      for (const [q, iso, nome] of [[s.ft, undefined, tanques], [s.iso || 0, true, n => `${tanques(n)} de isótopo`]]) if (q) { const x = iso ? { iso } : {}; for (const d of ds) for (let n = 1; n <= q && this.cabe(d, n, s.no); n++) l.push({ k: 'ft', de: k, para: d, n, ...x, texto: `${nome(n)}: ${this.pil(k)} → ${this.pil(d)}` }); if (f && f.no === s.no) for (let n = 1, m = Math.min(q, k === tk ? q : Math.floor((MAX_WET - f.wet) / U)); n <= m; n++) l.push({ k: 'encher', de: k, n, ...x, texto: `Abastecer: ${nome(n)} de ${this.pil(k)}` }); }
      for (const c of s.cartas) if (c.id !== this.crew.id && this.podeSair(k, c, true)) l.push({ k: 'decom', de: k, id: c.id, texto: `Decommission: ${this.face(c).nome} volta para a mão` });
    }
    if (f) {
      const ps = this.passosTanque; for (let n = 1; n <= ps; n++) l.push({ k: 'alijar', n, texto: `Alijar ${plural(n, 'passo', 'passos')} de combustível` });
      if (f.cor !== 'terra') for (let n = 1; ; n++) { const w = alivia(f.wet, n); if (w === null || w < this.seco) break; for (const d of [tk, ...this.destinos(f.no, tk)]) if (this.cabe(d, n, f.no)) l.push({ k: 'esvaziar', para: d, n, ...(f.cor === 'iso' ? { iso: true } : {}), texto: `${tanques(n)}${f.cor === 'iso' ? ' de isótopo' : ''} do tanque → ${this.pil(d)}` }); }
      if (tk === 'foguete') for (const d of ['posto1', 'posto2']) if (this.p[d]) l.push({ k: 'trocar', com: d, texto: `Trocar o Foguete com o ${this.pil(d)}` });
      for (const c of f.cartas) if (c.id !== this.crew.id && (f.cartas.length > 1 || f.ft || f.iso) && this.face(c).massa > 0 && this.seco > U) l.push({ k: 'fogg', id: c.id, texto: `Moer ${this.face(c).nome} como combustível de terra` });
      const m = this.motores().find(x => x.tri.cor === 'terra' && !x.motivo), lugar = this.temTerra(f), lua = this.temPriv('mooncable') && this.emCasa(f.no);
      if (m && f.wet < MAX_WET && !this.tqMoveu && (lugar || lua)) { const crew = this.motores().filter(x => x.tri.cor === 'terra').every(x => x.humano), lim = lugar && !crew ? 31 : crew ? 1 : 7; if ((lugar && !crew) || !this.usos.has('terra')) for (let n = 1; n <= Math.min(lim, Math.floor((MAX_WET - f.wet) / U)); n++) l.push({ k: 'terra', n, texto: `Encher com terra: ${tanques(n)}` }); }
      if (!this.tqMoveu) for (const m2 of this.motores()) if (!m2.motivo) l.push({ k: 'motor', id: m2.id, ab: m2.ab, km: m2.k, texto: `Ligar ${m2.nome}${m2.nomes?.length ? ` com ${m2.nomes.join(', ')}` : ''}${m2.ab ? ' e afterburn' : ''}` });
      this.maisLivres?.(l);
    }
    for (const id of this.mao) l.push({ k: 'descartar', id, texto: `Descartar ${this.carta.get(id).f.nome}` });
    const ck = this.crewEm(), cs = this.p[ck], cn = cs.no, site = M.nos[cn].site, crew = cs.cartas.find(c => c.id === this.crew.id);
    if (site) {
      const z = M.nos[cn].z; if (this.glorias.has(z) && crew.gloria === undefined) l.push({ k: 'gloria', zona: z, texto: `Pegar a glória de ${ZONAS[z]}` }); else if (this.cen.glorias.includes(z)) nao.push({ k: 'gloria', texto: `Pegar a glória de ${ZONAS[z]}`, motivo: crew.gloria !== undefined ? 'A Crew já leva uma glória, e só carrega 1 por vez.' : 'A glória desta zona já foi pega.', regra: 'G5a' });
      if (this.fabricas.has(cn)) { if (!this.colonias.has(cn)) l.push({ k: 'colonia', no: cn, texto: `Fundar uma colônia em ${this.nome(cn)}` }); } else nao.push({ k: 'colonia', texto: 'Fundar uma colônia', motivo: 'A colônia nasce em cima de uma fábrica sua, e aqui não há fábrica.', regra: 'G3' });
      if (!this.usos.has('buggy') && [...cs.cartas, ...this.aqui(cn).flatMap(k => this.p[k].cartas)].some(c => this.face(c).plat?.k.includes('buggy'))) for (const par of M.buggy) if (par.includes(cn)) { const d = par.find(x => x !== cn); l.push({ k: 'buggy', para: d, texto: `Levar a Crew de buggy até ${this.nome(d)}` }); }
    }
    if (this.temPriv('felonious') && !this.emCasa(cn) && !this.usos.has('crime')) l.push({ k: 'crime', texto: `Trazer a Crew de volta ${this.casas.length > 1 ? 'ao Home Bernal' : 'a LEO'} (Felonious)` });
    return l;
  }
  faz_motor(r) { this.motor = { id: r.id, ab: r.ab, k: r.km }; }
  faz_carta(r) { const s = this.p[r.de], c = s.cartas.find(x => x.id === r.id), novo = !this.p[r.para]; this.tira(r.de, r.id); this.cria(r.para, r.no ?? s.no); this.ajusta(() => this.p[r.para].cartas.push(c)); if (novo) this.zera(r.para); this.limpa(r.de); this.ligaSozinho(); this.diz(`${this.face(c).nome}: ${this.pil(r.de)} → ${this.pil(r.para)}${novo ? ' (stack novo)' : ''}.`, { k: 'carga' }); this.tickerTape(); }
  /** Deixa ligado o motor que sobrar, para quem joga não ter de escolher quando só há um. */
  ligaSozinho() { const l = this.motores(); if (!l.some(m => mesmoMotor(m, this.motor) && !m.motivo)) { const m = l.find(x => !x.motivo) ?? l[0]; this.motor = m ? { id: m.id, ab: m.ab, k: m.k } : null; } }
  faz_ft(r) { const s = this.p[r.de], no = r.no ?? s.no, novo = !this.p[r.para], q = r.iso ? 'iso' : 'ft'; this.ajusta(() => { s[q] -= r.n; }); this.cria(r.para, no); this.ajusta(() => { this.p[r.para][q] = (this.p[r.para][q] || 0) + r.n; }); if (novo) this.zera(r.para); this.limpa(r.de); this.diz(`${tanques(r.n)}${r.iso ? ' de isótopo' : ''}: ${this.pil(r.de)} → ${this.pil(r.para)}.`, { k: 'carga' }); }
  /** A cor do tanque depois de pôr um combustível. Devolve o aviso da mistura, se houve. */
  mistura(cor, f = this.tq) { const velha = f.cor; if (!passos(f.wet, this.secoDe(f)) || velha === cor) { f.cor = cor; return ''; } f.cor = GRAU[Math.min(GRAU.indexOf(velha), GRAU.indexOf(cor))]; return velha === 'terra' ? ' Misturada com terra, a água também vira terra (F4d).' : ` Misturado, o tanque inteiro virou ${CORES_COMB[f.cor]} (F4d).`; }
  faz_encher(r) { const f = this.tq, s = this.p[r.de], misto = this.mistura(r.iso ? 'iso' : 'agua'); const pega = () => { s[r.iso ? 'iso' : 'ft'] -= r.n; }; if (s !== f) { this.ajusta(pega); f.wet = abastece(f.wet, r.n).wet; } else pega(); this.limpa(r.de); this.diz(`Abasteceu ${tanques(r.n)}${r.iso ? ' de isótopo' : ''}${r.de === 'leo' ? ` (${aquas(r.n)})` : ''}: Wet Mass ${escreve(f.wet)}, ${plural(this.passosTanque, 'passo', 'passos')} de combustível.${misto}`, { k: 'agua' }); }
  faz_esvaziar(r) { const f = this.tq, q = r.iso ? 'iso' : 'ft'; r = { ...r, novo: !this.p[r.para] }; const s = r.para === this.tanque ? f : this.cria(r.para, f.no); const poe = () => { s[q] = (s[q] || 0) + r.n; }; if (s !== f) { f.wet = alivia(f.wet, r.n); this.ajusta(poe); if (r.novo) this.zera(r.para); } else poe(); this.diz(`${tanques(r.n)}${r.iso ? ' de isótopo' : ''} do tanque ${this.tanque === 'foguete' ? 'do foguete' : `da ${this.pil(this.tanque)}`} → ${this.pil(r.para)}.`, { k: 'agua' }); }
  faz_alijar(r) { const f = this.tq; f.wet = gasta(f.wet, this.seco, r.n); this.diz(`Alijou ${plural(r.n, 'passo', 'passos')}: Wet Mass ${escreve(f.wet)}.`, { k: 'agua' }); }
  faz_terra(r) { const f = this.tq, misto = f.cor !== 'terra' && this.passosTanque > 0 && f.cor; f.wet = abastece(f.wet, r.n).wet; f.cor = 'terra'; this.usos.add('terra'); this.diz(`Encheu ${tanques(r.n)} de terra, de graça (G1c). Wet Mass ${escreve(f.wet)}.${misto ? ` ${misto === 'iso' ? 'O isótopo' : 'A água'} do tanque virou terra (F4d).` : ''}`, { k: 'agua' }); }
  faz_fogg(r) { const f = this.tq, w = f.wet, c = f.cartas.find(x => x.id === r.id); this.tira(this.tanque, r.id); this.mao.push(r.id); f.wet = w; f.cor = 'terra'; this.ligaSozinho(); this.diz(`${this.face(c).nome} foi moída e virou combustível de terra (G2c). A carta volta para a mão.`, { k: 'agua' }); }
  faz_trocar(r) { const f = this.p.foguete, o = this.p[r.com]; if (passos(f.wet, this.seco)) this.diz('O combustível do tanque se perde na troca (G1e).', { k: 'agua' }); this.p.foguete = { no: o.no, cartas: o.cartas, ft: o.ft, ...(o.iso ? { iso: o.iso } : {}), cor: 'agua', wet: U, ...(o.glitch ? { glitch: true } : {}) }; this.p.foguete.wet = this.seco; this.p[r.com] = { no: f.no, cartas: f.cartas, ft: f.ft, ...(f.iso ? { iso: f.iso } : {}), ...(f.glitch ? { glitch: true } : {}) }; this.ligaSozinho(); this.diz(`Foguete e ${this.pil(r.com)} trocaram de lugar.`, { k: 'carga' }); }
  faz_decom(r) { const c = this.p[r.de].cartas.find(x => x.id === r.id); this.volta(r.de, c); this.limpa(r.de); this.ligaSozinho(); this.diz(`${this.face(c).nome} voltou para a mão (E7).`, { k: 'carga' }); }
  faz_descartar(r) { this.mao.splice(this.mao.indexOf(r.id), 1); const c = this.carta.get(r.id); this.devolve(r.id); this.diz(`${c.f.nome} foi para o fundo do baralho (G6).`, { k: 'carga' }); }
  faz_gloria(r) { const c = this.p[this.crewEm()].cartas.find(x => x.id === this.crew.id); c.gloria = r.zona; this.glorias.delete(r.zona); this.diz(`A Crew pegou a glória de ${ZONAS[r.zona]}: 1 VP aqui, ${this.dados.rfg.glorias[r.zona]} VP se voltar a LEO (G5).`, { k: 'cumpriu' }); }
  faz_colonia(r) { const k = this.crewEm(), c = this.p[k].cartas.find(x => x.id === this.crew.id), s = this.M.nos[r.no].site; this.colonias.add(r.no); this.volta(k, c); this.limpa(k); this.ligaSozinho(); this.diz(`Colônia em ${s.nome}: +${1 + (s.sub ? 2 : 0) + (s.bio ? 1 : 0)} VP. A Crew ficou morando lá; outra espera em LEO (G3).`, { k: 'cumpriu' }); }
  faz_buggy(r) { const k = this.crewEm(), c = this.p[k].cartas.find(x => x.id === this.crew.id), d = ['posto1', 'posto2'].find(x => this.p[x]?.no === r.para) ?? ['posto1', 'posto2'].find(x => !this.p[x] || (x === k && this.p[x].cartas.length === 1 && !this.p[x].ft)); if (!d) { this.diz('Não há posto livre para receber a Crew.', { k: 'carga' }); return; } this.usos.add('buggy'); this.tira(k, c.id); this.limpa(k); this.cria(d, r.para).cartas.push(c); this.ligaSozinho(); this.diz(`A Crew foi de buggy até ${this.nome(r.para)} (H9b).`, { k: 'carga' }); }
  faz_crime() { const k = this.crewEm(), c = this.p[k].cartas.find(x => x.id === this.crew.id); this.usos.add('crime'); this.volta(k, c); this.limpa(k); this.ligaSozinho(); }

  // ---------- operações (I) ----------
  operacoes(nao) {
    const l = [], M = this.M, ja = this.operou, op = (pode, o, motivo, regra) => pode && !ja ? l.push(o) : nao.push({ ...o, motivo: ja ? JA : motivo, regra: ja ? 'D1b' : regra });
    op(true, { k: 'renda', texto: 'Income: receber 1 Aqua' });
    for (const t of this.tipos) { const topo = this.baralhos[t][0], q = this.pesquisa(t), cheia = this.mao.length >= 4 && !this.temPriv('skunkworks'); op(topo && !cheia && !q.motivo, { k: 'pesquisar', tipo: t, id: topo, ids: q.ids, custo: q.custo, texto: `Research: ${topo ? this.carta.get(topo).f.nome : 'baralho vazio'}${q.ids.length > 1 ? ` e mais ${q.ids.length - 1}` : ''}${q.custo ? `, por ${aquas(q.custo)}` : ''}` }, topo ? !cheia ? q.motivo : `Com ${this.mao.length} cartas na mão, você não pode abrir leilão. O limite é ter no máximo 3 antes de pesquisar: venda, lance ou descarte uma.` : 'Não há mais cartas deste tipo no baralho.', 'I2a'); }
    const pretas = this.vendaveis().filter(c => c.lado === 'v' && c.id !== this.crew.id && this.carta.get(c.id).esp !== 'any'); for (const id of this.mao) op(true, { k: 'vender', id, v: 3, texto: `Free Market: vender ${this.carta.get(id).f.nome} por 3 Aquas` });
    for (const c of pretas) { const x = this.carta.get(c.id); op(true, { k: 'vender', id: c.id, leo: true, v: this.preco(x.esp), texto: `Free Market: vender ${x.v.nome} por ${this.preco(x.esp)} Aquas` }); } if (!this.mao.length && !pretas.length) op(false, { k: 'vender', texto: 'Free Market: vender uma carta' }, 'Você não tem carta na mão nem carta preta em LEO.', 'I3');
    const lanca = this.lancaveis(), leves = lanca.filter(id => this.carta.get(id).f.massa <= this.aquas); op(leves.length, { k: 'boost', texto: 'Boost: lançar cartas da mão para LEO' }, lanca.length ? `O lançamento custa 1 Aqua por ponto de massa. A carta mais leve da mão pesa ${Math.min(...lanca.map(id => this.carta.get(id).f.massa))}, e você tem ${aquas(this.aquas)}.` : this.mao.length ? 'As cartas da sua mão não têm lado branco: só nascem no espaço, por ET Production.' : 'Você não tem cartas na mão.', 'I4');
    const sites = [...new Set(Object.values(this.p).filter(s => s && M.nos[s.no].site).map(s => s.no))];
    for (const no of sites) this.opsDoSite(no, op); this.raios(op, sites); if (!sites.length) { const t = 'Nenhum stack seu está num site. Os sites são os hexágonos pretos do mapa.'; op(false, { k: 'isru', texto: 'ISRU Refuel' }, t, 'I5a'); if (!l.some(o => o.k === 'prospectar')) op(false, { k: 'prospectar', texto: 'Prospect' }, t, 'I6'); op(false, { k: 'industrializar', texto: 'Industrialize' }, t, 'I7'); }
    for (const no of this.fabricas.keys()) { const s = M.nos[no].site, q7 = this.rende(7, this.colhe(no), no); op(this.lugares(no, q7).length, { k: 'refino', no, n: q7, texto: `Factory Refuel em ${s.nome}: ${tanques(q7)}` }, 'Não há stack aqui nem vaga para um posto novo.', 'I5b'); for (const id of this.mao) { const c = this.carta.get(id); if (this.produzAqui(c, s)) op(this.lugares(no, c.v.massa, c).length, { k: 'produzir', id, no, texto: `ET Production: ${c.v.nome} em ${s.nome}` }, 'Não há stack aqui nem vaga para um posto novo.', 'I8'); } if (!this.mao.some(id => this.produzAqui(this.carta.get(id), s))) op(false, { k: 'produzir', no, texto: `ET Production em ${s.nome}` }, `Esta fábrica só produz cartas de tipo ${s.tipo}, e você não tem nenhuma na mão.`, 'I8a'); this.entregas(no, op); }
    const f = this.p.foguete, n = f && M.nos[f.no].perigo === 'aerobrake' && this.ligado(); if (n && this.sugaAr(f)) { const q = Math.floor(5 - n.consumo); op(!n.motivo && q > 0, { k: 'ar', n: q, texto: `Air-Eater: sugar ${tanques(q)} da atmosfera` }, n.motivo || 'O motor ligado gasta demais: o ganho é 5 menos o consumo dele.', 'I5c'); }
    if (ja) { const v = new Map(nao.filter(o => o.motivo === JA).map(o => [o.k, o])); for (let i = nao.length - 1; i >= 0; i--) if (nao[i].motivo === JA && v.get(nao[i].k) !== nao[i]) nao.splice(i, 1); }
    const gratis = this.industrias().filter(x => this.temAqui(x.no, 'jellybots')); if (ja) l.push(...gratis.map(x => ({ ...x, livre: true, texto: x.texto + ' (ação livre)' })));
    return l;
  }
  /** O foguete sabe sugar a atmosfera? */
  sugaAr(f) { return f.cartas.some(c => this.face(c).pac); }
  platsEm(no) { return this.aqui(no).flatMap(k => this.platsDe(k).map(c => ({ c, k, isru: this.isru(c, no), tipos: this.face(c).plat.k }))).sort((a, b) => a.isru - b.isru); }
  opsDoSite(no, op) {
    const s = this.M.nos[no].site, ag = this.agua(no), ps = this.platsEm(no), m = ps[0], onde = ` em ${s.nome}`;
    const q = m ? this.rende(1 + ag - m.isru, (this.temAqui(no, 'scavenging') ? 2 : 1) * (this.temPriv('dharma') && this.gloriaNaCrew !== undefined && this.aqui(no).includes(this.crewEm()) ? 2 : 1) * this.colhe(no), no) : 0;
    op(q > 0, { k: 'isru', no, n: q, texto: `ISRU Refuel${onde}${q > 0 ? `: ${tanques(q)}` : ''}` }, m ? `O ISRU de ${this.face(m.c).nome} é ${m.isru}, e o site tem ${plural(ag, 'gota', 'gotas')}. O ISRU precisa ser menor ou igual às gotas.` : this.semPlat(no), 'I5a');
    const livre = !this.claims.has(no) && !this.busted.has(no), serve = ps.filter(p => p.isru - this.descProsp(no) <= ag && !(p.tipos.includes('raio'))), raio = ps.filter(p => p.tipos.includes('raio'));
    if (serve.length && livre) { const p = serve.find(x => x.tipos.includes('buggy')) ?? serve[0]; op(true, { k: 'prospectar', no, id: p.c.id, texto: `Prospect${onde} com ${this.face(p.c).nome}` }); }
    else if (!raio.length || !livre) op(false, { k: 'prospectar', no, texto: `Prospect${onde}` }, this.claims.has(no) ? 'O site já é seu.' : this.busted.has(no) ? 'O site está Busted: já foi prospectado sem sucesso, e não há segunda chance.' : m ? `O melhor ISRU aqui é ${m.isru}, e o site tem ${plural(ag, 'gota', 'gotas')}. O ISRU precisa ser menor ou igual às gotas.` : this.semPlat(no), 'I6');
    if (this.busted.has(no) && this.temAqui(no, 'revival')) op(s.tam >= 2, { k: 'reviver', no, texto: `Mine Revival${onde}` }, 'O site precisa ter tamanho 2 ou mais.', 'RF035');
    const ind = this.industrias().filter(x => x.no === no); if (ind.length) for (const x of ind) op(true, x); else { const faz = t => this.aqui(no).flatMap(k => this.p[k].cartas).filter(c => this.carta.get(c.id).tipo === t); op(false, { k: 'industrializar', no, texto: `Industrialize${onde}` }, this.semIndustria?.(no) ?? (this.fabricas.has(no) ? 'Já há uma fábrica aqui.' : this.cubos >= 7 ? 'Suas 7 fábricas já estão no mapa.' : !this.claims.has(no) ? 'Primeiro você precisa de uma Claim neste site: prospecte.' : `Falta aqui ${[!faz('robonaut').length && 'um robonaut', !faz('refinery').length && 'uma refinery'].filter(Boolean).join(' e ')}. A Crew não serve de robonaut.`), 'I7'); }
  }
  /** Raygun: alcança os sites ao lado, mesmo de uma órbita. */
  raios(op, sites) {
    const nos = new Set(Object.values(this.p).filter(Boolean).map(s => s.no)); for (const no of nos) for (const p of this.platsEm(no)) if (p.tipos.includes('raio')) {
      const perto = [no, ...this.vizinhos(no)].filter(x => this.M.nos[x].site && this.M.nos[x].z <= this.cen.zonaMax), alvos = perto.filter(x => !this.claims.has(x) && !this.busted.has(x) && p.isru - this.descProsp(x) <= this.agua(x) && (x === no || !this.M.nos[x].site.atm)); if (!perto.length) continue;
      op(alvos.length, { k: 'prospectar', id: p.c.id, no, raio: true, alvos, texto: `Prospect com o raygun ${this.face(p.c).nome}: ${plural(alvos.length, 'site', 'sites')} ao alcance` }, `Nenhum site aqui ou ao lado serve: o ISRU ${p.isru} precisa ser menor ou igual às gotas, e o site não pode já ter Claim, estar Busted, nem ter atmosfera se for à distância.`, 'I6a');
    }
  }
  industrias() {
    const l = []; for (const no of this.claims) { if (this.fabricas.has(no) || this.cubos >= 7) continue; const cs = this.aqui(no).flatMap(k => this.p[k].cartas.map(c => ({ c, k, t: this.carta.get(c.id).tipo }))), rb = cs.filter(x => x.t === 'robonaut'), rf = cs.filter(x => x.t === 'refinery');
      for (const f of rf) { const semRobo = this.face(f.c).hab === 'arcology' && this.M.nos[no].z <= 2; for (const r of semRobo ? [null] : rb) l.push({ k: 'industrializar', no, robo: r?.c.id ?? null, ref: f.c.id, texto: `Industrialize em ${this.nome(no)}: ${[r && this.face(r.c).nome, this.face(f.c).nome].filter(Boolean).join(' + ')}` }); } } return l;
  }
  entregas(no, op) { const s = this.M.nos[no].site, custo = 2 * Math.abs(this.M.nos[no].z - 2) + (s.tam >= 6 ? 1 : 0); for (const k of this.aqui(no)) for (const c of this.p[k].cartas) op(this.p[k].ft >= custo, { k: 'entregar', de: k, id: c.id, custo, texto: `Delivery: ${this.face(c).nome} de ${s.nome} a LEO por ${tanques(custo)}` }, `A entrega custa ${tanques(custo)} no mesmo stack (2 por zona até a Terra${s.tam >= 6 ? ', +1 por ser de tamanho 6 ou mais' : ''}), e ele tem ${this.p[k].ft}.`, 'I9'); }
  * op_renda() { this.operou = true; this.p.leo.ft++; this.diz(`Income: +1 Aqua. Você tem ${this.aquas}.`, { k: 'dinheiro' }); }
  * op_pesquisar(r) { this.trava('a próxima carta do baralho'); this.operou = true; for (const id of r.ids) { const b = this.baralhos[this.carta.get(id).tipo]; b.splice(b.indexOf(id), 1); this.mao.push(id); } this.p.leo.ft -= r.custo; if (r.lei) { this.diz(`Research: ${r.ids.map(id => this.carta.get(id).f.nome).join(', ')}, ${r.custo ? `por ${aquas(r.custo)}` : 'de graça'}. A lei Subsidized Research paga a primeira carta e um suporte (4G3d).`, { k: 'carta', id: r.id }); return; } if (r.custo) { this.diz(`Research: ${r.ids.map(id => this.carta.get(id).f.nome).join(', ')} por ${aquas(r.custo)}${r.ids.length > 1 ? '. Os suportes que a carta pede vêm junto (I2g)' : ''}.`, { k: 'carta', id: r.id }); return; } const c = this.carta.get(r.id); this.diz(`Research: ${c.f.nome} veio para a mão. Sem rivais no leilão, o lance de 0 vence (I2).`, { k: 'carta', id: r.id }); }
  * op_vender(r) { this.operou = true; const c = this.carta.get(r.id); if (r.leo) { const k = this.ondeEsta(r.id); this.tira(k, r.id); this.limpa(k); this.mao.push(r.id); this.feito('venda', 'vender um produto feito no espaço'); } else { this.mao.splice(this.mao.indexOf(r.id), 1); this.devolve(r.id); } this.p.leo.ft += r.v; this.diz(`Free Market: ${r.leo ? c.v.nome : c.f.nome} por ${aquas(r.v)}.${r.leo ? ' A patente volta para a sua mão (I3b).' : ''} Você tem ${this.aquas}.`, { k: 'dinheiro' }); }
  massaDe(id, peso) { return this.face({ id, lado: 'f', peso }).massa; }
  nomeDe(id, peso) { return this.carta.get(id).f.nome + (peso ? ` (${peso === 'p' ? 'pesado' : 'leve'})` : ''); }
  * op_boost() {
    const vai = [], igual = (a, b) => a.id === b.id && a.peso === b.peso; for (;;) {
      const custo = vai.reduce((a, x) => a + this.massaDe(x.id, x.peso), 0), resto = this.aquas - custo, l = this.lancaveis().flatMap(id => this.formas(id).map(peso => ({ id, peso, m: this.massaDe(id, peso), v: vai.some(x => igual(x, { id, peso })), outro: vai.find(x => x.id === id && x.peso !== peso) }))).map(x => ({ ...x, cabe: x.m <= resto + (x.outro ? this.massaDe(x.id, x.outro.peso) : 0) }));
      const nao = l.filter(x => !x.v && !x.cabe).map(x => ({ k: 'boost', id: x.id, texto: this.nomeDe(x.id, x.peso), motivo: `Pesa ${x.m}, e sobram ${aquas(resto)}.`, regra: 'I4' }));
      const r = yield* this.escolhe('Boost: quais cartas vão para LEO?', [...l.filter(x => x.v || x.cabe).map(x => ({ k: 'boost', id: x.id, peso: x.peso, sim: x.v, texto: `${x.v ? 'Tirar' : 'Pôr'} ${this.nomeDe(x.id, x.peso)}` })), ...(vai.length ? this.rampas(custo, vai) : []), { k: 'desiste', texto: 'Cancelar', passa: true }], { sempre: true, k: 'boost', vai: vai.map(x => x.id), custo, nao });
      if (r.k === 'desiste') return; if (r.k === 'pronto') { const pg = r.custo ?? custo; this.operou = true; this.p.leo.ft -= pg; for (const x of vai) { this.saiDaMao(x.id); this.chegaLancada({ id: x.id, lado: 'f', ...(x.peso ? { peso: x.peso } : {}) }, r.d); } this.diz(`Boost: ${vai.map(x => this.nomeDe(x.id, x.peso)).join(', ')} em ${r.d ? this.pil(r.d) : 'LEO'} por ${aquas(pg)}.`, { k: 'dinheiro' }); if (this.temPriv('launchfees') && !this.boostLivre) { this.p.leo.ft++; this.diz('Launch Fees: +1 Aqua.', { k: 'dinheiro' }); } return; }
      const j = vai.findIndex(x => x.id === r.id); if (j >= 0) vai.splice(j, 1); if (!r.sim) vai.push({ id: r.id, peso: r.peso });
    }
  }
  saiDaMao(id) { this.mao.splice(this.mao.indexOf(id), 1); }
  /** Para onde se pode lançar, e por quanto. */
  rampas(custo) { return [{ k: 'pronto', texto: `Lançar por ${aquas(custo)}`, pri: true }]; }
  chegaLancada(c) { this.p.leo.cartas.push(c); }
  /** Onde guardar os tanques feitos em `no`. */
  * guardaAgua(no, n, oque, iso) {
    const ds = this.lugares(no, n), ls = new Set([no, ...ds.map(x => x.no)]), longe = x => x === no ? {} : { no: x }, em = x => x === no ? '' : `, em ${this.nome(x)}`;
    const l = [...Object.keys(this.p).filter(k => this.p[k]?.wet !== undefined && ls.has(this.p[k].no) && this.p[k].wet < MAX_WET).map(k => ({ k: 'guardar', d: 'tanque', ...(k === 'foguete' ? {} : { t: k }), ...longe(this.p[k].no), texto: `No tanque ${k === 'foguete' ? 'do foguete' : `da ${this.pil(k)}`}, como combustível${em(this.p[k].no)}` })), ...ds.map(({ d, no: x }) => ({ k: 'guardar', d, ...longe(x), texto: `Como carga: ${this.pil(d)}${this.p[d] ? '' : ' (novo)'}${em(x)}` }))];
    const r = yield* this.escolhe(`${tanques(n)}: onde guardar?`, l, { k: 'guardar' }); if (!r) { this.diz('Não havia onde guardar a água.', { k: 'agua' }); return; }
    const f = this.p[r.t ?? 'foguete']; if (r.d === 'tanque') { const a = abastece(f.wet, n); this.mistura(iso ? 'iso' : 'agua', f); f.wet = a.wet; this.diz(`${oque}: +${tanques(a.postos)} no tanque. Wet Mass ${escreve(f.wet)}.`, { k: 'agua' }); } else { const novo = !this.p[r.d]; this.cria(r.d, r.no ?? no); this.ajusta(() => { const q = iso ? 'iso' : 'ft'; this.p[r.d][q] = (this.p[r.d][q] || 0) + n; }); if (novo) this.zera(r.d); this.diz(`${oque}: +${tanques(n)} no ${this.pil(r.d)}.`, { k: 'agua' }); }
  }
  * op_isru(r) { this.operou = true; yield* this.guardaAgua(r.no, r.n, `ISRU Refuel em ${this.nome(r.no)}`); }
  * op_refino(r) { this.operou = true; yield* this.guardaAgua(r.no, r.n, `Factory Refuel em ${this.nome(r.no)}`); }
  * op_ar(r) { const f = this.p.foguete; this.operou = true; if (!this.moveu && this.parada === f.no && !(yield* this.perigo(`continuar no aerobrake em ${this.nome(f.no)}`))) return; const a = abastece(f.wet, r.n); f.wet = a.wet; this.diz(`Air-Eater: +${tanques(a.postos)}, 5 menos o consumo do motor (I5c).`, { k: 'agua' }); }
  * op_prospectar(r) {
    let alvos = [r.no]; if (r.raio) { alvos = r.alvos; if (alvos.length > 1) { alvos = []; for (;;) { const q = yield* this.escolhe('Raygun: quais sites prospectar?', [...r.alvos.map(no => ({ k: 'alvo', no, sim: alvos.includes(no), texto: `${alvos.includes(no) ? 'Tirar' : 'Pôr'} ${this.nome(no)}` })), ...(alvos.length ? [{ k: 'pronto', texto: `Prospectar ${plural(alvos.length, 'site', 'sites')}`, pri: true }] : []), { k: 'desiste', texto: 'Cancelar', passa: true }], { sempre: true, k: 'alvos', alvos: [...alvos] }); if (q.k === 'desiste') return; if (q.k === 'pronto') break; if (q.sim) alvos.splice(alvos.indexOf(q.no), 1); else alvos.push(q.no); } } }
    else { const p = this.face({ id: r.id, lado: this.ladoDe(r.id) }).plat; if (p.k.includes('buggy')) for (const par of this.M.buggy) if (par.includes(r.no)) { const d = par.find(x => x !== r.no); if (!this.claims.has(d) && !this.busted.has(d) && this.isru({ id: r.id, lado: this.ladoDe(r.id) }, r.no) - this.descProsp(d) <= this.agua(d)) alvos.push(d); } }
    this.operou = true; const c = { id: r.id, lado: this.ladoDe(r.id) }, buggy = !r.raio && this.face(c).plat.k.includes('buggy'), res = [];
    for (const no of alvos) { const q = this.chance(no, r.no, r.raio); if (q.certo) { res.push({ no, ok: true }); this.diz(`${this.nome(no)}: tamanho ${q.tam}, sucesso sem precisar de dado.`, { k: 'dado' }); continue; } let d = this.d6('um dado de prospecção'), ok = d - q.desc <= q.tam; this.diz(`${this.nome(no)}: saiu ${d}${q.desc ? ` − ${q.desc}` : ''}. ${ok ? 'Sucesso' : 'Falhou'}: precisa ser ${q.tam} ou menos.`, { k: 'dado', dado: d }); if (!ok && buggy) { d = this.d6('um dado de prospecção'); ok = d - q.desc <= q.tam; this.diz(`O buggy tenta de novo: saiu ${d}. ${ok ? 'Sucesso' : 'Falhou'}.`, { k: 'dado', dado: d }); } res.push({ no, ok, q }); }
    for (const [tem, nome] of [[this.temAqui(r.no, 'rerrola') && !this.usos.has('rerrola'), 'Microprobe'], [r.raio && this.temPriv('blink'), 'Blink Telescope']]) { const f = res.filter(x => !x.ok && (nome !== 'Microprobe' || x.no === r.no)).sort((a, b) => b.q.tam - a.q.tam)[0]; if (!tem || !f) continue; this.usos.add('rerrola'); const d = this.d6('um dado de prospecção'); f.ok = d - f.q.desc <= f.q.tam; this.diz(`${nome}: nova tentativa em ${this.nome(f.no)}, saiu ${d}. ${f.ok ? 'Sucesso' : 'Falhou'}.`, { k: 'dado', dado: d }); }
    for (const x of res) if (x.ok) yield* this.poeClaim(x.no); else { this.busted.add(x.no); this.diz(`${this.nome(x.no)} fica Busted: ninguém prospecta ali de novo (I6).`, { k: 'dano' }); }
  }
  ladoDe(id) { for (const k in this.p) { const c = this.p[k]?.cartas.find(x => x.id === id); if (c) return c.lado; } return 'f'; }
  /** A conta do dado de prospecção, para a tela mostrar antes. */
  chance(no, de, raio) { const s = this.M.nos[no].site; let desc = 0; if (no === de) { if (this.temAqui(de, 'nickel')) desc++; if (s.tipo === 'D' && this.temAqui(de, 'lichen')) desc += 2; if (s.tipo === 'S' && this.temAqui(de, 'thorium')) desc += 3; } if (raio && this.temAqui(de, 'superlens')) desc++; const alvo = Math.min(6, s.tam + desc); return { tam: s.tam, desc, alvo, certo: alvo >= 6, p: alvo / 6 }; }
  * poeClaim(no) {
    if (this.claims.size >= 9) { const l = [...this.claims].filter(x => !this.fabricas.has(x)); const r = yield* this.escolhe('Suas 9 Claims estão no mapa. Qual sai?', l.map(x => ({ k: 'tirar', no: x, texto: this.nome(x) })), { k: 'tirar', sempre: true }); if (!r) return; this.claims.delete(r.no); }
    this.claims.add(no); this.diz(`Claim em ${this.nome(no)}!`, { k: 'cumpriu', no }); if (this.temPriv('taxes')) { this.p.leo.ft++; this.diz('Taxes: +1 Aqua.', { k: 'dinheiro' }); }
  }
  * op_reviver(r) { this.operou = true; this.busted.delete(r.no); yield* this.poeClaim(r.no); }
  * op_industrializar(r) {
    if (!this.temAqui(r.no, 'jellybots')) this.operou = true; const s = this.M.nos[r.no].site, hab = this.face({ id: r.ref, lado: this.ladoDe(r.ref) }).hab;
    for (const id of [r.robo, r.ref, ...(r.sup ?? [])]) if (id) { const k = this.aqui(r.no).find(k => this.p[k].cartas.some(c => c.id === id)); this.volta(k, this.p[k].cartas.find(c => c.id === id)); this.limpa(k); } this.ligaSozinho();
    const antes = this.preco(s.tipo); this.fabricas.set(r.no, this.ano); this.diz(`Fábrica de tipo ${s.tipo} em ${s.nome}! O preço do tipo ${s.tipo} vai de ${antes} para ${this.preco(s.tipo)}. As cartas usadas voltam para a mão (I7).`, { k: 'cumpriu', no: r.no });
    if (MAR(s.nome)) this.feito('fabrica', 'construir uma fábrica em Marte'); if (this.temPriv('taxes')) { this.p.leo.ft++; this.diz('Taxes: +1 Aqua.', { k: 'dinheiro' }); }
    if ((hab === 'girdle' && s.tam >= 8 && !s.atm) || (hab === 'ionosat' && s.atm)) { this.powersatSempre = true; this.diz('Você ganhou o Powersat para sempre: +1 de thrust nos motores com push.', { k: 'cumpriu' }); } else if (s.push) this.diz('Este site tem o ícone push: a fábrica dele dá Powersat (B7a).', { k: 'cumpriu' });
  }
  * op_produzir(r) { const c = this.carta.get(r.id), d = yield* this.escolhe(`${c.v.nome}: em que stack?`, this.lugares(r.no, c.v.massa, c).flatMap(({ d, no }) => this.formas(r.id).map(peso => ({ k: 'guardar', d, peso, ...(no === r.no ? {} : { no }), texto: `${this.pil(d)}${this.p[d] ? '' : ' (novo)'}${peso ? `, lado ${peso === 'p' ? 'pesado' : 'leve'}` : ''}${no === r.no ? '' : `, em ${this.nome(no)}`}` }))), { k: 'guardar' }); this.operou = true; this.mao.splice(this.mao.indexOf(r.id), 1); const novo = !this.p[d.d]; this.cria(d.d, d.no ?? r.no); this.ajusta(() => this.p[d.d].cartas.push({ id: r.id, lado: 'v', ...(d.peso ? { peso: d.peso } : {}) })); if (novo) this.zera(d.d); this.ligaSozinho(); this.diz(`ET Production: ${c.v.nome}, lado preto, no ${this.pil(d.d)} em ${this.nome(d.no ?? r.no)} (I8).`, { k: 'cumpriu' }); }
  * op_entregar(r) { const c = this.p[r.de].cartas.find(x => x.id === r.id); this.operou = true; this.ajusta(() => { this.p[r.de].ft -= r.custo; }); this.tira(r.de, r.id); this.p.leo.cartas.push(c); this.limpa(r.de); this.ligaSozinho(); this.diz(`Delivery: ${this.face(c).nome} chegou a LEO por ${tanques(r.custo)} (I9).`, { k: 'carga' }); this.tickerTape(); }

  // ---------- pontos (M2) ----------
  placar() {
    const g = [...this.guardadas, ...(this.gloriaNaCrew !== undefined ? [{ zona: this.gloriaNaCrew, vp: 1, fora: true }] : [])], l = [], so = this.config.cenario === 'felicidade';
    const fab = [...this.fabricas.keys()].map(n => { const s = this.M.nos[n].site; return { nome: s.nome, tipo: s.tipo, vp: 1 + this.preco(s.tipo) }; }), col = [...this.colonias].map(n => { const s = this.M.nos[n].site; return 1 + (s.sub ? 2 : 0) + (s.bio ? 1 : 0); }), soma = (x, f) => x.reduce((a, y) => a + f(y), 0);
    l.push({ k: 'fabricas', nome: 'Fábricas', n: fab.length, vp: soma(fab, f => f.vp), como: fab.map(f => `${f.nome} (${f.tipo}): 1 + ${f.vp - 1}`) }, { k: 'glorias', nome: 'Glórias', n: g.length, vp: soma(g, x => x.vp), como: g.map(x => `${ZONAS[x.zona]}: ${x.vp}${x.fora ? `, e ${this.dados.rfg.glorias[x.zona]} se a Crew voltar a LEO` : ''}`) });
    if (!so) l.push({ k: 'claims', nome: 'Claims', n: this.claims.size, vp: this.claims.size, como: [] }, { k: 'colonias', nome: 'Colônias', n: col.length, vp: soma(col, x => x), como: [] }, { k: 'foguete', nome: 'Foguete no mapa', n: this.p.foguete ? 1 : 0, vp: this.p.foguete ? 1 : 0, como: [] }); if (this.config.cenario === 'marte') l.push({ k: 'feitos', nome: 'Feitos de Marte', n: Object.keys(this.feitos).length, vp: Object.keys(this.feitos).length, como: Object.keys(this.feitos).map(k => ({ pouso: 'pousar', fabrica: 'fábrica', venda: 'vender produto' })[k]) });
    return { l, total: soma(l, x => x.vp) };
  }
  nivelDe() { return this.config.cenario; }
  nivel(vp) { return nivel(vp, this.nivelDe()); }
  acaba() { const p = this.placar(); this.fim = { ...p, anos: this.ano, nivel: this.nivel(p.total) }; this.diz(`Fim: ${p.total} VP. ${this.fim.nivel.nome}.`, { k: 'fim' }); }
}
/** In Pursuit of Happiness: a tabela do manual (iiD2). Race to Mars: faixas nossas, porque no manual vence quem tem mais. */
export const NIVEIS = { felicidade: [[0, 'Dystopia'], [7, 'Struggles'], [17, 'Prosperity'], [27, 'Utopia']], marte: [[0, 'Ensaio'], [8, 'Primeiros passos'], [14, 'Pioneiros'], [20, 'Marte é nosso']], ceo: [[0, 'Demitido'], [30, 'Controversial'], [35, 'Good'], [40, 'Memorable'], [60, 'Legendary']], altruismo: [[0, 'Ainda não'], [40, 'Vitória'], [60, 'Vitória folgada']], ceoF: [[0, 'Controversial'], [78, 'Good'], [95, 'Memorable'], [115, 'Legendary']], altruismoF: [[0, 'Ainda não'], [100, 'Vitória']] };
export const nivel = (vp, c) => { const l = NIVEIS[c], i = Math.max(0, l.findLastIndex(x => vp >= x[0])); return { nome: l[i][1], prox: l[i + 1] ? { vp: l[i + 1][0], nome: l[i + 1][1] } : null }; };
export const novaConfig = (x = {}) => ({ jogo: 'rfg', versao: VERSAO, cenario: 'marte', crew: ['CQ042', 'f'], semente: crypto.getRandomValues(new Uint32Array(1))[0], ...x });
