// A assembleia política no solo (Módulo 0, variante 4G3): ideologias, delegados, leis, Lobby e votação. Uma camada que o Módulo 4 usa.
import { plural } from './voo.js';

const aquas = n => plural(n, 'Aqua', 'Aquas'), deleg = n => plural(n, 'delegado', 'delegados');
/** O anel da assembleia, na ordem do tabuleiro: cada uma é vizinha da anterior, da seguinte e do centro. */
export const RODA = ['individuality', 'freedom', 'honor', 'unity', 'authority', 'equality'];
export const IDEO = {
  individuality: { nome: 'Individuality', cor: 'cinza', lei: 'Launch Contracts', faz: 'Lançar é ação livre: não gasta a operação do ano.', regra: '4G3c', conta: 'cada peça sua em sites com lander burn perigoso' },
  freedom: { nome: 'Freedom', cor: 'vermelho', lei: 'Free Trade Act II', faz: 'Num Free Market, você pode vender 2 cartas em vez de 1.', regra: '4G3h', conta: 'cada fábrica sua' },
  honor: { nome: 'Honor', cor: 'branco', lei: 'Paleoconservative Directive II', faz: 'O Fundraise rende 1 Aqua por glória que você trouxe para casa. Sem nenhuma, rende 0.', regra: '4G3g', conta: 'cada glória sua' },
  unity: { nome: 'Unity', cor: 'amarelo', lei: 'Sol Unification', faz: 'O Lobby sai de graça. No lugar da Anarchy vem uma ajuda: FINAO pela metade até acabar a season azul.', regra: '4G3f', conta: 'cada ideologia em que você tem delegado' },
  authority: { nome: 'Authority', cor: 'roxo', lei: 'Regime Change', faz: 'Depois do dado de evento, gastando um delegado daqui, você troca o evento por Inspiration ou cancela uma Inspiration.', regra: '4G3e', conta: 'cada Claim sua' },
  equality: { nome: 'Equality', cor: 'verde', lei: 'Subsidized Research', faz: 'Pesquisar sai de graça: a carta de cima e 1 suporte. Um segundo suporte custa 2 Aquas.', regra: '4G3d', conta: 'cada colônia sua' },
  centrist: { nome: 'Centrist', cor: 'centro', lei: 'Mishap Insurance', faz: 'Com um delegado aqui, a carta perdida na explosão em LEO é paga pela massa dela. Cobre também a primeira multa de um contrato atrasado.', regra: '4G3i', conta: 'nada: no centro, a política não dá VP' },
};
export const TODAS = [...RODA, 'centrist'];
/** A ideologia de cada cor de Crew e de Colonist (B6b). */
export const POL = { cinza: 'individuality', vermelho: 'freedom', branco: 'honor', amarelo: 'unity', roxo: 'authority', verde: 'equality', gray: 'individuality', red: 'freedom', white: 'honor', yellow: 'unity', purple: 'authority', green: 'equality', robot: 'equality' };
/** O Purge Roll: qual ideologia perde um delegado com cada número do dado. */
export const PURGA = [null, 'freedom', 'honor', 'unity', 'authority', 'equality', 'individuality'];
export const vizinhas = i => { if (i === 'centrist') return RODA; const k = RODA.indexOf(i); return [RODA[(k + 5) % 6], RODA[(k + 1) % 6], 'centrist']; };

export const comPolitica = Base => class extends Base {
  prepara() {
    this.lei = 'centrist'; this.lobby = null; this.assistencia = false; this.votar = false; this.fila4 = []; this.legado = Object.fromEntries(TODAS.map(i => [i, 0])); this.deleg = Object.fromEntries(TODAS.map(i => [i, 0]));
    super.prepara(); this.ideoMinha = POL[this.crew.cor]; this.deleg[this.ideoMinha]++; this.deleg.centrist++;
  }
  /** 4G3a: com a política, os baralhos vão inteiros. */
  get meioBaralho() { return false; }

  // ---------- leis e cubos ----------
  /** A lei desta ideologia vale agora? A ativa, fora da Anarchy, ou a que você comprou com Lobby este ano. */
  leiVale(i) { return this.lobby === i || (this.lei === i && !this.anarquia); }
  get totalDeleg() { return TODAS.reduce((a, i) => a + this.deleg[i], 0); }
  /** Delegados, fábricas e naves-fábrica saem dos mesmos 7 cubos (I7f). */
  get reserva() { return 7 - this.cubos - this.totalDeleg; }
  /** Quantos delegados o Lobby gasta. */
  get gastaLobby() { return 1; }
  get custoLobby() { return this.lei === 'unity' && !this.anarquia ? 0 : 1; }
  get desfiles() { return this.guardadas.filter(g => g.vp > 1).length; }
  get finao() { const f = super.finao; return this.assistencia ? Math.ceil(f / 2) : f; }
  /** Por que não dá para fazer Lobby desta lei, ou null. */
  semLobby(i) {
    const n = IDEO[i].nome; if (this.lobby) return `Lobby é 1 por ano, e você já fez o de ${IDEO[this.lobby].nome}.`; if (i === 'centrist') return 'A Mishap Insurance só se compra na hora da explosão em LEO ou da multa: o jogo pergunta (O4a).'; if (this.lei === i && !this.anarquia) return 'Esta já é a lei ativa: ela vale de graça.';
    if (!this.deleg[i]) return `Lobby gasta um delegado que esteja em ${n}, e você não tem nenhum lá.`; if (this.aquas < this.custoLobby) return 'Lobby custa 1 Aqua, e você não tem.'; return null;
  }
  poeDeleg(i, porque) { this.deleg[i]++; this.votar = true; this.diz(`Um delegado seu entrou em ${IDEO[i].nome}${porque ? `: ${porque}` : ''}.`, { k: 'politica' }); }

  // ---------- votação (O3) ----------
  /** Quantos votos tem um delegado, e quantos mudam de lugar num Fundraise. */
  get pesoVoto() { return 1; }
  get mudancas() { return 1; }
  * apura(final) {
    this.votar = false; const n = i => this.deleg[i] * this.pesoVoto + (final ? this.legado[i] : 0), m = Math.max(...TODAS.map(n)), antes = this.lei; let nova = 'centrist';
    if (m) { const l = TODAS.filter(i => n(i) === m); nova = l.length === 1 ? l[0] : (yield* this.escolhe(`${final ? 'Votação final' : 'Votação'}: empate em ${m}. Qual lei fica ativa?`, l.map(i => ({ k: 'lei', i, texto: `${IDEO[i].nome}${i === antes ? ', a de agora' : ''}` })), { k: 'politica' })).i; }
    this.lei = nova; if (nova !== antes) this.diz(`A lei ativa passou de ${IDEO[antes].nome} para ${IDEO[nova].nome}, ${m ? `com ${final ? plural(m, 'voto', 'votos') : deleg(m)}` : 'porque não há delegados'} (O3).`, { k: 'politica' }); else if (final) this.diz(`Votação final: ${IDEO[nova].nome} continua sendo a lei (O6a).`, { k: 'politica' });
  }
  /** Passou dos 7 cubos: um delegado sai (I7f). */
  * cabeCubos() {
    while (this.reserva < 0 && this.totalDeleg) { const r = yield* this.escolhe('Você usa 8 cubos, e só tem 7. Qual delegado sai?', TODAS.filter(i => this.deleg[i]).map(i => ({ k: 'tiraDeleg', i, texto: `Um de ${IDEO[i].nome}, onde há ${this.deleg[i]}` })), { k: 'politica' }); this.deleg[r.i]--; this.votar = true; this.diz(`Um delegado saiu de ${IDEO[r.i].nome}: fábricas e delegados saem dos mesmos 7 cubos (I7f).`, { k: 'politica' }); }
  }
  * arruma() {
    yield* super.arruma(); for (;;) { const q = this.fila4.shift(); if (q) { yield* this['ao_' + q.t](q); continue; } if (this.reserva < 0 && this.totalDeleg) { yield* this.cabeCubos(); continue; } if (this.votar) { yield* this.apura(); continue; } return; }
  }
  /** Quem funda uma colônia ou chega por exomigração pode mandar um delegado (O2c). */
  * ao_representa({ quem, pol }) {
    const i = POL[pol]; if (this.reserva <= 0 && !this.totalDeleg) return; const r = yield* this.escolhe(`${quem} pode ter voz na assembleia`, [{ k: 'poe', i, texto: `Pôr um delegado em ${IDEO[i].nome}${this.reserva <= 0 ? ', e tirar outro' : ''}` }, { k: 'nao', texto: 'Não pôr', passa: true }], { k: 'politica', sempre: true }); if (r.k === 'poe') this.poeDeleg(i, `a ideologia de ${quem} (O2c)`);
  }
  representa(c) { const x = this.carta.get(c.id ?? c), f = x[x.tipo === 'crew' ? x.lado : 'f']; this.fila4.push({ t: 'representa', quem: f.nome, pol: x.cor ?? x.pol }); }
  faz_colonia(r) { const tinha = this.colonias.has(r.no); super.faz_colonia(r); if (!tinha && this.colonias.has(r.no)) this.representa(r.id ?? this.crew.id); }
  exomigra() { const r = super.exomigra?.(); if (r) this.representa(this.p.leo.cartas.at(-1)); return r; }
  * op_homestead(r) { const n = this.colonias.size, fs = [this.filaC, this.filaS ?? []], antes = fs.map(f => f.length); yield* super.op_homestead(r); const f = fs.find((x, i) => x.length > antes[i]); if (this.colonias.size > n && f) this.representa(f.at(-1)); }
  * op_industrializar(r) { const gente = this.ehHumano && [r.robo, r.ref, ...(r.sup ?? [])].filter(id => id && (id === this.crew.id || this.ehHumano({ id }))), n = this.colonias.size; yield* super.op_industrializar(r); if (gente?.length && this.colonias.size > n) this.representa(gente[0]); }

  // ---------- Lobby (O4) ----------
  livres(nao) {
    const l = super.livres(nao); for (const i of TODAS) { const m = this.semLobby(i), o = { k: 'lobby', i, texto: `Lobby: usar a lei de ${IDEO[i].nome} este ano, ${[this.custoLobby && '1 Aqua', this.gastaLobby && '1 delegado'].filter(Boolean).join(' e ').replace(/^(.)/, 'por $1') || 'de graça'}` }; if (m) nao.push({ ...o, motivo: m, regra: 'O4' }); else l.push(o); } return l;
  }
  faz_lobby(r) { const c = this.custoLobby; this.p.leo.ft -= c; const g = this.gastaLobby; this.deleg[r.i] -= g; this.lobby = r.i; this.votar = true; this.diz(`Lobby: ${IDEO[r.i].lei} vale para você até o fim do ano. ${g ? 'Custou 1 delegado' : 'O delegado fica'}${!g && c ? '. Custou 1 Aqua' : c ? ' e 1 Aqua' : ''} (O4).`, { k: 'politica' }); }

  // ---------- operações que as leis mudam ----------
  pesquisa(t) {
    const q = super.pesquisa(t); if (!this.leiVale('equality') || !q.ids.length) return q; const limite = q.motivo && !/^Custa/.test(q.motivo) ? q.motivo : null; if (q.ids.length > 2 && this.aquas >= 2) return { ids: q.ids, custo: 2, motivo: limite, lei: true }; return { ids: q.ids.slice(0, 2), custo: 0, motivo: limite, lei: true };
  }
  operacoes(nao) {
    const l = super.operacoes(nao), ja = this.operou, renda = [...l, ...nao].find(o => o.k === 'renda'), n = this.rendeF; if (renda) renda.texto = `Fundraise: ${n ? `receber ${aquas(n)}` : 'nenhum Aqua, por causa da lei'} e mexer na assembleia`;
    if (this.leiVale('equality')) for (const o of [...l]) if (o.k === 'pesquisar') { o.lei = true; const todos = super.pesquisa(o.tipo).ids; if (todos.length < 3) continue; for (const s of todos.slice(1)) if (!(o.ids.length === 2 && o.ids[1] === s)) l.push({ ...o, ids: [o.id, s], custo: 0, so: s, texto: `Research: ${this.carta.get(o.id).f.nome} e ${this.carta.get(s).f.nome}, de graça` }); }
    if (this.leiVale('individuality')) { let b = l.find(o => o.k === 'boost'); if (ja) { this.operou = false; b = super.operacoes([]).find(o => o.k === 'boost'); this.operou = true; } if (b) { if (!ja) l.splice(l.indexOf(b), 1); l.push({ ...b, livre: true, texto: `${b.texto} (ação livre: Launch Contracts)` }); } }
    return l;
  }
  * executa(r) { if (r.k !== 'boost' || !r.livre) return yield* super.executa(r); const o = this.operou; this.operou = false; this.boostLivre = true; yield* super.executa(r); this.boostLivre = false; this.operou = o; }
  * op_vender(r) {
    yield* super.op_vender(r); if (!this.leiVale('freedom') || r.segunda) return; this.operou = false; const l = super.operacoes([]).filter(o => o.k === 'vender' && !o.livre); this.operou = true; if (!l.length) return;
    const q = yield* this.escolhe('Free Trade Act II: vender uma segunda carta?', [...l, { k: 'nao', texto: 'Não, só a primeira', passa: true }], { k: 'politica', sempre: true }); if (q.k === 'vender') yield* this.op_vender({ ...q, segunda: true });
  }
  /** Quanto rende o Fundraise. */
  get rendeF() { return this.leiVale('honor') ? this.desfiles : 1; }
  * op_renda() {
    const n = this.rendeF; this.operou = true; this.p.leo.ft += n; this.diz(`Fundraise: +${aquas(n)}${this.leiVale('honor') ? `, 1 por glória que você trouxe para casa (4G3g)` : ''}. Você tem ${this.aquas}.`, { k: 'dinheiro' });
    const onde = TODAS.filter(i => i === this.ideoMinha || this.deleg[i]), cheio = this.reserva <= 0; if (!cheio || this.totalDeleg) { const r = yield* this.escolhe('Fundraise: pôr um delegado novo?', [...onde.map(i => ({ k: 'poe', i, texto: `Em ${IDEO[i].nome}${i === this.ideoMinha ? ', a ideologia da sua Crew' : ''}${cheio ? ', tirando outro' : ''}` })), { k: 'nao', texto: 'Não pôr', passa: true }], { k: 'politica', sempre: true }); if (r.k === 'poe') { this.poeDeleg(r.i); yield* this.cabeCubos(); } }
    for (let j = 0; j < this.mudancas && this.totalDeleg; j++) { const r = yield* this.escolhe('Fundraise: mudar um delegado de lugar?', [...TODAS.filter(i => this.deleg[i]).flatMap(de => vizinhas(de).map(i => ({ k: 'muda', de, i, texto: `${IDEO[de].nome} → ${IDEO[i].nome}` }))), { k: 'nao', texto: 'Deixar como está', passa: true }], { k: 'politica', sempre: true }); if (r.k !== 'muda') break; { this.deleg[r.de]--; this.deleg[r.i]++; this.votar = true; this.diz(`Um delegado seu foi de ${IDEO[r.de].nome} para ${IDEO[r.i].nome} (O2b).`, { k: 'politica' }); } }
    if (this.votar) yield* this.apura(); yield* this.depoisDoFundraise();
  }
  * depoisDoFundraise() {}

  // ---------- eventos ----------
  * abreAno() { this.lobby = null; yield* super.abreAno(); }
  * mudaEvento(d, season) {
    const de = this.lobby === 'authority', lei = this.deleg.authority > 0 && this.lei === 'authority' && !this.anarquia, c = this.custoLobby, compra = this.deleg.authority > 0 && !this.lobby && this.aquas >= c; if (!de && !lei && !compra) return d;
    const r = yield* this.escolhe(`Saiu ${d}: ${d <= 2 ? 'Inspiration' : d === 3 ? 'Glitch' : d === 4 ? 'explosão em LEO' : { blue: this.lei === 'unity' && !this.anarquia ? 'International Assistance' : 'Anarchy', yellow: 'Budget Cuts', red: 'Solar Flare' }[season]}. Usar a Regime Change?`, [{ k: 'nao', texto: 'Não: deixar o evento acontecer', passa: true }, { k: 'regime', texto: `${d <= 2 ? 'Cancelar o evento' : 'Trocar por uma Inspiration'}${de ? ', com o delegado que já fez o Lobby' : lei ? ', por 1 delegado de Authority' : `, por 1 delegado de Authority${c ? ' e 1 Aqua' : ''}`}` }], { k: 'politica', sempre: true, evento: d, season }); if (r.k === 'nao') return d;
    if (!de) { this.deleg.authority--; if (!lei) { this.p.leo.ft -= c; this.lobby = 'authority'; } yield* this.apura(); } this.diz(`Regime Change: ${d <= 2 ? 'a Inspiration foi cancelada' : 'o evento virou uma Inspiration'} (4G3e).`, { k: 'politica', dado: d }); return d <= 2 ? 0 : 1;
  }
  semAnarquia(x) { if (this.lei !== 'unity' || this.anarquia) return false; this.assistencia = true; this.diz(`Evento ${x.dado}: com a Sol Unification, em vez de Anarchy vem a International Assistance. O FINAO custa metade (${aquas(this.finao)}) até acabar a season azul (4G3f).`, x); return true; }
  * purga() { const d = this.d6('o Purge Roll'), i = PURGA[d]; if (!this.deleg[i]) { this.diz(`Purge Roll: saiu ${d}, ${IDEO[i].nome}. Você não tinha delegado lá. A lei ativa fica suspensa até o fim da season azul (K2e).`, { k: 'politica', dado: d }); return; } this.deleg[i]--; this.diz(`Purge Roll: saiu ${d}. Um delegado seu em ${IDEO[i].nome} se foi, e a lei ativa fica suspensa até o fim da season azul (K2e).`, { k: 'dano', dado: d }); yield* this.apura(); }
  /** O Mishap Insurance cobre isto? A lei ativa vale de graça; senão, dá para comprar com Lobby. */
  * temSeguro(oque) {
    if (!this.deleg.centrist) return false; if (this.lei === 'centrist' && !this.anarquia) return true; const c = this.custoLobby; if (this.lobby || this.aquas < c) return false;
    const r = yield* this.escolhe(`Mishap Insurance: fazer Lobby agora para cobrir ${oque}?`, [{ k: 'seguro', texto: `Sim: gasta 1 delegado de Centrist${c ? ' e 1 Aqua' : ''}` }, { k: 'nao', texto: 'Não', passa: true }], { k: 'politica', sempre: true }); if (r.k === 'nao') return false; this.p.leo.ft -= c; this.deleg.centrist -= this.gastaLobby; this.lobby = 'centrist'; yield* this.apura(); return true;
  }
  * seguroDe(nome, m) { if (m > 0 && (yield* this.temSeguro(`${nome}, por ${aquas(m)}`))) { this.p.leo.ft += m; this.diz(`Mishap Insurance: ${nome} tinha massa ${m}, e o seguro pagou ${aquas(m)} (O5g).`, { k: 'dinheiro' }); } }
  * viraAno() { const fim = yield* super.viraAno(); if (this.assistencia && this.seasonDe(this.ano + 1) !== 'blue') { this.assistencia = false; this.diz('A season azul acabou, e a ajuda internacional também: o FINAO volta ao preço normal.', { k: 'sol' }); } return fim; }
  /** O Seniority Disk que sai vira um voto fixo, que só conta na votação final (O6). */
  * poeDisco(fim) {
    if (this.demitido) return; const r = yield* this.escolhe('O Seniority Disk vira um voto. Em que ideologia?', TODAS.map(i => ({ k: 'disco', i, texto: `${IDEO[i].nome}: ${plural(this.legado[i], 'disco', 'discos')} e ${deleg(this.deleg[i])}` })), { k: 'politica', final: !!fim }); this.legado[r.i]++; this.diz(`O Seniority Disk foi para ${IDEO[r.i].nome}. Ele só conta na votação final (O6).`, { k: 'politica' }); if (fim) yield* this.apura(true);
  }

  // ---------- pontos (O7) ----------
  /** Este site tem um lander burn perigoso ao lado? */
  pousoRuim(no) { return !!this.M.nos[no].site && this.M.viz[no].some(v => this.M.nos[v.para].pouso && this.M.nos[v.para].perigo); }
  vpDaLei(i = this.lei) {
    const pecas = () => [...this.claims, ...this.fabricas.keys(), ...this.colonias, ...['foguete', 'cargueiro'].filter(k => this.p[k] && !(k === 'cargueiro' && this.grande != null)).map(k => this.p[k].no), ...(this.moveis ?? []).map(c => c.no)].filter(no => this.pousoRuim(no)).length, domos = this.colonias.size + (this.ancoradas?.().length ?? 0);
    return { freedom: () => this.fabricas.size, honor: () => this.guardadas.length + Object.values(this.p).filter(Boolean).flatMap(s => s.cartas).filter(c => c.gloria !== undefined).length, unity: () => TODAS.filter(x => this.deleg[x]).length, authority: () => this.claims.size, equality: () => domos, individuality: pecas, centrist: () => 0 }[i]();
  }
  placar() {
    const p = super.placar(), v = this.vpDaLei(), poe = (k, nome, n, vp, como) => { p.l.push({ k, nome, n, vp, como }); p.total += vp; }; poe('politica', `Lei ativa: ${IDEO[this.lei].nome}`, 0, v, [`1 VP por ${IDEO[this.lei].conta.replace(/^cada /, '')}`.replace('1 VP por nada', 'Nada')]);
    const tem = h => this.ancoradas?.().some(b => this.face(b.c).hab === h), extra = tem('diplomatica2') ? this.totalDeleg : tem('diplomatica') ? this.deleg[this.ideoMinha] : 0; if (this.totalDeleg) poe('delegados', 'Delegados', this.totalDeleg, this.totalDeleg + extra, [`1 VP cada${extra ? `, e mais ${extra} da Bernal diplomática` : ''}`]); return p;
  }
};
