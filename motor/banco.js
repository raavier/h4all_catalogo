// Módulo 4 completo, parte 1: o isótopo vira dinheiro, o isobank, o lado dourado dos contratos e o baralho Exodus (4A8, 4B1, 4D1, 4D2). Uma camada por cima dos Módulos 1, 2 e 4 com Futures.
import { ZONAS } from './mapa.js';
import { U, MAX_WET, abastece } from './regua.js';
import { plural } from './voo.js';
import { cadeias } from './cadeia.js';
import { ladosM2 } from './m2.js';
import { IDEO, TODAS } from './politica.js';

const aquas = n => plural(n, 'Aqua', 'Aquas'), isos = n => plural(n, 'isótopo', 'isótopos'), ou = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} ou ${l.at(-1)}` : l[0], NUNCA = { k: 'nao', texto: 'Não', passa: true };
/** Os reabastecimentos que dobram ou se repetem param aqui (4A8). */
export const TETO = { agua: 9, iso: 3 };

export const comBanco = Base => class extends Base {
  prepara() {
    this.banco = null; this.cofre = 0; this.esp = 0; this.monetizado = false; this.ouro = false; this.imperio = 0; this.teveCasa = false; this.domosVistos = new Set(); this.dirtBanco = []; this.rolouPerigo = false;
    super.prepara(); this.baralhosC.EX = this.embaralha(this.dados.m4x.pares.map(p => p[this.sorteia(2)]));
  }
  fonte() { const f = super.fonte(), x = this.dados.m4x, k = `_m4x_${f.cartas.length}`; return this.dados[k] ??= { ...f, cartas: [...f.cartas, ...x.ouro, ...x.exodus, ...x.colonos.map(ladosM2)] }; }
  * umTurno() { this.rolouPerigo = false; yield* super.umTurno(); }

  // ---------- o isobank (4D2) ----------
  get isobanqueiro() { return this.banco?.bernal != null; }
  /** O espaço onde o isobank está, ou null. */
  get isoNo() { const b = this.banco; return !b ? null : b.fab ?? this.todas().find(x => x.c.id === b.bernal)?.no ?? null; }
  /** Todos os isótopos do isobank: os seus e os dos especuladores (4E3a). */
  get isototal() { return this.cofre + this.esp; }
  get nomeBanco() { const b = this.banco; return !b ? '' : b.fab != null ? `a fábrica de ${this.nome(b.fab)}` : `a Bernal ${this.carta.get(b.bernal).f.nome}`; }
  /** Quantos Futures que partem para as estrelas você já cumpriu. */
  get adAstra() { return this.estrelas.filter(e => this.textoF(e.f).parte).length; }
  funda(b) {
    const novo = !this.monetizado, n = this.adAstra; this.banco = b; this.monetizado = true; this.cofre = 1 + 4 * n; this.esp = 0;
    this.diz(`${novo ? 'O isótopo virou dinheiro' : 'Há um isobank de novo'}: ${this.nomeBanco} é o isobank, e o seu cofre começa com ${isos(this.cofre)}${n ? `, 4 por Future que partiu para as estrelas` : ''}.${novo ? ' O FINAO deixa de custar Aquas: agora é 1 isótopo do cofre (4D1).' : ''} O baralho Exodus está aberto (4D2c).`, { k: 'cumpriu', no: this.isoNo });
  }
  /** O primeiro isótopo feito: os três baralhos viram de cabeça para baixo e passam para o lado dourado (4B1b). */
  viraOuro() {
    this.trava('os contratos dourados'); this.ouro = true; for (const b of Object.keys(this.baralhosC)) if (b !== 'EX') this.baralhosC[b] = this.baralhosC[b].reverse().map(id => this.dourado(id));
    this.diz('Os três baralhos de contrato viraram: a carta de baixo agora é a de cima, e todas mostram o lado dourado, mais difícil e com ícones melhores (4B1b).', { k: 'contrato' });
  }
  dourado(id) { return this.carta.get(id).ouro || this.carta.get(id).exodus ? id : `${id}v`; }
  perdeBanco(porque) { const n = this.cofre; this.banco = null; this.cofre = this.esp = 0; this.diz(`O isobank acabou: ${porque}.${n ? ` Você perdeu ${isos(n)} do cofre.` : ''} O próximo isótopo feito numa fábrica funda outro (4D2h).`, { k: 'dano' }); }
  /** O isobank acompanha o que existe: passa para a Bernal que usa a fábrica, desce para um Dirtside ou acaba. */
  confereBanco() {
    const b = this.banco; if (!b || this.p.estelar) return; if (b.fab != null) {
      if (!this.fabricas.has(b.fab)) { this.perdeBanco('a fábrica dele não existe mais'); return; } const x = this.bernalDe(b.fab); if (!x || x.home) return; this.banco = { bernal: x.c.id }; this.dirtBanco = this.dirtsides(x); this.diz(`O isobank subiu para ${this.nomeBanco}, servida por aquela fábrica. Você é o isobanker: a medalha vale 4 VP enquanto ela estiver ancorada (4D2f).`, { k: 'cumpriu', no: x.no }); return;
    }
    const x = this.todas().find(y => y.c.id === b.bernal); if (x) { if (x.c.ancora) this.dirtBanco = x.k === 'leo' ? [] : this.dirtsides(x); return; } const d = this.dirtBanco.find(n => this.fabricas.has(n)); if (d == null) { this.perdeBanco('a Bernal dele se perdeu, sem nenhum Dirtside para guardar os isótopos'); return; }
    this.banco = { fab: d }; this.diz(`A Bernal do isobank se perdeu. Os isótopos desceram para ${this.nomeBanco} (4D2h).`, { k: 'dano', no: d });
  }
  formaCasa(k) { super.formaCasa(k); this.teveCasa = true; const c = this.home; if (!this.banco && ['lofstrom', 'geo'].includes(this.carta.get(c.id).f.hab)) { this.funda({ bernal: c.id }); this.diz('Levar água para LEO ficou barato, e o Aqua perdeu valor. Os contratos ainda estão no lado azul: eles só viram com o primeiro isótopo feito numa fábrica.', { k: 'dinheiro' }); } }
  * arruma() {
    for (const b of this.ancoradas()) if (b.c.id === this.banco?.bernal && !b.home && !this.dirtsides(b).length) { this.diz(`${this.face(b.c).nome}, a Bernal do isobank, ficou sem Dirtside e saiu de serviço (4D2h).`, { k: 'dano' }); const k = this.solta(b); this.volta(k, this.cartaB(k)); this.limpa(k); this.ligaSozinho(); }
    this.confereBanco(); this.confereDomos(); yield* super.arruma(); this.confereBanco(); this.confereDomos();
  }
  /** Topographic Ocean: cada colônia nova num site submarino paga 4 Aquas. */
  confereDomos() { for (const n of this.colonias) if (!this.domosVistos.has(n)) { this.domosVistos.add(n); const v = 4 * this.tem4('colmar'); if (v && this.M.nos[n].site.sub) { this.p.leo.ft += v; this.diz(`Colônia nova no oceano de ${this.nome(n)}: +${aquas(v)}, pelo contrato cumprido.`, { k: 'dinheiro', no: n }); } } for (const n of this.domosVistos) if (!this.colonias.has(n)) this.domosVistos.delete(n); }
  podeSair(k, c, decom) { if (decom && c.id === this.banco?.bernal) return false; return super.podeSair(k, c, decom); }
  naves() { const f = this.banco?.fab, l = super.naves(); if (f != null) for (const n of l) if (!n.motivo && n.no === f && ((n.nave === 'cubo' && n.i == null) || (n.nave === 'cargueiro' && this.grande === f))) n.motivo = 'Esta fábrica é o isobank: ela guarda os isótopos e não sai do lugar.'; return l; }
  /** O isobanker guarda o privilégio e a renda da casa, mesmo com o Home Bernal solto (4D2g). */
  get guardaPriv() { return !this.home && this.teveCasa && this.isobanqueiro && !this.anarquia; }
  get priv() { return this.guardaPriv ? this.privCarta : super.priv; }
  temPriv(x) { return (this.guardaPriv && this.privCarta === x) || super.temPriv(x); }
  * abreAno() { if (!this.home && this.teveCasa && this.isobanqueiro) { this.p.leo.ft++; this.diz('O isobanker continua recebendo a renda da casa: +1 Aqua (4D2g).', { k: 'dinheiro' }); } yield* super.abreAno(); }

  // ---------- o FINAO em isótopo (4D1c) ----------
  /** Uma habilidade deixa o FINAO pela metade? Com o isótopo, isso vira pagar direto do banco. */
  meioFinao(epico) { return this.assistencia || this.promovido('finaoMeio') || (!!epico && this.promovido('apex')); }
  finaoTxt(n = 1) { return this.monetizado ? isos(n) : super.finaoTxt(n); }
  custoFinao(epico) { return epico && this.promovido('apex') ? this.finao >> 1 : this.finao; }
  /** O hibernation jar do lado 2 deixa pagar com tanques de qualquer stack. */
  get pagaLonge() { return false; }
  /** Dá para pagar um FINAO agora? */
  get podeFinao() { return this.formasFinao().length > 0; }
  formasFinao(epico) {
    const l = [], f = (de, texto) => l.push({ k: 'finao', v: 1, ...de, texto: `Pagar FINAO: ${texto}` }), ks = Object.keys(this.p).filter(k => this.p[k] && k !== 'estelar');
    if (!this.monetizado) { const n = this.custoFinao(epico); if (this.aquas >= n) f({}, aquas(n)); if (this.pagaLonge) for (const k of ks) if (k !== 'leo' && this.p[k].ft >= n) f({ de: k }, `${plural(n, 'tanque', 'tanques')} de ${this.pil(k)}`); return l; }
    if (this.banco && this.cofre) f({ iso: 'cofre' }, `1 isótopo do cofre, que tem ${this.cofre}`); const meio = this.meioFinao(epico), casa = k => k === 'leo' || this.p[k].no === this.M.leo; for (const k of ks) if (this.p[k].iso && (this.pagaLonge || (meio && casa(k)))) f({ iso: k }, `1 isótopo de ${this.pil(k)}`); return l;
  }
  pagaFinao(r, epico) {
    if (r.iso === 'cofre') { this.cofre--; this.esp++; return '1 isótopo, que foi do seu cofre para o dos especuladores,'; } if (r.iso) { this.ajusta(() => { this.p[r.iso].iso--; }); if (this.banco) this.esp++; const t = `1 isótopo de ${this.pil(r.iso)}`; if (r.iso !== this.nave) this.limpa(r.iso); return t; }
    const n = this.custoFinao(epico), k = r.de ?? 'leo'; this.ajusta(() => { this.p[k].ft -= n; }); const t = r.de ? `${plural(n, 'tanque', 'tanques')} de ${this.pil(k)}` : aquas(n); if (r.de && k !== this.nave) this.limpa(k); return t;
  }

  // ---------- reabastecer com o teto do Módulo 4 (4A8) ----------
  rende(n, vezes) { return n <= 0 || vezes <= 1 ? n * vezes : Math.max(n, Math.min(TETO.agua, n * vezes)); }
  rendeIso(no) { const dharma = this.temPriv('dharma') && this.gloriaNaCrew !== undefined && this.aqui(no).includes(this.crewEm()); return Math.min(TETO.iso, super.rendeIso(no) * (this.temAqui(no, 'scavenging') ? 2 : 1) * (dharma ? 2 : 1)) + this.tem4('isoposto'); }
  fazIso(no) { return super.fazIso(no) || this.tem4('isosite') > 0; }
  * op_refino(r) { yield* super.op_refino(r); if (this.tem4('isoposto') && this.isoTipo) yield* this.guardaAgua(r.no, 1, 'Isotope Fueling Station', true); }
  * op_isotopo(r) {
    let n = r.n; if (!this.banco && !this.p.estelar && !this.saiu) { n--; this.funda({ fab: r.no }); this.confereBanco(); } if (!this.ouro) this.viraOuro(); this.operou = true;
    if (n && this.temF('licscan')) { const q = yield* this.escolhe('LIC Scan: mandar 1 destes isótopos para o banco?', [{ k: 'scan', texto: `Mandar 1 para ${this.pil('leo')}` }, NUNCA], { k: 'guardar', sempre: true }); if (q.k === 'scan') { n--; this.daIso('LIC Scan', 1); } } if (n) yield* super.op_isotopo({ ...r, n });
  }
  daIso(nome, n) { const s = this.p.leo; s.iso = (s.iso || 0) + n; this.diz(`${nome}: +${isos(n)} em ${this.pil('leo')}.`, { k: 'dinheiro' }); }
  sugaAr(f) { return super.sugaAr(f) || this.tem4('trawler') > 0; }
  parou() { super.parou(); const f = this.p.foguete; if (this.sel === 'foguete' && f && this.tem4('isoaero') && this.M.nos[f.no].perigo === 'aerobrake' && f.cartas.some(c => this.carta.get(c.id).tipo === 'gw')) { this.ajusta(() => { f.iso = (f.iso || 0) + 1; }); this.diz('Atmospheric Iso-Refinery: o motor colheu 1 isótopo da atmosfera.', { k: 'agua' }); } }

  // ---------- ações livres do isobank ----------
  /** Quanto vale 1 isótopo em Aquas. */
  get cambio() { return this.temF('cartel') ? 12 : 10; }
  livres(nao) {
    const l = super.livres(nao), no = this.isoNo; if (!this.monetizado) return l; const leo = this.p.leo, v = this.cambio;
    if (no != null) {
      for (const k of this.aqui(no)) for (let n = 1; n <= (this.p[k].iso || 0); n++) l.push({ k: 'deposita', de: k, n, texto: `Isobank: guardar ${isos(n)} de ${this.pil(k)} no cofre` });
      const f = this.tq; if (f && f.no === no && !this.p.estelar && this.motores().some(m => m.iso)) for (let n = 1; n <= Math.min(this.cofre, Math.floor((MAX_WET - f.wet) / U)); n++) l.push({ k: 'saca', n, texto: `Isobank: pôr ${isos(n)} do cofre no tanque` });
    }
    const op = (m, o) => m ? nao.push({ ...o, motivo: m, regra: '4D1d' }) : l.push(o), ja = this.usos.has('cambio') && 'A troca é 1 por ano, e você já fez a deste.'; op(ja || (!leo.iso && `Não há isótopo em ${this.pil('leo')}. O do cofre não se vende: ele já é combustível da nave estelar.`), { k: 'cambio', vende: true, v, texto: `Vender 1 isótopo de ${this.pil('leo')} por ${aquas(v)}` });
    op(ja || (!this.banco && 'Não há isobank.') || (!this.esp && 'Os especuladores não têm nenhum isótopo.') || (this.aquas < v && `Custa ${aquas(v)}, e você tem ${this.aquas}.`), { k: 'cambio', v, texto: `Comprar 1 isótopo dos especuladores por ${aquas(v)}` });
    if (this.tem4('rival') && !this.usos.has('rival')) for (const b of this.ancoradas()) if (!b.home) for (const k of this.aqui(b.no)) if (this.p[k].iso) l.push({ k: 'rival', de: k, texto: `Rival Isobank: trocar 1 isótopo de ${this.pil(k)} por 6 Aquas` }); return l;
  }
  faz_deposita(r) { this.ajusta(() => { this.p[r.de].iso -= r.n; }); this.cofre += r.n; this.limpa(r.de); this.diz(`${isos(r.n)} no cofre do isobank: agora são ${this.cofre}, e ${this.isototal} ao todo. Daqui ${r.n > 1 ? 'eles só saem' : 'ele só sai'} para abastecer um GW ou TW Thruster ou pagar FINAO (4D2e).`, { k: 'dinheiro' }); }
  faz_saca(r) { const f = this.tq, m = this.mistura('iso'); this.cofre -= r.n; f.wet = abastece(f.wet, r.n).wet; this.diz(`O isobank abasteceu ${isos(r.n)}. Restam ${this.cofre} no cofre.${m}`, { k: 'agua' }); }
  faz_cambio(r) { this.usos.add('cambio'); if (r.vende) { this.p.leo.iso--; this.p.leo.ft += r.v; this.diz(`1 isótopo vendido por ${aquas(r.v)} (4D1d).`, { k: 'dinheiro' }); } else { this.p.leo.ft -= r.v; this.esp--; this.cofre++; this.diz(`1 isótopo comprado dos especuladores por ${aquas(r.v)}: o seu cofre tem ${this.cofre} (4D1d).`, { k: 'dinheiro' }); } }
  faz_rival(r) { this.usos.add('rival'); this.ajusta(() => { this.p[r.de].iso--; }); this.limpa(r.de); this.p.leo.ft += 6; this.diz('Rival Isobank: 1 isótopo por 6 Aquas.', { k: 'dinheiro' }); }

  // ---------- os contratos dourados e os Exodus (4B) ----------
  /** O baralho Exodus abre com o isobank e fecha enquanto a nave estelar voa. */
  get exodusAberto() { return (!!this.banco || !!this.saiu) && !this.p.estelar; }
  get baralhosQue() { return this.exodusAberto ? [...super.baralhosQue, 'EX'] : super.baralhosQue; }
  get exodusFeito() { return this.cumpridos.some(id => this.carta.get(id).exodus); }
  semContrato(b) {
    if (b === 'EX') return !this.exodusAberto ? this.p.estelar ? 'O baralho Exodus fica fechado enquanto a nave estelar voa (4D3c).' : 'O baralho Exodus está trancado. Ele abre quando existe um isobank (4B1c).' : this.semVaga(b);
    if (this.imperio === this.ano) return this.semVaga(b) ?? 'O Space Empire fechou os contratos comuns até o ano que vem. Só o baralho Exodus continua aberto (4F2f).'; return this.temF('exonet') ? this.semVaga(b) : super.semContrato(b);
  }
  quitou() { this._dono = this.cc; super.quitou(); if (this.ouro) for (const b in this.baralhosC) this.baralhosC[b] = this.baralhosC[b].map(id => this.dourado(id)); }
  get pesoMau() { const c = this.cc ?? this._dono; return this.mauVP ?? (c?.ouro || c?.exodus ? 6 : 3); }
  pegaFalta() { const ja = this.mau, n = this.pesoMau; super.pegaFalta(); if (!ja) this.mauVP = n; }
  get rendeF() { return super.rendeF + this.tem4('rendamais'); }
  get reserva() { return super.reserva + (this.tem4('discos') ? Math.max(0, 9 - this.claims.size) : 0); }
  get regras() { const r = super.regras; return { ...r, plasma: (r.plasma ? 1 : 0) + 2 * this.tem4('cinturao2'), ...(this.tem4('imunerad') ? { semCinto: () => true } : {}) }; }
  semFlare() { return this.tem4('imunerad') ? 'o Radiation Shield Prototype protege todas as suas naves.' : super.semFlare(); }
  * chegada(d, a) { if (d.t !== 'radhaz' || !this.tem4('imunerad')) return yield* super.chegada(d, a); this.diz('Radiation Shield Prototype: o Radiation Belt não faz nada, sem dado.', { k: 'perigo' }); return yield* super.chegada({ ...d, t: 'lagrange' }, a); }
  livreDe(no) { const n = this.M.nos[no]; if (n.tema === 'ring' && (this.tem4('ignora_ring') || this.tem4('aneis'))) return 'um contrato cumprido ensinou a passar pelos anéis'; if (n.perigo === 'aerobrake' && n.z === 1 && this.tem4('aerovenus')) return 'os dirigíveis de Venus conhecem esta atmosfera'; return super.livreDe(no); }
  ehLuna(n) { return super.ehLuna(n) && !(this.isoTipo && this.M.nos[n].site.tipo === this.isoTipo); }

  /** As glórias que alguém já pegou, da zona mais distante para a mais perto. */
  get zonaFeita() { return Math.max(-1, ...this.cen.glorias.filter(z => !this.glorias.has(z))); }
  lugarServe(p, no) {
    const l = super.lugarServe(p, no), n = this.M.nos[no], s = n.site, q = (t, ok) => l.push({ t, ok: !!ok }); if (p.espaco != null || p.volta || p.colonia || p.flybys || p.cintos) return l;
    if (p.isobanco) { q(this.banco ? `estar no isobank, ${this.nomeBanco}` : 'estar no isobank, que ainda não existe', no === this.isoNo); return l; } if (p.bernal) { const b = this.bernalEm(no); q('estar numa Bernal sua ancorada', b); if (p.fora) q('ser uma Bernal fora de casa', b && !b.home); } if (p.aerobrake) q('ser um espaço de aerobrake', n.perigo === 'aerobrake');
    if (p.mundos) q(`ser um site de ${ou(p.mundos.map(x => x.replace(':', '')))}`, p.mundos.some(x => s?.nome.startsWith(x))); if (p.alem != null) q(`ficar depois da zona de ${ZONAS[p.alem]}`, n.z > p.alem); if (p.zona != null) q(`ficar na zona de ${ZONAS[p.zona]}`, n.z === p.zona); if (p.foraz) q(`ficar fora das zonas de ${p.foraz.map(z => ZONAS[z]).join(', ')}`, !p.foraz.includes(n.z)); if (p.foraterra) q('ficar fora da zona de Earth', n.z !== 2); if (p.foramarte) q('ficar fora da zona de Mars', n.z !== 3);
    if (p.outro) q('ser outro lugar, e não o primeiro', !this.contrato?.visto.includes(no)); if (p.fabrica) q('ter uma fábrica sua', this.fabricas.has(no)); if (p.isotipo) q(this.isoTipo ? `ser de letra ${this.isoTipo}, a do seu isótopo` : 'ser da letra do seu isótopo, que só existe depois do GW Thruster', s && s.tipo === this.isoTipo); if (p.colsite) q('ter uma colônia sua', this.colonias.has(no));
    if (p.estrada) q('ter uma estrada de buggy até outra colônia', this.M.buggy.some(b => b.includes(no) && b.every(x => this.colonias.has(x)))); if (p.gloriamax) q(this.zonaFeita < 0 ? 'ficar na zona mais distante com a glória já pega, e ninguém pegou nenhuma' : `ficar na zona de ${ZONAS[this.zonaFeita]}, a mais distante com a glória já pega`, n.z === this.zonaFeita); if (p.lab) q('ser Dirtside de uma Bernal sua promovida', this.bernalDe(no)?.r); return l;
  }
  /** Os Colonists seus num lugar. */
  colonosEm(no) { return this.emJogo().filter(x => x.no === no); }
  melhorado() { return false; }
  nascidoFora(id) { const c = this.carta.get(id); return !!c.espacial && (!c.robo || this.emancipados); }
  pedeC() {
    const l = super.pedeC(), p = this.passoC, k = this.ondeC; if (!p || !k || this.contrato.falhou) return l; const no = this.p[k].no, g = this.colonosEm(no), ult = this.andou.at(-1)?.no === no && this.andou.length > 1;
    if (p.cintos) { const n = new Set(this.andou.slice(1).filter(x => this.M.nos[x.no].t === 'radhaz' && this.M.nos[x.no].z > p.alem).map(x => x.no)).size; l.push({ t: `entrar em ${p.cintos} Radiation Belts depois da zona de ${ZONAS[p.alem]} no mesmo ano`, ok: n >= p.cintos, agora: `${n} este ano` }); }
    if (p.aum) l.push({ t: 'ter ali um Colonist seu com alguma melhoria', ok: g.some(x => this.melhorado(x.c.id)) }); if (p.nascido) l.push({ t: 'ter ali um Colonist seu spaceborn ou promovido', ok: g.some(x => x.c.lado === 'r' || this.nascidoFora(x.c.id)) });
    if (p.chipjack) l.push({ t: 'ter ali dois Colonists seus, e um deles com alguma melhoria', ok: g.length > 1 && g.some(x => this.melhorado(x.c.id)) }); if (p.gw) l.push({ t: 'ter ali o seu GW ou TW Thruster funcionando', ok: !!this.gwEm(no) });
    if (p.buggy) l.push({ t: 'ter ali um robonaut de buggy funcionando', ok: this.aqui(no).some(q => this.platsDe(q).some(c => this.carta.get(c.id).tipo === 'robonaut' && this.face(c).plat.k.includes('buggy'))) });
    if (p.esporte) l.push({ t: 'entrar num perigo e rolar o dado, sem FINAO, neste ano', ok: this.rolouPerigo && this.andou.slice(1).some(x => this.M.nos[x.no].perigo) }, { t: 'pousar numa fábrica sua no mesmo ano', ok: ult && this.fabricas.has(no) });
    if (p.anel) l.push({ t: 'estar no seu Freighter', ok: k === 'cargueiro' }, { t: 'entrar no flyby de Saturn neste ano', ok: this.andou.slice(1).some(x => this.M.nos[x.no].nome === 'Flyby de Saturn') }, { t: 'parar numa caveira no mesmo ano', ok: ult && this.M.nos[no].perigo === 'crash' }); return l;
  }
  /** O GW ou TW Thruster que funciona neste lugar: { k, c }. */
  gwEm(no, tw) { return this.todas().find(x => x.no === no && x.k !== 'estelar' && this.carta.get(x.c.id).tipo === 'gw' && (!tw || x.c.lado === 'r') && this.opera(x.k, x.c.id)) ?? null; }
  /** O menor conjunto de suportes que faz esta carta funcionar. */
  suportesDe(k, id) { const l = cadeias(this.emStack(k), id, this.ctxDe(k)).filter(x => x.ok).map(x => [...new Set([...x.sup, ...x.radiadores])]).sort((a, b) => a.length - b.length); return l[0] ?? []; }

  // ---------- o que acontece ao cumprir um contrato novo ----------
  * ao_vira() { const l = this.guardadas.filter(g => g.vp === 1 && this.dados.rfg.glorias[g.zona] > 1); if (!l.length) { this.diz('Nenhuma glória sua estava virada para o lado de 1 VP.', { k: 'gloria' }); return; } const r = yield* this.escolhe('Qual glória passa a valer o preço cheio?', l.map((g, i) => ({ k: 'vira', i, texto: `${ZONAS[g.zona]}: de 1 para ${this.dados.rfg.glorias[g.zona]} VP` })), { k: 'guardar' }), g = l[r.i]; g.vp = this.dados.rfg.glorias[g.zona]; this.diz(`A glória de ${ZONAS[g.zona]} agora vale ${g.vp} VP.`, { k: 'cumpriu' }); }
  * ao_reivindica({ no }) { if (!this.claims.has(no) && !this.busted.has(no)) yield* this.poeClaim(no); }
  /** Um Colonist sai de serviço, sem crime. */
  sai_(x, porque) { const nome = this.face(x.c).nome; this.volta(x.k, x.c); this.limpa(x.k); this.ligaSozinho(); this.diz(`${nome} saiu de serviço: ${porque}.`, { k: 'carga' }); }
  * ao_perdeaum({ no }) { const l = this.colonosEm(no).filter(x => this.melhorado(x.c.id)); if (!l.length) return; const r = yield* this.escolhe('Cyborg Transhumans: qual Colonist melhorado sai?', l.map((x, i) => ({ k: 'dispensa', id: x.c.id, i, texto: this.face(x.c).nome })), { k: 'perder' }); this.sai_(l[r.i], 'foi com os Cyborg Transhumans'); }
  * ao_luna() { let n = 0; for (const no of [...new Set([...this.fabricas.keys(), ...this.colonias])]) if (this.M.nos[no].site.nome.startsWith('Luna')) { if (this.colonias.delete(no)) n++; if (this.fabricas.has(no)) { this.abandona(no); n++; } } if (n) { this.p.leo.ft += 8 * n; this.diz(`Luna virou um mundo verde: ${plural(n, 'peça saiu', 'peças saíram')} do mapa, e você recebeu ${aquas(8 * n)}.`, { k: 'dinheiro' }); } }
  * ao_baixagw({ no }) { const x = this.gwEm(no); if (x) { const ids = [...this.suportesDe(x.k, x.c.id), x.c.id], nomes = ids.map(id => this.face(this.p[x.k].cartas.find(c => c.id === id)).nome); for (const id of ids) this.volta(x.k, this.p[x.k].cartas.find(c => c.id === id)); this.limpa(x.k); this.ligaSozinho(); this.diz(`O motor ficou de exemplo no cometa, e a patente voltou para a mão: ${nomes.join(', ')}.`, { k: 'carga' }); } this.p.leo.ft += 12; this.diz('Daedalus Starship Research: +12 Aquas.', { k: 'dinheiro' }); }
  * ao_ergue({ no }) { const l = this.dados.m1.elevadores.map((e, i) => i).filter(i => !this.elev.has(i) && this.dados.m1.elevadores[i].includes(no)); if (!l.length) return; const r = yield* this.escolhe('Skyhook: que elevador nasce?', l.map(i => ({ k: 'erguer', i, texto: this.dados.m1.elevadores[i].map(n => this.nome(n)).join(' ↔ ') })), { k: 'guardar' }); yield* this.ergue(r.i); }
  * ao_comicio() {
    const antes = new Set(this.emJogo().map(x => x.c.id)), no = this.isoNo; if (!this.temFila() || !(yield* this.chega())) { this.diz('A fila não tinha ninguém para chamar.', { k: 'carga' }); return; } const novo = this.emJogo().find(x => !antes.has(x.c.id)); if (novo && no != null && novo.no !== no) { const k = this.aqui(no).find(k => k !== 'cargueiro') ?? this.destinos(no).find(d => d.startsWith('posto')); if (k) { this.tira(novo.k, novo.c.id); this.limpa(novo.k); const faz = !this.p[k]; this.cria(k, no); this.ajusta(() => this.p[k].cartas.push(novo.c)); if (faz) this.zera(k); this.diz(`${this.face(novo.c).nome} foi direto para o isobank.`, { k: 'carga' }); } }
    const l = this.emJogo().filter(x => x.c.id !== novo?.c.id); if (!l.length) return; const r = yield* this.escolhe('Spaceborn Political Rally: qual outro Colonist sai?', l.map((x, i) => ({ k: 'dispensa', id: x.c.id, i, texto: this.face(x.c).nome })), { k: 'perder' }); this.sai_(l[r.i], 'deu o lugar a quem chegou no comício');
  }
  * ao_chipjack({ no }) {
    const l = this.colonosEm(no).filter(x => this.melhorado(x.c.id)); if (!l.length) return; const r = yield* this.escolhe('Chipjack: qual Colonist melhorado é o alvo?', l.map((x, i) => ({ k: 'alvo', id: x.c.id, i, texto: this.face(x.c).nome })), { k: 'perder' }), x = l[r.i], nome = this.face(x.c).nome;
    const q = yield* this.escolhe(`${nome} volta para LEO, a não ser que você pague 8 Aquas`, [...(this.aquas >= 8 ? [{ k: 'paga8', texto: 'Pagar 8 Aquas' }] : []), { k: 'vai', texto: 'Deixar ir para LEO' }], { k: 'contrato', sempre: true }); if (q.k === 'paga8') { this.p.leo.ft -= 8; this.diz(`Você pagou 8 Aquas, e ${nome} fica.`, { k: 'dinheiro' }); return; }
    this.tira(x.k, x.c.id); this.limpa(x.k); (this.home ? this.cria('orbita', this.M.leo) : this.p.leo).cartas.push(x.c); this.ligaSozinho(); this.diz(`${nome} foi levado para LEO, com as melhorias.`, { k: 'carga' });
  }
  * ao_iso3b() { this.daIso('Contrato Exodus', 3); }
  * ao_iso3s({ no }) { yield* this.guardaAgua(no, 3, 'Contrato Exodus', true); }
  * ao_iso3s_deleg(q) { yield* this.ao_iso3s(q); const n = Math.min(2, Math.max(0, this.reserva)); if (!n) { this.diz('Seus cubos já estão em uso: nenhum delegado entra.', { k: 'politica' }); return; } const r = yield* this.escolhe(`Pôr ${plural(n, 'delegado', 'delegados')} em que ideologia?`, [...TODAS.map(i => ({ k: 'poe', i, texto: IDEO[i].nome })), { k: 'nao', texto: 'Nenhuma', passa: true }], { k: 'politica', sempre: true }); if (r.k === 'poe') for (let j = 0; j < n; j++) this.poeDeleg(r.i); }
  * ao_iso3b_troca() {
    yield* this.ao_iso3b(); const l = this.ancoradas().filter(b => !b.home); if (l.length < 2) return; const [a, b] = l, na = this.face(a.c).nome, nb = this.face(b.c).nome, r = yield* this.escolhe(`Trocar ${na} e ${nb} de lugar?`, [{ k: 'troca', texto: 'Trocar' }, NUNCA], { k: 'guardar', sempre: true }); if (r.k !== 'troca') return;
    const ca = this.p[a.k].cartas, cb = this.p[b.k].cartas, xa = a.c.ancora; a.c.ancora = b.c.ancora; b.c.ancora = xa; ca[ca.indexOf(a.c)] = b.c; cb[cb.indexOf(b.c)] = a.c; if (this.banco?.bernal === a.c.id) this.banco = { bernal: b.c.id }; else if (this.banco?.bernal === b.c.id) this.banco = { bernal: a.c.id }; this.marca(); this.diz(`${na} e ${nb} trocaram de lugar. O isobank fica onde estava.`, { k: 'carga' });
  }
  * ao_iso3s_dispensa(q) { yield* this.ao_iso3s(q); const l = this.emJogo(); if (!l.length) return; const r = yield* this.escolhe('Dispensar um Colonist? Não conta como crime, e outro chega no lugar.', [...l.map((x, i) => ({ k: 'dispensa', id: x.c.id, i, texto: this.face(x.c).nome })), { k: 'nao', texto: 'Ninguém', passa: true }], { k: 'guardar', sempre: true }); if (r.k === 'dispensa') this.sai_(l[r.i], 'você o dispensou'); }
  * ao_iso3b_frota() {
    yield* this.ao_iso3b(); const f = this.frete, no = this.p.leo.no, l = [...(f && f.c.lado !== 'r' ? [{ k: 'promove', texto: `Promover ${f.f.nome}` }] : []), ...(this.cubos < 7 ? [{ k: 'cubo', texto: `Ganhar uma Mobile Factory em ${this.nome(no)}` }] : [])]; if (!l.length) return; const r = yield* this.escolhe('Warden Proving Ground: o que você ganha?', l, { k: 'guardar', sempre: true });
    if (r.k === 'cubo') { this.moveis.push({ no, foi: true, cartas: [], ft: 0 }); this.diz(`Uma Mobile Factory nova em ${this.nome(no)}.`, { k: 'cumpriu' }); return; } f.c.lado = 'r'; this.diz(`${this.face(f.c).nome}: o seu Freighter foi promovido, e as suas fábricas agora voam (1B6).`, { k: 'cumpriu' }); for (const n of [...this.claims]) this.assenta(n);
  }
};
