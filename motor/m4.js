// Módulo 4, Exodus, primeira etapa: os contratos azuis e a política do solo (4A1, 4B, 4G). Uma camada por cima do Core e dos Módulos 1 e 2, com qualquer combinação deles.
import { ZONAS } from './mapa.js';
import { plural } from './voo.js';
import { comPolitica } from './politica.js';

const aquas = n => plural(n, 'Aqua', 'Aquas'), BARALHOS = ['IF', 'HU', 'EA'], MUNDO = { Venus: 'de Venus', Luna: 'de Luna', Mars: 'de Marte', Mercury: 'de Mercury' };
/** Os três baralhos de contrato e as duas ideologias de cada um (4A3g). */
export const PARES = { IF: ['individuality', 'freedom'], HU: ['honor', 'unity'], EA: ['equality', 'authority'] };
export const PRAZO = 6;

export const comModulo4 = Base => class extends comPolitica(Base) {
  prepara() {
    this.cumpridos = []; this.contrato = null; this.mau = false; this.anunciou = false; this.insights = 0; this.transp = []; this.andou = []; super.prepara(); this.limpaAno?.();
    this.baralhosC = Object.fromEntries(BARALHOS.map(b => [b, this.embaralha(this.dados.m4.cartas.filter(c => c.baralho === b).map(c => c.id))]));
  }
  fonte() { const f = super.fonte(), k = `_m4_${f.cartas.length}`; return this.dados[k] ??= { ...f, cartas: [...f.cartas, ...this.dados.m4.cartas] }; }

  // ---------- o contrato e onde ele está ----------
  ehContrato(c) { return this.carta.get(c?.id ?? c)?.tipo === 'contrato'; }
  get cc() { return this.contrato && this.carta.get(this.contrato.id); }
  /** O stack em que o contrato viaja, ou undefined se ele está na mão. */
  get ondeC() { return this.contrato ? this.ondeEsta(this.contrato.id) : undefined; }
  /** Quantas vezes você tem esta habilidade de contrato cumprido. */
  tem4(h) { return this.cumpridos.filter(id => this.carta.get(id).hab === h).length; }
  /** O que ainda se deve do adiantamento: o dobro dele, se o contrato nunca subiu (4B5e). */
  get alvoC() { return this.cc ? this.cc.adianta * (this.contrato.lancado ? 1 : 2) : 0; }
  get dividaC() { return this.contrato ? this.alvoC - this.contrato.pago : 0; }
  get atrasado() { return !!this.contrato && this.ano > this.contrato.fim; }
  get multaC() { return this.contrato ? Math.min(this.cc.multa, this.dividaC) : 0; }
  lancaveis() { const l = super.lancaveis(); return this.contrato && !this.ondeC && !this.contrato.falhou ? [...l, this.contrato.id] : l; }
  nomeDe(id, peso) { const c = this.contrato; return super.nomeDe(id, peso) + (this.ehContrato(id) && !c.lancado && c.pago >= this.cc.adianta ? ' (você já devolveu o adiantamento: lançar encerra o contrato)' : ''); }
  /** Lançado, o contrato deve só o adiantamento simples: se ele já foi pago, a dívida acaba na hora (4B5e). */
  * arruma() { if (this.contrato?.pago && this.dividaC <= 0) this.quitou(); yield* super.arruma(); }
  saiDaMao(id) { if (!this.ehContrato(id)) return super.saiDaMao(id); this.contrato.lancado = true; }
  podeSair(k, c, decom) { if (decom && this.ehContrato(c) && this.cc?.gente) return false; return super.podeSair(k, c, decom); }
  imuneExplosao(c) { return this.ehContrato(c) || super.imuneExplosao(c); }
  humanoEm(no) { const k = this.ondeC; return super.humanoEm(no) || (!!k && !!this.cc.gente && this.p[k].no === no); }
  volta(k, c) {
    if (!this.ehContrato(c)) return super.volta(k, c); this.tira(k, c.id); if (c.gloria !== undefined) { this.guardadas.push({ zona: c.gloria, vp: 1 }); this.diz(`A glória de ${ZONAS[c.gloria]} fica com você, mas só pelo lado de 1 VP (Lb).`, { k: 'gloria' }); }
    const x = this.contrato; if (!x || x.id !== c.id) return; x.etapa = 0; x.visto = []; x.site = null; x.decolou = false; if (this.cc.gente) { x.falhou = true; this.diz(`Havia gente em ${this.cc.f.nome}: o contrato não pode mais ser cumprido. A dívida é de ${aquas(this.dividaC)} (4B6a).`, { k: 'dano' }); } else this.diz(`${this.cc.f.nome} voltou para a mão. Dá para lançar de novo e recomeçar (4B6a).`, { k: 'contrato' });
  }
  perde(k, c, total) { if (!this.ehContrato(c)) return super.perde(k, c, total); const r = super.perde(k, c, total); return this.contrato?.falhou ? `${this.carta.get(c.id).f.nome} se perdeu` : r; }

  // ---------- o destino (4B4) ----------
  /** O passo que falta: as condições da carta ou a volta. */
  get passoC() { return this.contrato ? this.cc.regra[this.contrato.etapa] : null; }
  /** O que um lugar precisa ter para servir a este passo: [{ t, ok }]. Vale para qualquer espaço do mapa. */
  lugarServe(p, no) {
    const n = this.M.nos[no], s = n.site, l = [], q = (t, ok) => l.push({ t, ok: !!ok }); if (p.espaco != null) { q(`estar em ${this.nome(p.espaco)}`, no === p.espaco); return l; }
    if (p.volta) { q(this.home ? 'estar em LEO ou no Home Bernal' : 'estar em LEO', this.emCasa(no)); return l; }
    if (p.colonia) { const b = this.ancoradas?.().find(x => x.no === no && !x.home); q('ser uma colônia sua fora de casa', this.colonias.has(no) || b); if (this.contrato?.visto.length) q('ser uma colônia que ainda não recebeu o contrato', !this.contrato.visto.includes(no)); return l; }
    if (!p.site) return l; q('ser um site', s); const y = s ?? {};
    if (p.nome) q(`ser ${p.nome}`, y.nome === p.nome); if (p.mundo) q(`ser um site ${MUNDO[p.mundo]}`, y.nome?.startsWith(p.mundo)); if (p.sinodico) q('ser sinódico, de borda colorida', y.sinodico); if (p.tipo) q(`ser de letra ${p.tipo}`, y.tipo === p.tipo); if (p.tam) q(`ter tamanho ${p.tam} ou mais`, y.tam >= p.tam); if (p.tam1) q('ter tamanho 1', y.tam === 1); if (p.longe) q('ficar depois da zona de Marte, ou ter tamanho 9 ou mais', s && (n.z > 3 || s.tam >= 9));
    if (p.atm) q('ter atmosfera', y.atm); if (p.sub) q('ser submarino', y.sub); if (p.bio) q('ser de astrobiologia', y.bio); if (p.seco) q('não ter nenhuma gota', s && !s.agua); if (p.elevador) q('ser ponta de um elevador', this.dados.m1.elevadores.some(e => e.includes(no))); if (p.sinal) q('ser sinalizado no mapa', this.dados.m4.sinais.includes(y.nome)); if (p.gloria) q('ficar numa zona cuja glória ninguém pegou', this.glorias.has(n.z)); if (p.perigo) q('ter um espaço de perigo ao lado', s && this.M.viz[no].some(v => this.M.nos[v.para].perigo));
    if (p.inex) q('estar inexplorado: sem Claim e sem Busted', s && !this.claims.has(no) && !this.busted.has(no)); if (p.busted) q('estar Busted', this.busted.has(no)); return l;
  }
  /** Um lugar que serve por inteiro. */
  serveC(p, no) { const l = this.lugarServe(p, no); return l.length > 0 && l.every(x => x.ok); }
  get flybysC() { const p = this.passoC; return new Set(this.andou.filter(x => x.fly && !(this.M.nos[x.no].z <= p?.alem)).map(x => x.no)).size; }
  /** Tudo o que o passo de agora pede, com o que já está certo. */
  pedeC() {
    const c = this.contrato, p = this.passoC; if (!p || c.falhou) return []; const k = this.ondeC, no = k && this.p[k].no, l = []; if (!k) return [{ t: 'o contrato estar no mapa: lance-o com um Boost', ok: false }];
    const foi = x => this.andou.some(y => y.no === x);
    if (p.flybys) l.push({ t: `entrar em ${p.flybys} espaços de flyby diferentes${p.alem != null ? ` depois da zona de ${ZONAS[p.alem]}` : ''} no mesmo ano`, ok: this.flybysC >= p.flybys, agora: `${this.flybysC} este ano` }); else if (p.entra != null) l.push({ t: `entrar em ${this.nome(p.entra)}`, ok: foi(p.entra) }); else if (p.trecho) { const [a, b] = p.trecho, i = this.andou.findIndex(y => y.no === a); l.push({ t: `passar por ${this.nome(a)} e, no mesmo ano, chegar a ${this.nome(b)}`, ok: i >= 0 && this.andou.slice(i).some(y => y.no === b) }); } else if (p.decola) l.push({ t: `decolar de ${this.nome(c.site)} com o contrato`, ok: !!c.decolou }); else for (const x of this.lugarServe(p, no)) l.push({ ...x, t: x.t, agora: x.ok ? undefined : `está em ${this.nome(no)}` });
    if (p.gente) l.push({ t: 'ter a Crew ou um Colonist humano no mesmo lugar', ok: this.p[this.crewEm()]?.no === no || this.emJogo?.().some(x => x.no === no && this.ehHumano(x.c)) });
    if (p.planta) for (const [t, nome] of [['robonaut', 'um robonaut'], ['refinery', 'uma refinery']]) l.push({ t: `ter ali ${nome} funcionando`, ok: this.aqui(no).some(q => this.p[q].cartas.some(y => this.carta.get(y.id).tipo === t && this.opera(q, y.id))) }); return l;
  }
  get prontoC() { const l = this.pedeC(); return l.length > 0 && l.every(x => x.ok); }
  get ultimaC() { return !!this.contrato && this.contrato.etapa === this.cc.regra.length - 1; }
  passou(de, para) { super.passou(de, para); const k = this.ondeC; if (!k || k !== this.nave) return; const n = this.M.nos[para]; this.andou.push({ no: para, fly: !!n.flyby && !(n.azul && this.season !== 'blue') }); if (this.contrato.site === de) this.contrato.decolou = true; }
  faz_cumprir() {
    const c = this.contrato, x = this.cc, k = this.ondeC, no = this.p[k].no, ult = this.ultimaC; if (this.p[k].glitch) { this.gatilho([k], 'anunciar o contrato'); if (this.contrato !== c || this.ondeC !== k || !this.prontoC) { this.diz('Sem a carta perdida, o passo do contrato não conta.', { k: 'dano' }); return; } }
    c.visto.push(no); c.etapa++; if (!ult) { if (x.regra[c.etapa].decola) { c.site = no; c.decolou = false; } this.diz(`${x.f.nome}: uma parte cumprida em ${this.nome(no)}. Falta ${this.faltaC()} (4B4d).`, { k: 'contrato', no }); return; }
    const carta = this.p[k].cartas.find(y => y.id === c.id); this.tira(k, c.id); if (carta.gloria !== undefined) { this.guardadas.push({ zona: carta.gloria, vp: 1 }); this.diz(`A glória de ${ZONAS[carta.gloria]} fica com você, pelo lado de 1 VP.`, { k: 'gloria' }); } this.cumpridos.push(c.id); this.contrato = null; this.limpa(k); this.ligaSozinho();
    this.diz(`Contrato cumprido: ${x.f.nome}, +${x.vp} VP.${c.pago ? ` As multas pagas, ${aquas(c.pago)}, não voltam.` : ''}${x.hab ? ` Você ganhou ${this.dados.m4.hab[x.hab][0]}.` : ''} Já dá para pegar outro (4B4f).`, { k: 'cumpriu', no }); const din = +/^aquas(\d+)$/.exec(x.ao)?.[1]; if (din) { this.p.leo.ft += din; this.diz(`${x.f.nome}: +${din} Aquas.`, { k: 'dinheiro' }); } else if (x.ao) this.fila4.push({ t: x.ao, no });
  }
  /** O próximo passo, em palavras. */
  faltaC() { const p = this.passoC; return !p ? '' : p.volta ? 'voltar' : p.decola ? 'decolar deste site com o contrato' : p.espaco != null ? `chegar a ${this.nome(p.espaco)}` : p.colonia ? 'outra colônia' : 'o próximo lugar'; }

  // ---------- o que acontece ao cumprir ----------
  * ao_cortes() { yield* this.cortes('Budget Cuts, por esconder o fugitivo', { k: 'evento' }); }
  * ao_drogas({ no }) {
    const r = yield* this.escolhe('O contrabando foi descoberto. O que você perde?', [...(this.aquas >= 4 ? [{ k: 'paga4', texto: 'Perder 4 Aquas' }] : []), { k: 'perdeColonia', texto: `Perder a colônia em ${this.nome(no)}` }], { k: 'contrato', sempre: true }); if (r.k === 'paga4') { this.p.leo.ft -= 4; this.diz('Você perdeu 4 Aquas.', { k: 'dinheiro' }); return; }
    if (!this.colonias.delete(no)) { const b = this.ancoradas().find(x => x.no === no); this.solta(b); this.colonias.delete(this.perto(no).find(n => this.colonias.has(n))); } this.diz(`A colônia em ${this.nome(no)} acabou.`, { k: 'dano' });
  }
  * ao_protege({ no }) {
    this.busted.add(no); this.diz(`${this.nome(no)} virou reserva: fica Busted.`, { k: 'dano', no }); const n = Math.min(2, Math.max(0, this.reserva)); if (!n) { this.diz('Seus 7 cubos já estão em uso: nenhum delegado entra.', { k: 'politica' }); return; }
    const r = yield* this.escolhe(`Pôr ${plural(n, 'delegado', 'delegados')} em que ideologia?`, [...Object.keys(this.deleg).map(i => ({ k: 'poe', i, texto: this.nomeIdeo(i) })), { k: 'nao', texto: 'Nenhuma', passa: true }], { k: 'politica', sempre: true }); if (r.k === 'poe') for (let j = 0; j < n; j++) this.poeDeleg(r.i);
  }
  nomeIdeo(i) { return i[0].toUpperCase() + i.slice(1); }
  * ao_colmeia({ no }) {
    this.busted.delete(no); const q = this.chance(no, no); let ok = q.certo; if (!ok) for (let j = 0; j < 2 && !ok; j++) { const d = this.d6('um dado de prospecção'); ok = d - q.desc <= q.tam; this.diz(`${this.nome(no)}${j ? ', segunda tentativa' : ''}: saiu ${d}. ${ok ? 'Sucesso' : 'Falhou'}: precisa ser ${q.alvo} ou menos.`, { k: 'dado', dado: d }); } if (ok) yield* this.poeClaim(no); else { this.busted.add(no); this.diz(`${this.nome(no)} volta a ficar Busted.`, { k: 'dano' }); }
  }

  // ---------- pegar um contrato, no fim do Fundraise (4B3, 4G1) ----------
  /** Os baralhos de contrato que existem agora. */
  get baralhosQue() { return BARALHOS; }
  /** O que impede pegar qualquer contrato deste baralho, seja qual for a lei. */
  semVaga(b) { return this.contrato ? 'Você já tem um contrato. Só se pega outro depois de cumprir ou quitar este.' : this.anarquia ? 'Na Anarchy ninguém fecha contratos (4B3b).' : !this.baralhosC[b].length ? 'O baralho acabou.' : null; }
  /** Por que não se pega contrato deste baralho agora, ou null. */
  semContrato(b) {
    const v = this.semVaga(b); if (v || PARES[b].includes(this.lei)) return v;
    const p = PARES[b].map(i => this.nomeIdeo(i)).join(' ou '); if (this.tem4('connections')) return PARES[b].some(i => this.deleg[i]) ? null : `Com Connections, basta um delegado seu em ${p}. Você não tem nenhum lá.`;
    return `A lei ativa precisa ser ${p}, e é ${this.nomeIdeo(this.lei)}. Num Fundraise, seus delegados podem mudar isso.`;
  }
  /** Por que este contrato não serve, mesmo com o baralho aberto. */
  semEste(id) { return this.carta.get(id).gente && this.mau ? 'Ele leva gente, e com a sua fama de mau pagador ninguém embarca (4B6c).' : null; }
  * depoisDoFundraise() {
    yield* super.depoisDoFundraise(); let l = this.baralhosQue.filter(b => !this.semContrato(b)), trocou = false; if (!l.length) return;
    for (;;) {
      const o = l.flatMap(b => { const id = this.baralhosC[b][0], c = this.carta.get(id), m = this.semEste(id); return [...(m ? [] : [{ k: 'aceita', b, id, texto: `Aceitar ${c.f.nome}: +${aquas(c.adianta)} já` }]), ...(trocou || this.baralhosC[b].length < 2 ? [] : [{ k: 'troca', b, id, texto: `Descartar ${c.f.nome} e ver o próximo` }])]; });
      const r = yield* this.escolhe('Pegar um contrato?', [...o, { k: 'nao', texto: 'Nenhum agora', passa: true }], { k: 'contrato', sempre: true, baralhos: l }); if (r.k === 'nao') return;
      if (r.k === 'troca') { this.trava('o próximo contrato do baralho'); const q = this.baralhosC[r.b]; q.push(q.shift()); trocou = true; l = [r.b]; this.diz(`${this.carta.get(r.id).f.nome} foi para o fundo. O próximo é ${this.carta.get(q[0]).f.nome} (4B3d).`, { k: 'contrato' }); continue; }
      const c = this.carta.get(r.id); this.trava('o próximo contrato do baralho'); this.baralhosC[r.b].shift(); this.contrato = { id: r.id, b: r.b, fim: this.ano + PRAZO, pago: 0, lancado: false, etapa: 0, visto: [], site: null, decolou: false, falhou: false }; this.p.leo.ft += c.adianta; this.diz(`Contrato aceito: ${c.f.nome}. Você recebeu ${aquas(c.adianta)} e tem até o fim do ano ${this.contrato.fim} (4G1).`, { k: 'cumpriu' }); return;
    }
  }

  // ---------- atraso e dívida (4B5) ----------
  * abreAno() {
    this.anunciou = false; this.insights = 0; this.transp = []; const k0 = this.ondeC; this.andou = k0 ? [{ no: this.p[k0].no, fly: false }] : []; yield* super.abreAno(); const c = this.contrato; if (!c || this.ano <= c.fim) return; const nome = this.cc.f.nome, primeira = this.ano === c.fim + 1;
    if (primeira) this.diz(`${nome} venceu no ano ${c.fim}. A partir de agora, todo ano ou você paga a multa de ${aquas(this.cc.multa)}, ou fica em falta (4B5).`, { k: 'dano' }); if (primeira && (yield* this.temSeguro(`a primeira multa de ${nome}, de ${aquas(this.multaC)}`))) { const m = this.multaC; c.pago += m; this.diz(`Mishap Insurance: o seguro pagou a primeira multa, de ${aquas(m)} (4B5b).`, { k: 'dinheiro' }); this.quitou(); return; }
    if (c.falhou) return; const m = this.multaC, r = yield* this.escolhe(`${nome} está atrasado: pagar a multa deste ano?`, [...(this.aquas >= m ? [{ k: 'paga', n: m, texto: `Pagar ${aquas(m)}` }] : []), { k: 'falta', texto: 'Não pagar, e ficar em falta' }], { k: 'contrato', sempre: true, multa: m }); if (r.k === 'paga') { this.paga(m); return; }
    c.falhou = true; const k = this.ondeC; if (k) { this.tira(k, c.id); this.limpa(k); this.ligaSozinho(); } this.diz(`${nome} ficou em falta: não pode mais ser cumprido. A dívida é de ${aquas(this.dividaC)} (4B5d).`, { k: 'dano' }); this.pegaFalta();
  }
  paga(m) { this.p.leo.ft -= m; this.contrato.pago += m; this.diz(`Multa de ${this.cc.f.nome}: ${aquas(m)}. Faltam ${aquas(this.dividaC)} para quitar.`, { k: 'dinheiro' }); this.quitou(); }
  quitou() { if (this.dividaC > 0) return; const c = this.contrato, k = this.ondeC, nome = this.cc.f.nome; if (k) { this.tira(k, c.id); this.limpa(k); this.ligaSozinho(); } this.baralhosC[c.b].push(c.id); this.contrato = null; this.diz(`${nome}: dívida quitada. O contrato acabou sem ser cumprido, mas já dá para pegar outro (4B5e).`, { k: 'contrato' }); this.pegaFalta(); }
  /** A ficha de mau pagador: −3 VP, e no CEO ela pesa como uma fatalidade (4G2a). */
  get pesoMau() { return 3; }
  pegaFalta() { if (this.mau) return; this.mau = true; if (this.cen.ceo) this.fatalidades++; this.diz(`Você ganhou a fama de mau pagador: −${this.pesoMau} VP, e nenhum contrato com gente${this.cen.ceo ? '. O conselho também soma 3 à próxima cobrança' : ''} (4B6).`, { k: 'dano' }); }
  faz_quitar(r) { this.usos.add('quitar'); this.paga(r.n); }

  // ---------- habilidades dos contratos cumpridos ----------
  /** O contrato criminoso a bordo deixa cometer crimes no próprio stack (4B2e). */
  get felonia() { const k = this.ondeC; return !!k && !!this.cc.felony && !this.contrato.falhou && (k === this.tanque || k === this.crewEm()); }
  calma(f) { this.anarquia = false; try { return f(); } finally { this.anarquia = true; } }
  get priv() { return this.anarquia && this.tem4('secured') ? this.calma(() => super.priv) : super.priv; }
  temPriv(x) { if (x === 'powersat' && this.tem4('push')) return true; if (x === 'felonious' && (this.tem4('suicidio') || this.felonia)) return true; if (this.anarquia && this.tem4('secured')) return x === 'felonious' || this.calma(() => super.temPriv(x)); return super.temPriv(x); }
  get escudo() { return super.escudo + 2 * this.tem4('shielded'); }
  semCortes() { return this.tem4('bailout') ? 'o seu contrato com Bailout protege a mão (4B2f).' : super.semCortes(); }
  descProsp(no) { return super.descProsp(no) + (this.M.nos[no].site?.nome.startsWith('Mercury') ? this.tem4('mercurio') : 0); }
  /** Por que este perigo não pede dado, ou null. */
  livreDe(no) {
    const n = this.M.nos[no]; if (n.tema === 'spin' && this.tem4('ignora_spin')) return 'um contrato cumprido ensinou a passar por aqui'; if ((n.tema === 'outburst' || n.tema === 'ice') && this.tem4('ignora_outburst_ice')) return 'um contrato cumprido ensinou a passar por aqui';
    if (n.perigo === 'aerobrake' && this.tem4('aeroleo') && this.M.viz[no].some(v => v.para === this.M.leo)) return 'o caminho de volta a LEO já é conhecido'; if (n.perigo === 'crash' && this.tem4('vizinhas') && !this.usos.has('vizinhas') && this.M.viz[no].some(v => this.fabricas.has(v.para))) return 'há uma fábrica sua ao lado, e a passagem é conhecida'; return null;
  }
  ignorou(no, nome) { const m = this.livreDe(no); if (/fábrica sua/.test(m)) this.usos.add('vizinhas'); this.diz(`${nome}: sem dado, porque ${m} (4B2f).`, { k: 'perigo' }); }
  get regras() { const e = this.tem4('elevadores') && new Set(this.dados.m1.elevadores.flat()); return { ...super.regras, semPerigo: no => !!this.livreDe(no), ferrovia: !!this.tem4('ferrovia'), plasma: !!this.tem4('plasma'), semLanderEm: no => !!e && e.has(no) && this.fabricas.has(no) }; }
  outrasSaidas() { const l = super.outrasSaidas(), k = this.ondeC; return k && k === this.nave && this.cc.tophat && !this.contrato.falhou && !this.usos.has('tophat') ? [...l, { k: 'tophat', texto: 'Passar de graça: quem paga é o passageiro', v: 2 }] : l; }
  usaSaida(oque) { this.usos.add('tophat'); this.diz(`O passageiro de ${this.cc.f.nome} pagou pela segurança: sem dado e sem FINAO. É 1 vez por ano (4B2e).`, { k: 'perigo' }); return true; }
  inspira() { super.inspira(); for (const b of this.baralhosQue) { const q = this.baralhosC[b]; if (q.length > 1) q.push(q.shift()); } }

  // ---------- ações livres ----------
  /** Os pares de lugares que o Transport liga: estradas de buggy e Bernal com Dirtside. */
  pares4() { return [...this.M.buggy, ...(this.ancoradas?.() ?? []).flatMap(b => this.dirtsides(b).map(n => [b.no, n]))]; }
  livres(nao) {
    let l = super.livres(nao).filter(o => o.k !== 'fogg' || !this.ehContrato(o.id)); const c = this.contrato;
    if (this.felonia && !this.tem4('suicidio') && !this.anarquia && this.privCarta !== 'felonious') l = l.filter(o => o.k !== 'crime' || this.ondeEsta(o.id ?? this.crew.id) === this.ondeC);
    if (c) {
      const x = this.cc, k = this.ondeC, ult = this.ultimaC; if (!c.falhou) { const o = { k: 'cumprir', risco: !!(k && this.p[k].glitch), texto: ult ? `Cumprir o contrato ${x.f.nome}: +${x.vp} VP` : `Anunciar esta parte do contrato ${x.f.nome}` }, f = this.pedeC().filter(y => !y.ok); if (!f.length) l.push(o); else nao.push({ ...o, motivo: `Falta ${f.map(y => y.t).join('; ')}.`, regra: '4B4' }); }
      else { const n = Math.min(this.multaC, this.aquas), o = { k: 'quitar', n, texto: `Pagar ${aquas(n)} da dívida de ${x.f.nome}` }, m = !this.atrasado ? `A cobrança só começa depois do ano ${c.fim}.` : this.usos.has('quitar') ? 'Você já pagou a parte deste ano.' : !n ? 'Você não tem Aquas.' : null; if (m) nao.push({ ...o, motivo: m, regra: '4B5' }); else l.push(o); }
      const s = k && this.p[k], ca = s?.cartas.find(y => y.id === c.id), z = s && this.M.nos[s.no].z; if (s && x.gente && this.M.nos[s.no].site && this.glorias.has(z) && ca.gloria === undefined) l.push({ k: 'gloria', zona: z, id: c.id, texto: `Pegar a glória de ${ZONAS[z]} com ${x.f.nome}` });
    }
    const q = this.tem4('insight'); if (q) { const m = this.operou ? 'O Insight vem antes da pesquisa, e a operação deste ano já foi.' : this.insights >= q ? 'Você já usou o Insight este ano.' : this.mao.length >= 4 && !this.temPriv('skunkworks') ? 'Com a mão cheia você não pode pesquisar.' : !this.tipos.some(t => this.baralhos[t].length && !this.pesquisa(t).motivo) ? 'Você não tem Aquas para pesquisar depois.' : null; for (const t of this.tipos) if (this.baralhos[t].length > 1) { const o = { k: 'insight', tipo: t, texto: `Insight: mandar ${this.carta.get(this.baralhos[t][0]).f.nome} para o fundo` }; if (m) { nao.push({ ...o, texto: 'Insight: trocar a carta de cima de um baralho', motivo: m, regra: '4B2f' }); break; } l.push(o); } }
    if (this.tem4('transport')) for (const par of this.pares4()) for (const [a, b] of [par, [...par].reverse()]) {
      const ch = [...par].sort().join('-'); if (!this.transp.includes(ch) && this.transp.length >= this.tem4('transport')) continue; for (const k of this.aqui(a)) { const s = this.p[k]; for (const d of this.destinos(b, k)) { const t = `${this.pil(k)} → ${this.pil(d)}, por Transport até ${this.nome(b)}`; for (const y of s.cartas) if (this.podeSair(k, y) && this.cabe(d, this.face(y).massa, b, y)) l.push({ k: 'carta', id: y.id, de: k, para: d, no: b, via: ch, risco: !!(s.glitch || this.p[d]?.glitch), texto: `${this.face(y).nome}: ${t}` }); for (let n = 1; n <= s.ft && this.cabe(d, n, b); n++) l.push({ k: 'ft', de: k, para: d, no: b, n, via: ch, texto: `${plural(n, 'tanque', 'tanques')}: ${t}` }); } }
    } return l;
  }
  marcaVia(r) { if (r.via && !this.transp.includes(r.via)) this.transp.push(r.via); }
  faz_carta(r) { this.marcaVia(r); super.faz_carta(r); }
  faz_ft(r) { this.marcaVia(r); super.faz_ft(r); }
  faz_insight(r) { this.trava('a próxima carta do baralho'); const b = this.baralhos[r.tipo]; b.push(b.shift()); this.insights++; this.anunciou = true; this.diz(`Insight: agora a de cima é ${this.carta.get(b[0]).f.nome}. Você anunciou uma pesquisa, e a operação deste ano é ela (4B2f).`, { k: 'carta', id: b[0] }); }
  faz_gloria(r) { if (!this.ehContrato(r.id)) return super.faz_gloria(r); const c = this.p[this.ondeC].cartas.find(x => x.id === r.id); c.gloria = r.zona; this.glorias.delete(r.zona); this.diz(`${this.cc.f.nome} pegou a glória de ${ZONAS[r.zona]}: 1 VP aqui, ${this.dados.rfg.glorias[r.zona]} VP se voltar para casa (G5).`, { k: 'cumpriu' }); }
  operacoes(nao) {
    const l = super.operacoes(nao); if (!this.anunciou || this.operou) return l; if (!l.some(o => o.k === 'pesquisar')) { this.anunciou = false; return l; } const fica = l.filter(o => o.livre || o.k === 'pesquisar'); for (const o of l) if (!fica.includes(o) && !nao.some(x => x.k === o.k)) nao.push({ ...o, motivo: 'Você usou o Insight, que anuncia uma pesquisa. A operação deste ano tem de ser ela.', regra: '4B2f' }); return fica;
  }

  // ---------- pontos (4E2) ----------
  placar() {
    const p = super.placar(), poe = (k, nome, n, vp, como) => { p.l.push({ k, nome, n, vp, como }); p.total += vp; }, v = this.cumpridos.map(id => this.carta.get(id)); if (v.length) poe('contratos', 'Contratos cumpridos', v.length, v.reduce((a, c) => a + c.vp, 0), v.map(c => `${c.f.nome}: ${c.vp}`));
    const g = this.contrato && this.ondeC && this.p[this.ondeC].cartas.find(c => c.id === this.contrato.id).gloria; if (g != null) { const x = p.l.find(y => y.k === 'glorias'); x.n++; x.vp++; x.como.push(`${ZONAS[g]}: 1, e ${this.dados.rfg.glorias[g]} se ${this.cc.f.nome} voltar para casa`); p.total++; }
    if (this.contrato) poe('divida', 'Contrato em aberto', 0, -this.dividaC, [`${this.cc.f.nome}: −1 por Aqua que falta devolver${this.contrato.lancado ? '' : ', em dobro porque nunca foi lançado'}. Some quando você o cumprir`]); if (this.mau) poe('mau', 'Fama de mau pagador', 0, -this.pesoMau, []); return p;
  }
  /** A dívida e a fama se acertam no fim do jogo (4E2). Nas reuniões, o calote já pesa como fatalidade (4G2a). */
  get vpConselho() { const p = this.placar(); return p.total - p.l.filter(x => x.k === 'divida' || x.k === 'mau').reduce((a, x) => a + x.vp, 0); }
  acaba() { if (this.contrato) { this.diz(`O jogo acabou com ${this.cc.f.nome} sem cumprir: −${this.dividaC} VP.`, { k: 'dano' }); if (!this.mau) { this.mau = true; this.diz(`E fica a fama de mau pagador: −${this.pesoMau} VP (4E2c).`, { k: 'dano' }); } } super.acaba(); }
};
