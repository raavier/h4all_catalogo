// Futures (1D): os feitos do lado roxo dos GW Thrusters, Freighters e Colonists. Uma camada por cima dos Módulos 1 e 2, que precisam estar juntos.
import { alivia } from './regua.js';
import { plural } from './voo.js';

const CENTAUROS = ['Comet Schwassmann-Wachmann 1', 'Chiron', 'Elatus', 'Echeclus', 'Okyrhoe', 'Pholus', 'Chariklo', 'Asbolus', 'Hylonome'];
const GREGOS = ['Achilles', 'Agamemnon', 'Agamemnon moonlet', 'Hektor', 'Hektor moonlet', 'Icarion', 'Nestor', 'Philoctetes', 'Telamon'], TROIANOS = ['Aeneas', 'Antenor', 'Glaukos', 'Laocoon', 'Menoetius', 'Patroclus', 'Tithonus'];
const SAIDAS = ['Sol Oort Exit', 'Neptune Oberth Exit', 'Jupiter-Sol-Jupiter Exit'], ISO2 = ['miniblackhole', 'fusioncandle', 'protium', 'antimatter'], SOL = 'Kreutz Sungrazer';
const aquas = n => plural(n, 'Aqua', 'Aquas'), lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? 'nenhuma';
/** Para pôr uma condição no meio da frase, sem mexer em nomes próprios. */
export const minuscula = t => /^(Io|Neptune)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
const comeca = pre => s => s.nome.startsWith(pre), um = (ok, agora) => [!!ok, agora];

/** O que cada Future pede, na ordem dos textos dos dados: [cumprido, como está agora]. `x` é { k, c, no }, a carta roxa no espaço. */
export const PEDE = {
  spacefaring: (P, x) => { const b = P.bernalEm(x.no), h = b ? P.hidro(b) : 0; return [um(b), um(h >= 8, b?.home ? 'o Home Bernal não tem Dirtside' : `agora, ${h}`)]; },
  miniblackhole: (P, x) => [um(CENTAUROS.includes(P.qual(x.no)) && P.fabricas.has(x.no)), um(P.isoEm(x.no) >= 10, `agora, ${P.isoEm(x.no)}`)],
  massbeam: (P, x) => P.noLab(x, s => /^(Io|Triton)/.test(s.nome)),
  fusioncandle: (P, x) => [...P.noLab(x, comeca('Neptune Aerostat')), um([...P.colonias].some(n => P.M.nos[n].site.nome.startsWith('Triton')))],
  protium: (P, x) => P.noLab(x, s => s.tipo === 'H'),
  antimatter: (P, x) => P.noLab(x, s => s.tipo === 'S'),
  terraform: (P, x) => P.noLab(x, s => s.atm && !s.nome.startsWith('Mars')),
  beehive: (P, x) => P.noLab(x, s => s.sinodico),
  aerostat: (P, x) => P.noLab(x, s => s.atm && /erostat/.test(s.nome)),
  enzmann: (P, x) => { const n = P.roxosEm(x.no).length, m = P.moveis.filter(c => c.no === x.no).length; return [um(P.naSaida(x.no)), um(n >= 2, `agora, ${n}`), um(m)]; },
  lithiated: (P, x) => { const n = P.isoEm(x.no, true); return [um(P.naSaida(x.no)), um(n >= 10, `agora, ${n}`)]; },
  exoplanet: (P, x) => { const s = P.M.porNome.get('Sedna'); return [um(x.no === s), um(P.claims.has(s))]; },
  beanstalk: (P, x) => [um(P.elev.size >= 3, `agora, ${P.elev.size}`), um([...P.elev].some(i => P.dados.m1.elevadores[i].includes(x.no)))],
  goldenapples: (P, x) => { const s = P.M.porNome.get(SOL); return [um(x.no === s && P.fabricas.has(s))]; },
  starwisp: (P, x) => [um(/Sunlens$/.test(P.qual(x.no)))],
  newvenus: (P, x) => P.noCometa(x), footfall: (P, x) => P.noCometa(x),
  supremecult: P => [um(P.lei === 'authority' && !P.anarquia)],
  artificial: (P, x) => { const n = P.roxosEm(x.no).length; return [um(P.M.nos[x.no].site?.bio && P.bernalDe(x.no)), um(n >= 2, `agora, ${n}`)]; },
  seti: (P, x) => { const tem = l => [...P.fabricas.keys()].some(n => l.includes(P.qual(n))); return [um(tem(GREGOS)), um(tem(TROIANOS)), um(P.fabricas.has(x.no) && [...GREGOS, ...TROIANOS].includes(P.qual(x.no)))]; },
  secession: (P, x) => { const n = P.roxosEm(x.no).length; return [um(P.bernalEm(x.no)?.r), um(n >= 2, `agora, ${n}`)]; },
  secession10: (P, x) => { const b = P.bernalEm(x.no), h = b ? P.hidro(b) : 0, n = P.roxosEm(x.no).length; return [um(b), um(h >= 5, b?.home ? 'o Home Bernal não tem Dirtside' : `agora, ${h}`), um(n >= 2, `agora, ${n}`)]; },
  etlife: (P, x) => { const l = P.colBio(); return [um(l.length >= 2, `agora, ${l.length}`), um(l.includes(x.no))]; },
  pansapiens: (P, x) => { const l = P.fabElev(); return [um(l.length >= 3, `agora, ${l.length}`), um(l.includes(x.no))]; },
  dyson: (P, x) => { const l = P.fabEm(comeca('Mercury')); return [um(l.length >= 2, `agora, ${l.length}`), um(l.includes(x.no))]; },
  submariner: (P, x) => { const f = P.fabEm(s => s.sub), c = [...P.colonias].filter(n => P.M.nos[n].site.sub), n = f.length + c.length; return [um(n >= 3, `agora, ${n}`), um(f.includes(x.no) || c.includes(x.no))]; },
  tno: (P, x) => { const l = [...P.fabricas.keys()].filter(n => P.M.nos[n].z === 8); return [um(l.length >= 2, `agora, ${l.length}`), um(l.includes(x.no))]; },
  uplift: (P, x) => [um(!P.emancipados), um(P.bernalEm(x.no)?.r), um(P.aquas >= 20, `agora, ${P.aquas}`)],
};
/** Os que valem conforme o que existe no fim do jogo. */
export const CONTA = {
  exoplanet: () => 12, beanstalk: P => 3 * [...P.elev].filter(i => P.dados.m1.elevadores[i].some(n => P.fabricas.has(n))).length, starwisp: (P, x) => P.qual(x.no).startsWith('EM') ? 11 : 6, etlife: P => 2 * P.colBio().length,
  pansapiens: P => 2 * (P.guardadas.length + (P.gloriaNaCrew !== undefined ? 1 : 0) + P.emJogo().filter(x => x.c.gloria !== undefined).length), dyson: P => 5 * P.fabEm(comeca('Mercury')).length, submariner: P => P.ancoradas().reduce((a, b) => a + P.hidro(b), 0),
};

/** Os lugares do mapa que um Future aceita. `lab`: vale o espaço ao lado, onde a Bernal ancora. Sem entrada, qualquer lugar. */
export const LUGAR = {
  miniblackhole: s => CENTAUROS.includes(s.nome), massbeam: s => /^(Io|Triton)/.test(s.nome), fusioncandle: comeca('Neptune Aerostat'), protium: s => s.tipo === 'H', antimatter: s => s.tipo === 'S', terraform: s => s.atm && !s.nome.startsWith('Mars'), beehive: s => s.sinodico, aerostat: s => s.atm && /erostat/.test(s.nome),
  enzmann: s => SAIDAS.includes(s.nome), lithiated: s => SAIDAS.includes(s.nome), exoplanet: s => s.nome === 'Sedna', goldenapples: s => s.nome === SOL, starwisp: s => /Sunlens$/.test(s.nome), newvenus: s => s.sinodico, footfall: s => s.sinodico, artificial: s => s.bio,
  seti: s => GREGOS.includes(s.nome) || TROIANOS.includes(s.nome), etlife: s => s.bio, dyson: comeca('Mercury'), submariner: s => s.sub, tno: (s, n) => n.z === 8 && !!n.site,
};
export const NO_LAB = ['massbeam', 'fusioncandle', 'protium', 'antimatter', 'terraform', 'beehive', 'aerostat'];
/** Um lugar do mapa serve ao Future `f`? Luna não serve de Dirtside. */
export const serveF = (P, f, no) => { const n = P.M.nos[no], s = n.site ?? { nome: n.nome ?? '' }; return f === 'beanstalk' || f === 'pansapiens' ? P.dados.m1.elevadores.some(e => e.includes(no)) : !!LUGAR[f]?.(s, n) && !((NO_LAB.includes(f) || f === 'artificial') && P.ehLuna(no)); };
export const temLugar = f => !!LUGAR[f] || f === 'beanstalk' || f === 'pansapiens';

export const comFuturos = Base => class extends Base {
  prepara() { super.prepara(); this.estrelas = []; }
  novoAno() { super.novoAno(); this.graca = new Set(); }
  cenario() { const c = super.cenario(); return { ...c, discos: 7, fixo: 84, max: 84, futuros: true }; }

  // ---------- os lugares ----------
  /** O nome impresso no mapa: do site ou do espaço. */
  qual(no) { const n = this.M.nos[no]; return n.site?.nome ?? n.nome ?? ''; }
  bernalEm(no) { return this.ancoradas().find(b => b.no === no) ?? null; }
  /** A água dos Dirtsides. O Home Bernal não tem nenhum. */
  hidro(b) { return b.home ? 0 : this.dirtsides(b).reduce((a, n) => a + this.M.nos[n].site.agua, 0); }
  noLab(x, serve) { const b = this.bernalEm(x.no); return [um(b?.r, b && !b.r ? b.home ? 'o Home Bernal não se promove' : 'a daqui ainda não foi promovida' : undefined), um(b && this.dirtsides(b).some(n => serve(this.M.nos[n].site)))]; }
  fabEm(serve) { return [...this.fabricas.keys()].filter(n => serve(this.M.nos[n].site)); }
  colBio() { return [...this.colonias].filter(n => this.M.nos[n].site.bio); }
  fabElev() { const l = new Set([...this.elev].flatMap(i => this.dados.m1.elevadores[i])); return [...this.fabricas.keys()].filter(n => l.has(n)); }
  roxosEm(no) { return this.emJogo().filter(x => x.no === no && x.c.lado === 'r' && this.ehHumano(x.c)); }
  naSaida(no) { return SAIDAS.includes(this.qual(no)); }
  /** Tanques de isótopo num lugar. `comb` conta também o que ainda está no tanque de combustível. */
  isoEm(no, comb) { return this.aqui(no).reduce((a, k) => { const s = this.p[k]; let n = s.iso || 0; if (comb && s.cor === 'iso') { let t = 0; while (t < 32 && alivia(s.wet, t + 1) >= this.secoDe(s)) t++; n += t; } return a + n; }, 0); }
  noCometa(x) { const m = this.empurra(x.no); return [um(this.M.nos[x.no].site?.sinodico && this.fabricas.has(x.no)), um(m && m.net >= 7, m ? `agora, ${m.net}` : undefined)]; }
  /** O motor mais forte do foguete neste lugar: { id, net }. */
  empurra(no) { const f = this.p.foguete; if (f?.no !== no) return null; const s = this.sel, c = this.cuboSel; this.sel = 'foguete'; const l = this.motoresNave().map(m => ({ id: m.id, n: this.ligadoNave(m) })).filter(y => y.n && !y.n.motivo).map(y => ({ id: y.id, net: y.n.net })).sort((a, b) => b.net - a.net); this.sel = s; this.cuboSel = c; return l[0] ?? null; }
  /** Os Humans que podem arriscar a vida aqui (1A6), e o que se perde se o dado falhar. */
  humanos(no) {
    const l = []; for (const k of this.aqui(no)) for (const c of this.p[k].cartas) if (c.id !== this.crew.id && this.ehHumano(c)) { const gelo = c.lado === 'r' && this.face(c).hab === 'iceworms'; l.push({ q: 'colono', id: c.id, nome: this.face(c).nome, gelo, perde: gelo ? 'mesmo que falhe, não se perde' : 'se falhar, morre' }); } else if (c.id === this.crew.id && this.face(c).humano) l.push({ q: 'crew', id: c.id, nome: this.face(c).nome, perde: 'se falhar, morre' });
    if (this.colonias.has(no)) l.push({ q: 'domo', nome: `A colônia de ${this.nome(no)}`, perde: 'se falhar, a colônia se perde' }); const b = this.bernalEm(no); if (b) l.push({ q: 'bernal', id: b.c.id, nome: this.face(b.c).nome, perde: 'se falhar, a Bernal se perde' }); const peso = y => y.gelo ? 0 : { domo: 1, colono: 2, crew: 3, bernal: 4 }[y.q]; return l.sort((a, c) => peso(a) - peso(c));
  }

  // ---------- os Futures ----------
  textoF(f) { return this.dados.futuros[f]; }
  feito_(f) { const g = this.textoF(f).mesmo ?? f; return this.estrelas.some(e => (this.textoF(e.f).mesmo ?? e.f) === g); }
  /** As condições de um Future: [{ t, ok, agora }]. Sem a carta roxa no espaço, nenhuma está cumprida. */
  pedidos(id, f = this.carta.get(id).r.futuro) {
    const t = this.textoF(f), x = this.todas().find(y => y.c.id === id), roxa = x?.c.lado === 'r', pare = roxa && this.parada_(x.k, id), gente = roxa && this.humanos(x.no).length, l = [{ t: 'Esta carta promovida e funcionando', ok: !!roxa && !pare, agora: pare || (x && !roxa ? 'falta a operação Promote' : !x ? 'ela ainda não está no espaço' : undefined) }, { t: 'Um Human no mesmo lugar: Crew, Colonist, colônia ou Bernal ancorada', ok: !!gente }];
    const q = roxa ? PEDE[f](this, x) : t.req.map(() => um(false)); return [...l, ...t.req.map((r, i) => ({ t: r, ok: q[i][0], agora: q[i][0] ? undefined : q[i][1] }))];
  }
  /** Quanto este Future vale agora. Os de fim de jogo só valem com tudo ainda no lugar (1D2b). */
  valeF(f, id) { const t = this.textoF(f); if (!CONTA[f]) return t.vp; const x = this.todas().find(y => y.c.id === id); return x && this.pedidos(id, f).every(q => q.ok) ? CONTA[f](this, x) : 0; }
  /** Os Futures das suas cartas: as promovidas e as que ainda podem ser. */
  meusFuturos() { return [...this.todas().map(x => x.c.id), ...this.mao].filter(id => this.carta.get(id).r?.futuro).map(id => { const f = this.carta.get(id).r.futuro, p = this.pedidos(id); return { id, f, pede: p, faltam: p.filter(q => !q.ok).length, feito: this.feito_(f) }; }); }
  oficioPara(o) { if (o.k !== 'futuro') return super.oficioPara(o); const x = this.todas().find(y => y.c.id === o.id), g = this.humanos(x.no).find(h => h.gelo); return g && !this.oficioUsado.has(g.id) ? g.id : null; }
  operacoesM2(nao) {
    const l = super.operacoesM2(nao), ja = this.operou; if (!ja) for (const { c } of this.todas()) { const f = c.lado === 'r' && this.carta.get(c.id).r.futuro; if (!f || this.textoF(f).fora || this.feito_(f)) continue; const t = this.textoF(f), q = this.pedidos(c.id).filter(y => !y.ok), o = { k: 'futuro', id: c.id, f, texto: `Future: ${t.nome}${t.vp ? `, ${t.vp} VP` : ''}` }; if (q.length) nao.push({ ...o, motivo: `Ainda falta: ${q.map(y => `${minuscula(y.t)}${y.agora ? ` (${y.agora.replace(/\.$/, '')})` : ''}`).join('; ')}.`, regra: t.regra }); else l.push(o); } return l;
  }
  // ---------- ações que os Futures deixam de graça ----------
  operacoes(nao) {
    const l = super.operacoes(nao), ja = this.operou, tem = f => this.estrelas.some(e => e.f === f); let out = l;
    if (tem('artificial')) { let v = l; if (ja) { this.operou = false; v = super.operacoes([]); this.operou = true; } v = v.filter(o => o.k === 'vender'); out = [...l.filter(o => o.k !== 'vender'), ...v.map(o => ({ ...o, livre: true, graca: 'artificial', texto: `${o.texto} (ação livre)` }))]; }
    if (tem('seti') && !this.graca.has('inspira')) out.push({ k: 'inspirar', livre: true, graca: 'inspira', texto: 'Inspiration: a carta de cima de cada baralho vai para o fundo (ação livre)' });
    const gente = this.emJogo().some(x => this.ehHumano(x.c)) && this.semDomo().length, paga = this.pretasDaCasa().length, h = gente && (tem('tno') && !this.graca.has('tno') ? ['tno', true] : paga && ['seti', 'aerostat'].filter(f => tem(f) && !this.graca.has(f)).map(f => [f])[0]); if (h) out.push({ k: 'homestead', livre: true, graca: h[0], ...(h[1] ? { semCarta: true } : {}), texto: `Homestead ${h[1] ? 'sem gastar carta' : 'pago com um produto'} (ação livre, pelo Future ${this.textoF(h[0]).nome})` });
    return out;
  }
  * op_inspirar() { this.operou = true; this.inspira(); this.diz('Inspiration por escolha sua: a carta de cima de cada baralho foi para o fundo (1D5d).', { k: 'carta' }); }
  * executa(r) { if (!r.graca) return yield* super.executa(r); const o = this.operou; this.operou = false; yield* super.executa(r); if (this.operou && !r.sempre && r.graca !== 'artificial') this.graca.add(r.graca); this.operou = o; }

  // ---------- tentar (1D1, 1A6) ----------
  * op_futuro(r) {
    const t = this.textoF(r.f), no = this.todas().find(y => y.c.id === r.id).no, l = this.humanos(no); let q = r.oficio ? l.find(h => h.id === r.oficio) : l[0];
    if (!r.oficio && l.length > 1) { const e = yield* this.escolhe(`Future ${t.nome}: quem arrisca a vida?`, [...l.map((h, i) => ({ k: 'quem', i, texto: `${h.nome}: ${h.perde}` })), { k: 'desiste', texto: 'Cancelar', passa: true }], { k: 'guardar', sempre: true }); if (e.k === 'desiste') return; q = l[e.i]; }
    this.operou = true; if (r.f === 'uplift') { this.p.leo.ft -= 20; this.diz('Uplift: 20 Aquas gastos na tentativa.', { k: 'dinheiro' }); } if (r.f === 'miniblackhole') { let n = 10; for (const k of this.aqui(no)) { const s = this.p[k], g = Math.min(n, s.iso || 0); if (g) { this.ajusta(() => { s.iso -= g; }); n -= g; this.limpa(k); } } this.diz('Mini-Black Hole: 10 tanques de isótopo gastos na tentativa.', { k: 'agua' }); }
    if (!(yield* this.epico(`o Future ${t.nome}`, `${q.nome}: ${q.perde}. A carta do Future fica.`))) { this.falhou(q, no); this.ligaSozinho(); return; }
    this.estrelas.push({ f: r.f, id: r.id, ano: this.ano }); this.diz(`Future cumprido: ${t.nome}! Você ganhou uma estrela${t.vp ? ` de ${t.vp} VP` : ''}. ${t.fim ?? t.efeito} (${t.regra})`, { k: 'cumpriu', no }); this.efeitoF(r, no); this.marca(); this.ligaSozinho();
  }
  falhou(q, no) {
    if (q.gelo) { this.diz(`${q.nome} tentou e falhou, mas não se perdeu. A carta do Future também fica: dá para tentar de novo.`, { k: 'perigo' }); return; } const fica = 'A carta do Future fica: dá para tentar de novo.';
    if (q.q === 'domo') { this.colonias.delete(no); this.diz(`${q.nome} se perdeu na tentativa. ${fica}`, { k: 'dano' }); return; }
    if (q.q === 'bernal') { const k = this.solta(this.bernalEm(no)); this.perde(k, this.cartaB(k)); this.diz(`A Bernal ${q.nome} se perdeu na tentativa e voltou para a mão. ${fica}`, { k: 'dano' }); return; }
    const k = this.ondeEsta(q.id), era = this.carta.get(q.id).r?.futuro, m = this.perde(k, this.p[k].cartas.find(c => c.id === q.id)); this.limpa(k); this.diz(`${q.nome} morreu na tentativa${this.cen.ceo ? ': +3 na próxima reunião' : ''}. ${era ? '' : fica}`.trim(), { k: 'dano' }); return m;
  }
  efeitoF(r, no) {
    const sai = (id) => { const k = this.ondeEsta(id); if (!k) return; const c = this.p[k].cartas.find(y => y.id === id); this.volta(k, c); this.limpa(k); };
    if (r.f === 'uplift') { this.emancipados = true; const l = this.robosNaMao(); this.mao = this.mao.filter(id => !l.includes(id)); this.filaC.push(...this.embaralha(l)); }
    if (r.f === 'newvenus' || r.f === 'footfall') { const m = this.empurra(no); sai(r.id); if (m) sai(m.id); this.arrasa(no); if (r.f === 'newvenus') for (const n of this.M.nos) if (n.site?.nome.startsWith('Venus')) this.arrasa(n.id); }
    if (r.f === 'enzmann' || r.f === 'lithiated') {
      const k = this.ondeEsta(r.id), ids = this.p[k].cartas.map(c => c.id); if (r.f === 'enzmann') { ids.push(...this.roxosEm(no).filter(x => !ids.includes(x.c.id)).slice(0, Math.max(0, 2 - this.roxosEm(no).filter(x => ids.includes(x.c.id)).length)).map(x => x.c.id)); this.moveis.splice(this.moveis.findIndex(c => c.no === no), 1); }
      const nomes = ids.map(id => this.face(this.p[this.ondeEsta(id)].cartas.find(c => c.id === id)).nome), s = this.p[k]; s.ft = 0; s.iso = 0; for (const id of ids.sort((a, b) => (this.ehBernal(a) || this.ehFrete(a)) - (this.ehBernal(b) || this.ehFrete(b)))) sai(id); this.diz(`A nave partiu para outra estrela: ${lista(nomes)}. Ninguém morreu: é uma viagem (1D1b).`, { k: 'crew' });
    }
  }
  /** Um site destruído: some tudo o que é seu nele. */
  arrasa(no) {
    const l = []; if (this.grande === no || this.p.cargueiro?.no === no) { const f = this.p.cargueiro; if (f) l.push(this.perde('cargueiro', f.cartas.find(c => this.ehFrete(c)))); if (this.p.cargueiro?.no === no) this.p.cargueiro = null; } const n = this.moveis.length; this.moveis = this.moveis.filter(c => c.no !== no); if (this.moveis.length < n) l.push('as Mobile Factories');
    if (this.fabricas.delete(no)) l.push('a fábrica'); if (this.grande === no) this.grande = null; if (this.colonias.delete(no)) l.push('a colônia'); if (this.claims.delete(no)) l.push('a Claim'); this.busted.add(no); this.diz(`${this.nome(no)} foi destruído.${l.length ? ` Perdas: ${lista(l)}.` : ''}`, { k: 'dano', no });
  }

  // ---------- o que eles mudam para sempre ----------
  temF(f) { return !!this.estrelas?.some(e => e.f === f); }
  get vagasColono() { return super.vagasColono + (this.estrelas?.some(e => e.f === 'spacefaring') ? 1 : 0); }
  rendeIso(no) { return super.rendeIso(no) * (ISO2.some(f => this.temF(f)) ? 2 : 1); }
  get ctx() { return { ...super.ctx, feixe: this.temF('massbeam') }; }
  marcaMotor() { return `${super.marcaMotor()}${this.estrelas?.length}`; }
  semFlare() { return this.temF('goldenapples') ? 'os instrumentos deixados no Kreutz Sungrazer avisam a tempo, e nada se perde (1D4e).' : super.semFlare(); }

  // ---------- o conselho e os pontos ----------
  get ultimaReuniao() { return this.cen.ceo && this.discos === 1; }
  get reuniao() { return { ...super.reuniao, ...(this.ultimaReuniao ? { futuro: true, kpi: 0 } : {}) }; }
  conselho() {
    if (!this.ultimaReuniao) return super.conselho(); const vp = this.placar().total, [ok, conta] = this.fechou(); this.reunioes.push({ ano: this.ano, vp, kpi: 0, futuro: true, ok }); this.fatalidades = 0; this.discos--; this.pilha++;
    if (!ok) this.demitido = { ano: this.ano, vp, kpi: 0, futuro: true }; this.diz(`Última reunião, ano ${this.ano}: ${conta} ${ok ? 'Aprovado. O jogo termina.' : 'Você foi demitido (V6f).'}`, { k: 'conselho' }); return true;
  }
  /** O que o conselho quer na última reunião: [cumpriu, em palavras]. */
  fechou() { const n = this.estrelas.length; return [n > 0, n ? `o conselho quer um Future cumprido, e você tem ${plural(n, 'estrela', 'estrelas')}.` : 'em vez de VP, o conselho quer um Future cumprido, e você não cumpriu nenhum.']; }
  nivelDe() { return this.config.cenario + 'F'; }
  placar() {
    const p = super.placar(); if (!this.estrelas.length) return p; let vp = 0; const como = this.estrelas.map(e => { const v = this.valeF(e.f, e.id); vp += v; return `${this.textoF(e.f).nome}: ${v}${CONTA[e.f] ? v ? ', se tudo ficar no lugar até o fim' : ', porque algo que ele pede saiu do lugar' : ''}`; }); p.l.push({ k: 'futuros', nome: 'Futures', n: this.estrelas.length, vp, como }); p.total += vp; return p;
  }
};
