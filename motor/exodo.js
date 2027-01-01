// Módulo 4 completo, parte 2: melhorias nos Colonists, spaceborn, filhos, a nave estelar, os 16 Futures novos e os pontos (4C, 4D3, 4E, 4G, 4I). Uma camada por cima do banco.
import { plural } from './voo.js';
import { comBanco } from './banco.js';
import { PROF, OFICIO } from './m2.js';
import { PEDE, CONTA, LUGAR, NO_LAB } from './futuros.js';

const aquas = n => plural(n, 'Aqua', 'Aquas'), isos = n => plural(n, 'isótopo', 'isótopos'), lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? '', um = (ok, agora) => [!!ok, agora], NUNCA = { k: 'nao', texto: 'Não', passa: true };
/** As seis melhorias, na ordem da tabela do manual (4C3). */
export const AUM = ['goo', 'warden', 'heart', 'jar', 'battery', 'engine'];
/** A nave estelar com um jogador: o mínimo para partir, e quanto vale cada faixa de isótopos (4E3, 4G2b). */
export const MINIMO = 6, ESTELAR = 'estelar', OBERTH = 816, JSJ = 540, ANOS_FILHO = 9, PRAZO_ESTELAR = 9;
export const vpIso = n => n >= 18 ? 18 : n >= 12 ? 12 : n >= MINIMO ? 6 : 0;
export const kpiIso = n => n >= 15 ? 32 : n >= 9 ? 16 : n >= MINIMO ? 8 : 0;

const casaDe = (P, x) => P.M.nos[x.no].site, outros = (P, x) => P.colonosEm(x.no).filter(y => y.c.id !== x.c.id), melhores = (P, l) => l.filter(y => P.melhorado(y.c.id)).length, lab = (P, x) => { const b = P.bernalEm(x.no); return um(b?.r, b && !b.r ? 'a daqui ainda não foi promovida' : undefined); };
const cometa = (P, x) => um(casaDe(P, x)?.sinodico && P.fabricas.has(x.no)), lei = (P, i) => um(P.lei === i && !P.anarquia, P.anarquia ? 'na Anarchy nenhuma lei vale' : undefined), zonas = P => new Set([...P.colonias, ...P.ancoradas().map(b => b.no)].map(n => P.M.nos[n].z)).size, motorTW = (P, x) => um(P.gwEm(x.no, true));
Object.assign(PEDE, {
  vinge: (P, x) => [lab(P, x), um(P.exodusFeito)],
  exonet: (P, x) => [um(zonas(P) >= 4, `agora, ${zonas(P)}`), um(P.colonias.has(x.no) || P.bernalEm(x.no)), um(melhores(P, outros(P, x)))],
  surveillance: P => [lei(P, 'freedom')],
  unionwar: (P, x) => { const n = P.colonosEm(x.no).filter(y => P.carta.get(y.c.id).robo && y.c.lado === 'r' && P.melhorado(y.c.id)).length; return [um(P.colonias.has(x.no) && casaDe(P, x)?.tam >= 7), um(n >= 2, `agora, ${n}`)]; },
  tnolab: (P, x) => { const n = melhores(P, outros(P, x)); return [um(P.colonias.has(x.no) && P.M.nos[x.no].z === 8), um(n >= 2, `agora, ${n}`)]; },
  vonneumann: (P, x) => [cometa(P, x), um(P.refinariaEm(x.no))],
  nanite: (P, x) => [um(P.colonias.has(x.no) && casaDe(P, x)?.bio)],
  interstellar: (P, x) => [um(P.qual(x.no) === 'EM Sunlens'), um(melhores(P, outros(P, x)))],
  quantum: (P, x) => [um(P.qual(x.no) === 'Haumea'), um(P.aqui(x.no).some(k => P.p[k].cartas.some(c => P.face(c).da?.rea?.includes('exo') && P.opera(k, c.id))))],
  cartel: (P, x) => { const n = P.isoEm(x.no) + (P.isoNo === x.no ? P.cofre : 0); return [lab(P, x), um(n >= 15, `agora, ${n}`)]; },
  licscan: (P, x) => [cometa(P, x), um(outros(P, x).some(y => y.c.lado === 'r'))],
  avatar: (P, x) => { const b = P.bernalEm(x.no); return [lab(P, x), um(b && P.dirtsides(b).some(n => P.M.nos[n].z === 8)), lei(P, 'individuality')]; },
  wardenstar: (P, x) => [um(P.naSaida(x.no)), motorTW(P, x), um(P.frota && P.p.cargueiro?.no === x.no)],
  twcommander: P => [um(P.cofre >= 8, `agora, ${P.cofre}`)],
  exodusf: (P, x) => [um(P.naSaida(x.no)), motorTW(P, x), um(P.todas().some(y => y.no === x.no && P.ehBernal(y.c) && y.c.lado === 'r'))],
  vats: P => [um(P.wunder === P.ano)],
});
Object.assign(CONTA, { exonet: () => 11, tnolab: P => 4 * [...P.fabricas.keys()].filter(n => P.M.nos[n].z === 8).length, cartel: () => 9, supremecult: () => 10 });
const cometas = s => s.sinodico, neptuno = (s, n) => n.z === 8 && !!n.site;
Object.assign(LUGAR, { unionwar: s => s.tam >= 7, tnolab: neptuno, vonneumann: cometas, nanite: s => s.bio, interstellar: s => s.nome === 'EM Sunlens', quantum: s => s.nome === 'Haumea', licscan: cometas, avatar: neptuno, wardenstar: LUGAR.enzmann, exodusf: LUGAR.enzmann });
NO_LAB.push('avatar');

export const comExodo = Base => class extends comBanco(Base) {
  prepara() {
    this.chips = Object.fromEntries(AUM.map(a => [a, null])); this.filho = null; this.beoIni = false; this.wunder = 0; this.semChamar = 0; this.voando = false; this.naufragou = false; this.saiu = null; this.fimEstelar = null; this.queima = false; this._aum = new Map(); this.filaS = []; this.mesa = [];
    super.prepara(); this.p.estelar = null; const l = [...this.dados.m2.cartas.filter(c => c.tipo === 'colonist'), ...this.dados.m4x.colonos], fora = c => !!(c.robo || c.espacial); this.filaC = this.embaralha(l.filter(c => !fora(c)).map(c => c.id)); this.filaS = this.embaralha(l.filter(fora).map(c => c.id));
  }
  get completo() { return true; }
  textoF(f) { const x = this.dados.m4x; return f === 'supremecult' ? x.supremo : x.futuros[f] ?? super.textoF(f); }
  /** O Supreme Cult vale enquanto a carta estiver em jogo, mesmo que a lei mude. */
  valeF(f, id) { if (f !== 'supremecult') return super.valeF(f, id); const x = this.todas().find(y => y.c.id === id); return x?.c.lado === 'r' ? CONTA.supremecult() : 0; }

  // ---------- as melhorias (4C3) ----------
  chipsDe(id) { return AUM.filter(a => this.chips[a]?.id === id); }
  melhorado(id) { return AUM.some(a => this.chips[a]?.id === id); }
  temIcone(a) { return this.cumpridos.some(id => this.carta.get(id).icones?.includes(a)); }
  nomeChip(a) { return this.dados.m4x.aum[a][1]; }
  /** Há um Colonist com esta melhoria, deste lado, no lugar ou na Bernal servida por ele? */
  chipEm(a, lado, no) { const c = this.chips[a]; if (c?.lado !== lado) return false; const x = this.emJogo().find(y => y.c.id === c.id); return !!x && this.lados(no).includes(x.no); }
  /** Quantas melhorias diferentes há nos Colonists destes lugares. */
  chipsNos(nos) { const l = this.emJogo().filter(x => nos.includes(x.no)).map(x => x.c.id); return AUM.filter(a => this.chips[a] && l.includes(this.chips[a].id)).length; }
  face(c) {
    const f = super.face(c), t = this.carta.get(c.id).tipo; if (t === 'gw') { const n = this.tem4('pivomais'); return n && f.tri ? this.guardaFace(`${c.id}${c.lado}p${n}`, f, () => ({ ...f, tri: { ...f.tri, pivo: (f.tri.pivo || 0) + n } })) : f; } if (t !== 'colonist' || !this.melhorado(c.id)) return f;
    const { jar, warden, battery } = this.chips, tem = x => x?.id === c.id && x.lado, j = tem(jar) === 1, w = tem(warden), b = tem(battery); if (!j && !w && !b) return f; const wp = w && (w === 1 ? { k: ['raio'], isru: 1 } : { k: ['buggy'], isru: 2 });
    return this.guardaFace(`${c.id}${c.lado}${j}${w}${b}`, f, () => ({ ...f, ...(j ? { massa: 0 } : {}), ...(wp && !(f.plat?.isru <= wp.isru) ? { plat: wp } : {}), ...(b ? { da: { ...f.da, ...(b === 1 ? { ger: [...new Set([...(f.da?.ger ?? []), 'p'])] } : { rea: [...new Set([...(f.da?.rea ?? []), 'exo'])] }) } } : {}) }));
  }
  guardaFace(k, f, faz) { const g = this._aum.get(k); if (g?.f === f) return g.r; const r = faz(); this._aum.set(k, { f, r }); return r; }
  marcaMotor() { return `${super.marcaMotor()}${AUM.map(a => this.chips[a] ? this.chips[a].id + this.chips[a].lado : '').join()}${this.cumpridos.length}`; }
  /** As melhorias de um Colonist voltam para você. */
  soltaChips(id) { const l = this.chipsDe(id); if (!l.length) return; if (this.chips.heart?.id === id && this.filho) { this.filho = null; this.diz('Sem o pai, o filho que estava crescendo não virá (4C5f).', { k: 'dano' }); } this.ajusta(() => { for (const a of l) this.chips[a] = null; }); this._mot = null; this.diz(`${l.length > 1 ? 'As melhorias voltaram' : 'A melhoria voltou'} para a sua reserva: ${lista(l.map(a => this.nomeChip(a)))} (4C6c).`, { k: 'carga' }); }
  volta(k, c) { super.volta(k, c); if (this.ehColono(c)) this.soltaChips(c.id); }
  faz_crime(r) { super.faz_crime(r); if (r.id) this.soltaChips(r.id); }
  * op_vender(r) { yield* super.op_vender(r); if (this.ehColono(r.id)) this.soltaChips(r.id); }
  isru(c, no) { const i = super.isru(c, no); return i == null || this.carta.get(c.id).tipo !== 'robonaut' ? i : Math.max(0, i - this.tem4('robomenos')); }
  agua(no) { return super.agua(no) + (this.chips.goo?.lado === 2 && this.colonosEm(no).some(x => x.c.id === this.chips.goo.id) ? 1 : 0); }
  produzAqui(c, s) { return super.produzAqui(c, s) || (c.esp === 'C' && this.chipEm('goo', 1, this.M.porNome.get(s.nome))); }
  rende(n, vezes, no) { const r = super.rende(n, vezes, no); return r > 0 && no != null && this.chipEm('engine', 2, no) ? r + 2 : r; }
  rendeIso(no) { return super.rendeIso(no) + (this.chipEm('engine', 1, no) ? 1 : 0); }
  get pagaLonge() { return this.chips.jar?.lado === 2 && this.emJogo().some(x => x.c.id === this.chips.jar.id); }
  get mudancas() { return super.mudancas + (this.chips.heart?.lado === 2 ? 1 : 0) + (this.promovido('presenca') ? 1 : 0); }

  // ---------- implante (4C4) ----------
  /** Uma colônia sua além da órbita da Terra: qualquer domo que não seja o do Home Bernal (4A7d). */
  get temBeo() { return this.colonias.size > 0 || this.ancoradas().some(b => !b.home); }
  podePai(c) { const x = this.carta.get(c.id); return !(x.robo || x.espacial) || (this.promovido('clone') && !x.robo); }
  /** As escolhas de implante num lugar: [{ a, lado, id }]. */
  implantes(no, feitos = new Set()) {
    const l = this.colonosEm(no), out = []; for (const a of AUM) { const c = this.chips[a]; if (feitos.has(a) || !this.temIcone(a) || (c && !l.some(x => x.c.id === c.id))) continue; for (const x of l) for (const lado of [1, 2]) if (!(c?.id === x.c.id && c.lado === lado) && !(a === 'heart' && lado === 1 && !this.podePai(x.c))) out.push({ a, lado, id: x.c.id, c: x.c, de: c?.id }); } return out;
  }
  lugaresImplante() { return [...new Set([...this.ancoradas().map(b => b.no), ...(this.tem4('implantecol') ? this.colonias : [])])]; }
  semImplante() {
    if (!AUM.some(a => this.temIcone(a))) return 'Cada melhoria pede o ícone dela num contrato que você já cumpriu. Você ainda não tem nenhum ícone.'; if (!this.temBeo) return 'Falta uma colônia sua além da órbita da Terra. A do Home Bernal não conta.'; if (!this.beoIni) return 'A sua colônia nasceu este ano. O implante pede uma que já existia no começo do ano.';
    const ns = this.lugaresImplante(); if (!ns.some(n => this.colonosEm(n).length)) return `O implante é feito numa Bernal ancorada${this.tem4('implantecol') ? ' ou numa colônia sua' : ''}, e não há nenhum Colonist seu lá.`; return 'As melhorias dos seus ícones já estão em uso, em Colonists que não estão nesta Bernal.';
  }
  operacoesM2(nao) {
    const l = super.operacoesM2(nao), ja = this.operou, op = (pode, o, motivo, regra) => pode && !ja ? l.push(o) : !ja && nao.push({ ...o, motivo, regra });
    if (this.promovido('grendel')) for (const o of l) if (o.k === 'vender' && o.v) { o.v++; o.texto = o.texto.replace(/ por \d+ Aquas?/, ` por ${aquas(o.v)}`); }
    const ns = this.beoIni && this.temBeo ? this.lugaresImplante().filter(n => this.implantes(n).length) : []; for (const no of ns) op(true, { k: 'implantar', no, texto: `Implant em ${this.nome(no)}: melhorar ${plural(this.colonosEm(no).length, 'Colonist', 'Colonists')}` }); if (!ns.length && (this.ancoradas().length || this.cumpridos.length)) op(false, { k: 'implantar', texto: 'Implant: melhorar um Colonist' }, this.semImplante(), '4C4');
    for (const x of this.emJogo()) if (x.c.lado === 'r' && this.carta.get(x.c.id).r.hab === 'zumbi') { const s = this.M.nos[x.no].site, m = !s ? 'Ele precisa estar num site Busted.' : !this.busted.has(x.no) ? 'Este site não está Busted.' : s.tam < 2 ? 'O site precisa ter tamanho 2 ou mais.' : null; op(!m, { k: 'escavar', no: x.no, id: x.c.id, texto: `${this.face(x.c).nome}: transformar ${this.nome(x.no)} numa Claim sua` }, m, 'carta'); }
    if (this.tem4('aneis')) for (const no of new Set(this.moveis.filter(c => this.M.nos[c.no].tema === 'ring').map(c => c.no))) { const cs = this.mao.filter(id => this.carta.get(id).esp === 'C'); for (const id of cs) { const v = this.carta.get(id).v; op(this.lugares(no, v.massa, this.carta.get(id)).length, { k: 'produzir', id, no, texto: `ET Production: ${v.nome} nos anéis, em ${this.nome(no)}` }, 'Não há stack aqui nem vaga para um posto novo.', 'I8'); } if (!cs.length) op(false, { k: 'produzir', no, texto: 'ET Production nos anéis' }, 'A Mobile Factory parada nos anéis só produz cartas de tipo C, e você não tem nenhuma na mão.', 'I8a'); }
    return l;
  }
  oficioPara(o) { if (o.k !== 'implantar') return super.oficioPara(o); return this.oficiais('industrialist', o.no).find(x => !this.oficioUsado.has(x.c.id))?.c.id ?? null; }
  operacoes(nao) {
    const l = super.operacoes(nao), sempre = this.tem4('implantelivre') > 0, imp = sempre ? 'implantelivre' : this.promovido('drone') && !this.graca.has('drone') ? 'drone' : null, jockey = this.promovido('jockey'); if (!imp && !jockey) return l;
    let v = l; if (this.operou) { this.operou = false; v = super.operacoes([]); this.operou = true; } const quer = o => !o.livre && ((imp && o.k === 'implantar') || (jockey && o.k === 'elevador')); return [...l.filter(o => !quer(o)), ...v.filter(quer).map(o => ({ ...o, livre: true, graca: o.k === 'elevador' ? 'jockey' : imp, ...(o.k === 'elevador' || sempre ? { sempre: true } : {}), texto: `${o.texto} (ação livre)` }))];
  }
  * op_implantar(r) {
    const feitos = new Set(); for (;;) {
      const l = this.implantes(r.no, feitos); if (!l.length) break; const q = yield* this.escolhe(`Implant em ${this.nome(r.no)}: que melhoria, e em quem?`, [...l.map(x => ({ k: 'chip', a: x.a, lado: x.lado, id: x.id, ...(x.de ? { de: x.de } : {}), texto: `${this.nomeChip(x.a)} em ${this.face(x.c).nome}: ${this.dados.m4x.aum[x.a][1 + x.lado]}` })), feitos.size ? { k: 'pronto', texto: 'Terminar o implante', passa: true } : { k: 'desiste', texto: 'Cancelar', passa: true }], { k: 'implante', sempre: true, no: r.no, feitos: [...feitos] });
      if (q.k !== 'chip') break; this.operou = true; feitos.add(q.a); this.poeChip(q.a, q.lado, q.id, q.de);
    }
  }
  poeChip(a, lado, id, de) {
    const nome = this.face(this.emJogo().find(x => x.c.id === id).c).nome, quem = de && de !== id && this.face(this.emJogo().find(x => x.c.id === de).c).nome; if (a === 'heart' && this.filho) { this.filho = null; this.diz('A melhoria da família mudou: a contagem do filho recomeça do zero (4C5f).', { k: 'carga' }); }
    this.ajusta(() => { this.chips[a] = { id, lado }; }); this._mot = null; this.ligaSozinho(); this.diz(`Implant: ${nome} recebeu ${this.nomeChip(a)}${quem ? `, que estava em ${quem}` : ''}. ${this.dados.m4x.aum[a][1 + lado]} (4C3)`, { k: 'cumpriu' }); if (a === 'heart' && lado === 1) { this.filho = { ano: this.ano + ANOS_FILHO }; this.diz(`O filho chega no começo do ano ${this.ano + ANOS_FILHO + 1} (4C5b).`, { k: 'cumpriu' }); }
  }
  * op_escavar(r) { this.operou = true; const x = this.emJogo().find(y => y.c.id === r.id), nome = this.face(x.c).nome; this.volta(x.k, x.c); this.limpa(x.k); this.ligaSozinho(); this.busted.delete(r.no); this.diz(`${nome} saiu de serviço na última escavação de ${this.nome(r.no)}.`, { k: 'carga' }); yield* this.poeClaim(r.no); }

  // ---------- promover pede melhorias (4C7e) ----------
  semPromover(c, no) {
    const m = super.semPromover(c, no); if (m) return m; const t = this.carta.get(c.id).tipo, nome = this.face(c).nome; if (t === 'colonist') return this.melhorado(c.id) ? null : `${nome} está no lugar certo, mas falta uma melhoria nele. Com o Módulo 4, só Colonist melhorado é promovido: faça antes um Implant.`;
    const pede = { freighter: 2, bernal: 3, gw: 4 }[t], nos = t === 'bernal' ? [no, ...this.dirtsides({ c })] : [no], tem = this.chipsNos(nos); if (tem < pede) return `O lugar serve, mas ${nome} só é promovid${t === 'bernal' ? 'a' : 'o'} com ${pede} melhorias diferentes nos seus Colonists presentes, e ${tem ? `aqui ${tem === 1 ? 'há' : 'há só'} ${tem}` : 'aqui não há nenhuma'}.`;
    return t === 'gw' && !this.cumpridos.some(id => this.carta.get(id).ouro || this.carta.get(id).exodus) ? `As melhorias bastam, mas ${nome} só vira TW Thruster depois que você cumprir um contrato dourado ou Exodus.` : null;
  }

  // ---------- as duas filas (4C2) ----------
  deFora(id) { const c = this.carta.get(id); return !!(c.espacial || c.robo); }
  filaDe(id) { return this.deFora(id) ? this.filaS : this.filaC; }
  /** Quem tem spaceborn em jogo, ou Robot em jogo ou na mão, é do sindicato, até os Robots serem emancipados. */
  get sindicato() { return !this.emancipados && (this.emJogo().some(x => this.deFora(x.c.id)) || this.robosNaMao().length > 0); }
  get podeTerra() { return this.filaC.length > 0 && !this.sindicato; }
  get podeFora() { return (this.filaS.length > 0 || (!this.emancipados && this.robosNaMao().length > 0)) && ((this.beoIni && this.temBeo) || (this.emancipados && !this.filaC.length)); }
  temFila() { return this.semChamar !== this.ano && (this.podeTerra || this.podeFora); }
  get vagasColono() { return super.vagasColono + this.tem4('vagamais') + (this.tem4('dominios') ? this.todas().filter(x => this.ehBernal(x.c) && !x.c.ancora).reduce((a, x) => a + (x.c.lado === 'r' ? 2 : 1), 0) : 0); }
  emancipa(porque) { const l = this.robosNaMao(); this.emancipados = true; this.mao = this.mao.filter(id => !l.includes(id)); this.filaS = this.embaralha([...this.filaS, ...l]); this.diz(`${porque}: os Robots foram emancipados. Contam como Humans e spaceborn, e o sindicato acabou: as duas filas ficam abertas (4C2e).`, { k: 'cumpriu' }); }
  * chega() {
    const t = this.podeTerra, s = this.podeFora, perde = this.emancipados ? [] : this.emJogo().filter(x => !this.deFora(x.c.id)); let fora = s;
    if (t && s) { const r = yield* this.escolhe('Há vaga para um Colonist. De que fila ele vem?', [{ k: 'fila', fora: false, texto: `Earthborn: gente da Terra, ${plural(this.filaC.length, 'carta', 'cartas')}` }, { k: 'fila', fora: true, texto: `Spaceborn e Robots, ${plural(this.filaS.length, 'carta', 'cartas')}${perde.length ? `. Perde ${lista(perde.map(x => this.face(x.c).nome))}` : ''}` }, { k: 'espera', texto: 'Ninguém, este ano', passa: true }], { k: 'fila', sempre: true, perde: perde.map(x => x.c.id) }); if (r.k === 'espera') { this.semChamar = this.ano; return false; } fora = r.fora; }
    const fila = () => fora ? this.filaS : this.filaC; if (fora && !this.emancipados && !this.filaS.some(id => !this.carta.get(id).robo)) { this.trava('a fila nova'); this.emancipa('Só sobraram Robots na fila spaceborn'); }
    if (this.tem4('espiafila') && fila().length > 1) { const c = this.carta.get(fila()[0]), r = yield* this.escolhe(`Deep Freeze: a próxima carta da fila é ${c.f.nome}. Mandar para o fundo?`, [{ k: 'fundo', texto: 'Mandar para o fundo' }, NUNCA], { k: 'guardar', sempre: true }); if (r.k === 'fundo') fila().push(fila().shift()); }
    this.trava('a próxima carta da fila de Colonists'); const robos = []; let id; for (;;) { id = fila().shift(); if (!this.carta.get(id).robo || this.emancipados) break; robos.push(id); }
    const c = this.carta.get(id), carta = { id, lado: c.robo ? 'v' : 'f' }; this.p.leo.cartas.push(carta); this.diz(`Exomigração: ${c.f.nome}, ${fora ? 'spaceborn' : 'earthborn'}, chega ${this.home ? 'ao Home Bernal' : 'a LEO'}. Profissão: ${PROF[c.prof]}. ${OFICIO[c.prof]}`, { k: 'cumpriu', id }); this.representa(carta);
    if (robos.length) { let q = robos[0]; this.mesa = robos; if (robos.length > 1) { const r = yield* this.escolhe('Saíram vários Robots. Qual fica na sua mão?', robos.map(x => ({ k: 'robo', id: x, texto: `${this.carta.get(x).f.nome}, feito em fábrica de tipo ${this.carta.get(x).esp === 'any' ? 'qualquer' : this.carta.get(x).esp}` })), { k: 'guardar' }); q = r.id; this.filaS = this.embaralha([...this.filaS, ...robos.filter(x => x !== q)]); } this.mesa = []; this.mao.push(q); this.diz(`${this.carta.get(q).f.nome} é um Robot e vai para a sua mão.${robos.length > 1 ? ' Os outros voltaram para a fila, que foi embaralhada (4A6i).' : ''}`, { k: 'carta', id: q }); }
    if (fora && perde.length && !this.emancipados) { for (const x of perde) { const y = this.emJogo().find(z => z.c.id === x.c.id); if (y) this.sai_(y, 'quem entra no sindicato spaceborn fica sem os earthborns'); } }
    this.mesa = []; return true;
  }
  inspira() { super.inspira(); if (this.filaS.length > 1) this.filaS.push(this.filaS.shift()); }
  /** Quem pode sair quando há gente demais: os passageiros da nave estelar ficam. */
  dispensaveis() { const l = super.dispensaveis(), f = l.filter(x => x.k !== ESTELAR); return f.length ? f : l; }
  * arruma() {
    for (const a of AUM) { const c = this.chips[a]; if (c && !this.saiu?.cartas.includes(c.id) && !this.emJogo().some(x => x.c.id === c.id)) this.soltaChips(c.id); } this.confereEstelar();
    if (this.temF('vonneumann')) for (const x of this.emJogo()) if (this.carta.get(x.c.id).robo && x.c.lado !== 'r') { const de = this.face(x.c).nome; this.ajusta(() => { x.c.lado = 'r'; }); this._mot = null; this.diz(`${de} já chega promovido: agora é ${this.face(x.c).nome} (4If).`, { k: 'cumpriu' }); }
    yield* super.arruma();
  }

  // ---------- o filho (4C5) ----------
  * umTurno() { this.beoIni = this.temBeo; yield* super.umTurno(); }
  * abreAno() { yield* super.abreAno(); if (this.filho && this.ano > this.filho.ano) yield* this.cresce(); }
  * cresce() {
    const x = this.emJogo().find(y => y.c.id === this.chips.heart?.id); this.filho = null; if (!x) return; const fora = this.deFora(x.c.id), pai = this.face(x.c).nome, fila = this.filaDe(x.c.id); this.trava('as cartas da fila'); const serve = [x.c.id, ...fila].filter(id => !this.carta.get(id).robo), lab = this.ancoradas().some(b => b.r && b.no === x.no), dom = id => this.colonias.has(x.no) && this.cupulaServe(this.carta.get(id).cupula, x.no), prodigio = id => x.c.lado === 'r' || lab || dom(x.c.id) || dom(id);
    const r = yield* this.escolhe(`O filho de ${pai} cresceu. Quem ele é? Ele entra no lugar do pai, com as melhorias.`, serve.map(id => { const c = this.carta.get(id), w = prodigio(id); return { k: 'filho', id, texto: `${c[w ? 'r' : 'f'].nome}, ${PROF[c.prof]}${w ? ', já promovido' : ''}` }; }), { k: 'filho', sempre: true }), w = prodigio(r.id), s = this.p[x.k];
    if (x.c.gloria !== undefined) { this.guardadas.push({ zona: x.c.gloria, vp: 1 }); this.diz('A glória do pai fica com você, mas só pelo lado de 1 VP (Lb).', { k: 'gloria' }); } if (r.id !== x.c.id) { fila.splice(fila.indexOf(r.id), 1); fila.push(x.c.id); } if (fora) this.filaS = this.embaralha(fila); else this.filaC = this.embaralha(fila);
    this.ajusta(() => { for (const a of this.chipsDe(x.c.id)) this.chips[a] = { id: r.id, lado: a === 'heart' ? 2 : this.chips[a].lado }; s.cartas[s.cartas.indexOf(x.c)] = { id: r.id, lado: w ? 'r' : 'f' }; }); this._mot = null; this.marca(); this.ligaSozinho(); if (w && fora) this.wunder = this.ano;
    this.diz(`${this.carta.get(r.id)[w ? 'r' : 'f'].nome} assumiu o lugar de ${pai}, com todas as melhorias${w ? ', e já chega promovido' : ''}. O Coração agora dá mais 1 mudança de delegado no Fundraise (4C5).`, { k: 'cumpriu', id: r.id });
  }

  // ---------- o que os Colonists novos mudam ----------
  tem4(h) { return super.tem4(h) + (h === 'insight' && this.promovido('apex') ? 1 : 0); }
  get ctx() { const c = super.ctx, n = this.naveP; if (this.sel === ESTELAR) return { ...c, powersat: false, pushPivo: false }; return n?.cartas.some(x => this.ehLigaSol(x)) && this.M.zonas[this.M.nos[n.no].z].solar < 0 ? { ...c, semSol: true } : c; }
  ehLigaSol(c) { return c.lado === 'r' && this.carta.get(c.id).r?.hab === 'sunburn'; }
  ctxDe(k, x) { const c = super.ctxDe(k, x); return this.p[k].cartas.some(y => this.ehLigaSol(y)) ? { ...c, push: true } : c; }
  get regras() {
    const r = super.regras, s = this.naveP?.cartas.find(c => this.face(c).semaero); return { ...r, igual: this.promovido('rente'), ...(s ? { semAero: `${this.face(s).nome} não pode entrar num aerobrake. Deixe a carta fora desta nave.` } : {}), ...(this.sel === ESTELAR ? { powersat: false } : {}) };
  }
  rampas(custo, vai) {
    const l = super.rampas(custo, vai); if (this.home && !this.semDobro && this.promovido('transplanet')) { const c = vai.find(x => this.ehContrato(x.id)); if (c) { const v = 2 * custo - this.massaDe(c.id, c.peso), i = l.findIndex(o => o.d === 'leo'), o = { k: 'pronto', d: 'leo', custo: v, texto: `Lançar direto para o Home Bernal por ${aquas(v)}: o contrato paga o preço normal`, pri: true }; if (i >= 0) l[i] = o; else if (v <= this.aquas) l.push(o); } }
    if (this.promovido('replicador') && 2 * custo <= this.aquas && !vai.some(x => this.ehBernal(x.id))) for (const b of this.ancoradas()) if (!b.home) l.push({ k: 'pronto', d: b.k, custo: 2 * custo, texto: `Lançar direto para ${this.face(b.c).nome} por ${aquas(2 * custo)}`, pri: true }); return l;
  }
  chegaLancada(c, d) { if (!d?.startsWith('bernal')) return super.chegaLancada(c, d); this.ajusta(() => this.p[d].cartas.push(c)); }
  /** Shipbrain: a casa e LEO trocam carga de graça. */
  ponte(l) { const a = this.p.leo.no, b = this.M.leo; if (!this.home || a === b || !this.promovido('shipbrain')) return; for (const [de, para] of [[a, b], [b, a]]) for (const k of this.aqui(de)) for (const d of this.destinos(para, k)) { const s = this.p[k], t = `${this.pil(k)} → ${this.pil(d)}, com o Shipbrain`, x = { de: k, para: d, no: para }; for (const c of s.cartas) if (this.podeSair(k, c) && this.cabe(d, this.face(c).massa, para, c)) l.push({ k: 'carta', id: c.id, ...x, risco: !!(s.glitch || this.p[d]?.glitch), texto: `${this.face(c).nome}: ${t}` }); for (const [q, iso] of [[s.ft], [s.iso || 0, true]]) for (let n = 1; n <= q && this.cabe(d, n, para); n++) l.push({ k: 'ft', ...x, n, ...(iso ? { iso } : {}), texto: `${plural(n, 'tanque', 'tanques')}${iso ? ' de isótopo' : ''}: ${t}` }); } }

  // ---------- os Futures novos (4I) ----------
  refinariaEm(no) { for (const k of this.aqui(no)) { const c = this.p[k].cartas.find(y => this.carta.get(y.id).tipo === 'refinery' && this.opera(k, y.id)); if (c) return { k, c }; } return null; }
  efeitoF(r, no) {
    const t = this.textoF(r.f), some = id => { const k = this.ondeEsta(id); if (!k) return; this.volta(k, this.p[k].cartas.find(c => c.id === id)); this.limpa(k); };
    if (r.f === 'uplift' || r.f === 'vinge') { if (!this.emancipados) this.emancipa(t.nome); if (r.f === 'vinge') { this.imperio = this.ano; this.diz('Space Empire: até o ano que vem, só o baralho Exodus oferece contratos (4F2f).', { k: 'politica' }); } return; }
    if (r.f === 'surveillance') { this.fila4.push({ t: 'republica' }); return; } if (r.f === 'nanite') { this.fila4.push({ t: 'implante', no }); return; } if (r.f === 'interstellar') { this.fila4.push({ t: 'bolsa' }); return; }
    if (r.f === 'vonneumann') { const q = this.refinariaEm(no), nomes = [this.face(this.todas().find(y => y.c.id === r.id).c).nome, this.face(q.c).nome]; some(q.c.id); some(r.id); this.diz(`${lista(nomes)} saíram de serviço: viraram a semente dos próximos Robots (4If).`, { k: 'carga' }); return; }
    if (r.f === 'wardenstar' || r.f === 'exodusf') {
      const ks = new Set([this.ondeEsta(r.id), this.gwEm(no, true).k, r.f === 'wardenstar' ? 'cargueiro' : this.todas().find(y => y.no === no && this.ehBernal(y.c) && y.c.lado === 'r').k]), l = [...ks].flatMap(k => this.p[k].cartas.map(c => ({ id: c.id, nome: this.face(c).nome }))); for (const k of ks) { this.p[k].ft = 0; this.p[k].iso = 0; }
      for (const { id } of l.sort((a, b) => (this.ehBernal(a.id) || this.ehFrete(a.id)) - (this.ehBernal(b.id) || this.ehFrete(b.id)))) some(id); this.diz(`A nave partiu para outra estrela: ${lista(l.map(x => x.nome))}. Ninguém morreu: é uma viagem (1D1b).`, { k: 'crew' });
    } else super.efeitoF(r, no);
    if (t.parte && (this.banco || this.voando)) { this.cofre += 4; this.diz(`Quem parte para as estrelas deixa 4 isótopos no seu cofre: agora são ${this.cofre} (4E3a).`, { k: 'dinheiro' }); }
  }
  * ao_republica() { this.anarquia = true; this.diz('Nasceu a Space Republic: começa uma Anarchy, e o privilégio da sua Crew é trocado por Felonious (4F2e).', { k: 'evento' }); yield* this.purga(); }
  * ao_implante({ no }) { if (!this.implantes(no).length) { this.diz('Não há melhoria para implantar aqui agora.', { k: 'carga' }); return; } const o = this.operou; yield* this.op_implantar({ no }); this.operou = o; }
  /** Uma pesquisa de graça: a carta de cima e 1 suporte, como na lei Subsidized Research (O5e). */
  * ao_bolsa() {
    for (;;) {
      const cheia = this.mao.length >= 4 && !this.temPriv('skunkworks'), l = cheia ? this.mao.map(id => ({ k: 'descartar', id, texto: `Descartar ${this.carta.get(id).f.nome}, para abrir lugar` })) : this.tipos.filter(t => this.baralhos[t].length && !(this.pesquisa(t).motivo && !/^Custa/.test(this.pesquisa(t).motivo))).map(t => { const ids = super.pesquisa(t).ids.slice(0, 2); return { k: 'bolsa', tipo: t, ids, texto: ids.map(id => this.carta.get(id).f.nome).join(' e ') }; });
      const r = yield* this.escolhe(cheia ? 'A pesquisa de graça pede uma mão com menos de 4 cartas' : 'Interstellar Exploration: qual pesquisa você ganha?', [...l, { k: 'nao', texto: 'Dispensar a pesquisa', passa: true }], { k: 'guardar', sempre: true }); if (r.k === 'nao') return; if (r.k === 'descartar') { this.faz_descartar(r); continue; }
      this.trava('a próxima carta do baralho'); for (const id of r.ids) { const b = this.baralhos[this.carta.get(id).tipo]; b.splice(b.indexOf(id), 1); this.mao.push(id); } this.diz(`Pesquisa de graça: ${r.texto} (4Ih).`, { k: 'carta', id: r.ids[0] }); return;
    }
  }
  * salva(oque) { if (!this.temF('quantum') || !oque.startsWith('a caveira')) return yield* super.salva(oque); const d = this.d6('uma segunda tentativa'); this.diz(`Quantum Entanglement: o dado deu 1, e você rolou de novo. Saiu ${d}. ${d === 1 ? 'Falhou outra vez.' : 'Passou.'} (4Ii)`, { k: d === 1 ? 'dano' : 'perigo', dado: d }); return d !== 1; }
  get pesoVoto() { return this.temF('twcommander') ? 2 : 1; }
  get gastaLobby() { return this.temF('supremecult') ? 0 : 1; }
  * poeDisco(fim) { if (!this.temF('supremecult') || this.demitido) return yield* super.poeDisco(fim); this.legado.authority++; this.diz('Supreme Cult: o Seniority Disk foi para Authority (1D5b).', { k: 'politica' }); if (fim) yield* this.apura(true); }

  // ---------- a nave estelar (4D3) ----------
  /** O TW Thruster que levaria a nave, onde o isobank está. */
  get isoNo() { return this.p?.estelar ? this.p.estelar.no : super.isoNo; }
  /** O que falta para lançar a nave estelar: [{ t, ok, agora }]. */
  pedeEstelar() {
    const no = this.isoNo, b = this.isobanqueiro && this.ancoradas().find(x => x.c.id === this.banco.bernal), tw = no != null && this.gwEm(no, true);
    return [{ t: 'O isobank ser uma Bernal sua, ancorada', ok: !!b, agora: !this.banco ? 'ainda não há isobank' : !b ? 'ele é uma fábrica' : undefined }, { t: 'O seu TW Thruster funcionando no isobank, sem afterburn', ok: !!tw }, { t: 'Um Colonist melhorado no isobank', ok: no != null && this.colonosEm(no).some(x => this.melhorado(x.c.id)) }, { t: `${MINIMO} isótopos ou mais no isobank`, ok: this.isototal >= MINIMO, agora: `agora, ${this.isototal}` }, { t: 'Um contrato Exodus cumprido', ok: this.exodusFeito }, { t: 'Não haver Anarchy', ok: !this.anarquia }];
  }
  pil(k) { return k === ESTELAR ? 'Nave estelar' : super.pil(k); }
  podeSair(k, c, decom) { return k !== ESTELAR && super.podeSair(k, c, decom); }
  cabe(d, ...x) { return d !== ESTELAR && super.cabe(d, ...x); }
  limpaAno() { super.limpaAno(); this.estelarMoveu = false; }
  get naveNome() { return this.sel === ESTELAR ? 'a nave estelar' : super.naveNome; }
  get cartasNave() { return this.sel === ESTELAR ? this.p.estelar?.cartas ?? [] : super.cartasNave; }
  get naveMoveu() { return this.sel === ESTELAR ? this.estelarMoveu : super.naveMoveu; }
  get freteMotor() { if (this.sel === ESTELAR) return { id: ESTELAR, nome: 'Nave estelar', frete: true, estelar: true, pivo: 3, ab: this.queima && this.cofre > 0 ? 1 : 0 }; const m = super.freteMotor; return m && this.temF('wardenstar') ? { ...m, mais: 1 } : m; }
  get cartaTW() { return this.p.estelar?.cartas.find(c => this.carta.get(c.id).tipo === 'gw') ?? null; }
  naves() { const l = super.naves(), s = this.p.estelar; if (s) l.push({ nave: ESTELAR, no: s.no, nome: 'Nave estelar', motivo: s.partida ? `Ela cai em direção ao Sol, e sai do mapa no fim do ano ${s.partida}.` : this.estelarMoveu ? 'Já se moveu este ano.' : this.parada_(ESTELAR, this.cartaTW.id) }); return l; }
  travaMovimento() { if (this.sel !== ESTELAR) return super.travaMovimento(); const n = this.naves().find(x => x.nave === ESTELAR); return !n ? ['A nave estelar não existe mais.', '4D3'] : n.motivo ? [n.motivo, '4D3d'] : null; }
  livres(nao) {
    let l = super.livres(nao); const s = this.p.estelar; this.ponte(l);
    if (s) { const dela = id => s.cartas.some(c => c.id === id); l = l.filter(o => o.de !== ESTELAR && !(['colonia', 'gloria', 'crime'].includes(o.k) && o.id && dela(o.id))); if (this.sel === ESTELAR && !this.mov && !this.estelarMoveu && !s.partida) { if (this.queima) l.push({ k: 'queima', sim: true, texto: 'Nave estelar: voar sem afterburn, com net thrust 1' }); else if (this.cofre) l.push({ k: 'queima', texto: `Nave estelar: usar afterburn, net thrust 2, por 1 isótopo do cofre, que tem ${this.cofre}` }); else nao.push({ k: 'queima', texto: 'Nave estelar: usar afterburn', motivo: 'O afterburn gasta 1 isótopo do seu cofre, e ele está vazio.', regra: '4D3d' }); } }
    else if (!this.saiu && !this.naufragou && (this.banco || this.exodusFeito)) { const f = this.pedeEstelar().filter(x => !x.ok), o = { k: 'decolar', texto: 'Lançar a nave estelar' }; if (f.length) nao.push({ ...o, motivo: `Ainda falta: ${f.map(x => x.t[0].toLowerCase() + x.t.slice(1) + (x.agora ? ` (${x.agora})` : '')).join('; ')}.`, regra: '4D3a' }); else for (const x of this.colonosEm(this.isoNo)) if (this.melhorado(x.c.id)) l.push({ ...o, id: x.c.id, texto: `Lançar a nave estelar com ${this.face(x.c).nome}` }); }
    return l;
  }
  faz_queima(r) { this.queima = !r.sim; this.diz(this.queima ? 'A nave estelar vai usar afterburn no próximo movimento: net thrust 2, por 1 isótopo do cofre.' : 'A nave estelar volta a voar sem afterburn.', { k: 'motor' }); }
  faz_decolar(r) {
    const no = this.isoNo, tw = this.gwEm(no, true), ids = [...new Set([...this.suportesDe(tw.k, tw.c.id), tw.c.id, r.id])], cs = ids.map(id => { const k = this.ondeEsta(id), c = this.p[k].cartas.find(x => x.id === id); this.tira(k, id); this.limpa(k); return c; });
    this.p.estelar = { no, cartas: cs, ft: 0 }; this.voando = true; this.anarquia = true; this.queima = false; this.fimEstelar = this.ano + PRAZO_ESTELAR; const d = this.discos; this.discos = 1; this.sel = ESTELAR; this.cuboSel = null; this._mot = null;
    this.diz(`A nave estelar partiu de ${this.nome(no)} com ${lista(cs.map(c => this.face(c).nome))} e ${isos(this.isototal)}!`, { k: 'cumpriu', no }); this.diz(`${d > 1 ? `Saem ${plural(d - 1, 'Seniority Disk', 'Seniority Disks')}, e o último` : 'O último Seniority Disk'} fica 9 anos à frente: o jogo acaba no fim do ano ${this.fimEstelar}. Até lá, ela precisa sair do mapa. Enquanto ela voa há Anarchy, e o baralho Exodus fica fechado (4D3c).`, { k: 'evento' });
  }
  get anarquiaPresa() { return this.voando || this.naufragou; }
  /** O FINAO da nave estelar só se paga com isótopo que esteja no banco ou em LEO (4D3f). */
  formasFinao(epico) { if (this.sel !== ESTELAR || !this.mov || epico) return super.formasFinao(epico); return this.casas.flatMap(n => this.aqui(n)).filter(k => k !== ESTELAR && this.p[k].iso).map(k => ({ k: 'finao', v: 1, iso: k, texto: `Pagar FINAO: 1 isótopo de ${this.pil(k)}` })); }
  * move(r) { if (this.sel === ESTELAR && this.freteMotor.ab) { const s = this.estado(); this.mov = s; this.cofre--; this.diz(`Afterburn: 1 isótopo do cofre queimado. Restam ${this.cofre} seus, e ${this.isototal} ao todo (4D3d).`, { k: 'motor' }); } yield* super.move(r); }
  fimDoMove() { if (this.sel !== ESTELAR) return super.fimDoMove(); const s = this.p.estelar; this.estelarMoveu = true; this.queima = false; if (s) this.marcaViagem(s); super.fimDoMove(); this.confereEstelar(); if (s && this.p.estelar === s) this.naSaidaEstelar(s); }
  naSaidaEstelar(s) {
    if (!this.naSaida(s.no)) return; if (s.no === JSJ) { s.no = OBERTH; s.partida = this.ano + 2; this.diz(`A nave estelar cai em direção ao Sol. Ela liga o motor no ponto mais baixo, sem dado de perigo, e sai do mapa no fim do ano ${s.partida}, se o TW Thruster ainda funcionar (4D3g).`, { k: 'passo', no: OBERTH }); return; } this.sobe();
  }
  /** A nave estelar deixa o mapa. */
  sobe() {
    const s = this.p.estelar, n = this.isototal; if (n < MINIMO) { this.diz(`A nave estelar chegou à saída com ${isos(n)}, e precisa de ${MINIMO} para partir. Ela espera aqui: leve mais isótopos até ela (4D3a).`, { k: 'dano' }); return; } const g = s.cartas.filter(c => this.ehColono(c)), chips = Math.max(0, ...g.map(c => this.chipsDe(c.id).length));
    for (const c of s.cartas) if (c.gloria !== undefined) this.guardadas.push({ zona: c.gloria, vp: 1 }); this.saiu = { ano: this.ano, iso: n, chips, cartas: s.cartas.map(c => c.id) }; this.p.estelar = null; this.voando = false; this.banco = null; this.cofre = this.esp = 0; this.filho = this.filho && s.cartas.some(c => c.id === this.chips.heart?.id) ? null : this.filho; this.anarquia = false;
    this.diz(`A nave estelar Exodus deixou o Sistema Solar com ${isos(n)}: ${vpIso(n)} VP pelo combustível${chips ? `, ${chips} pelas melhorias do passageiro` : ''} e as medalhas. A Anarchy acabou (4E4).`, { k: 'cumpriu', no: s.no });
  }
  /** A nave estelar perdeu o motor? Então a viagem acabou (4D3i). */
  confereEstelar() {
    if (!this.voando || this.cartaTW) return; const s = this.p.estelar; for (const c of [...(s?.cartas ?? [])]) this.volta(ESTELAR, c); this.p.estelar = null; this.voando = false; this.naufragou = true; this.banco = null; this.cofre = this.esp = 0; if (this.sel === ESTELAR) this.sel = 'foguete'; this.diz('A nave estelar ficou sem o TW Thruster, e a viagem acabou. Os isótopos e as medalhas se perderam, e a Anarchy vai até o fim do jogo (4D3i).', { k: 'dano' });
  }
  ehReuniao(casa) { return this.fimEstelar ? this.ano === this.fimEstelar : super.ehReuniao(casa); }
  get reuniao() { const r = super.reuniao; return this.fimEstelar ? { ...r, ano: this.fimEstelar } : r; }
  * viraAno() { this.confereEstelar(); const s = this.p.estelar; if (s?.partida && this.ano >= s.partida && !this.parada_(ESTELAR, this.cartaTW.id)) this.sobe(); return yield* super.viraAno(); }

  // ---------- pontos e vitória (4E, 4G) ----------
  /** A partida das estrelas no fim do jogo, sem ninguém ter fugido antes (4E2f): null se não daria. */
  get partidaCalma() { const no = this.isoNo; if (this.voando || this.saiu || !this.isobanqueiro || this.isototal < MINIMO || !this.ancoradas().some(b => b.c.id === this.banco.bernal) || !this.gwEm(no, true)) return null; return { iso: this.isototal, chips: Math.max(0, ...this.emJogo().map(x => this.chipsDe(x.c.id).length)) }; }
  get partidaFeita() { return this.saiu ?? this.partidaCalma; }
  placar() {
    const p = super.placar(), poe = (k, nome, n, vp, como) => { p.l.push({ k, nome, n, vp, como }); p.total += vp; }, x = this.partidaFeita, g = this.tem4('vpgloria') && p.l.find(y => y.k === 'glorias'); if (g && g.n) { const v = g.n * this.tem4('vpgloria'); g.vp += v; p.total += v; g.como.push(`Fama: +${v}, 1 por glória`); }
    if (this.saiu || (this.isobanqueiro && !this.voando && this.ancoradas().some(b => b.c.id === this.banco.bernal))) poe('isobanker', 'Medalha de isobanker', 1, 4, ['O isobank é uma Bernal sua']);
    if (x) poe(ESTELAR, this.saiu ? 'A nave estelar saiu' : 'Nave estelar pronta para o fim do jogo', 1, vpIso(x.iso) + 8 + x.chips, [`${isos(x.iso)}: ${vpIso(x.iso)}`, 'Medalha de comando: 4', 'Medalha de propulsão: 4', ...(x.chips ? [`Melhorias de um Colonist: ${x.chips}`] : [])]); else if (this.voando) poe(ESTELAR, 'Nave estelar em voo', 1, 4, ['Medalha de propulsão: 4. O resto só vale se ela sair do mapa']); return p;
  }
  /** Nas reuniões, a partida para as estrelas pesa pela tabela do CEO (4G2b). */
  get vpConselho() { const v = super.vpConselho, x = this.partidaFeita, e = this.placar().l.find(y => y.k === ESTELAR); return v - (e?.vp ?? 0) + (x ? kpiIso(x.iso) : 0); }
  fechou() {
    const ex = this.exodusFeito, n = this.estrelas.length, x = !!this.partidaFeita, ok = ex && (n > 0 || x), tem = [ex && 'um contrato Exodus', n && plural(n, 'Future', 'Futures'), x && 'a partida da nave estelar'].filter(Boolean); return [ok, `o conselho quer um contrato Exodus cumprido e, além dele, um Future ou a partida da nave estelar. Você tem ${tem.length ? lista(tem) : 'nada disso'}.`];
  }
  nivel(vp) { if (this.cen.ceo) return super.nivel(vp); const s = this.saiu, c = s && Math.ceil(s.ano / 12); return { nome: s?.iso >= 18 ? c <= 5 ? 'Polynesian: vitória decisiva' : c <= 6 ? 'Columbus: vitória' : 'Viking: vitória por pouco' : 'Ainda não', prox: null }; }
  acaba() { if (this.voando) { this.diz('O jogo acabou com a nave estelar ainda no mapa. Houve um motim: você perde as medalhas de comando e de isobanker, e fica com a fama de mau pagador (4D3h).', { k: 'dano' }); if (!this.mau) { this.mau = true; this.mauVP = 6; } } super.acaba(); }
};
