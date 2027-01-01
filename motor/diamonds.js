// Space Diamonds, de sail ou de foguete. Os códigos (iE1i…) são os do manual; o que é adaptação para jogar sozinho está em SOLO.
import { Nucleo } from './nucleo.js';
import { Mapa } from './mapa.js';
import { U, abastece, passos, escreve } from './regua.js';
import { avalia, anda, parado, netThrust, emergencia, BURNS } from './viagem.js';

export const VERSAO = 1;
/** O rival imaginário: volta a LEO no turno `turno`, e aí restam 3 turnos (iH1). */
export const RITMOS = {
  livre: { nome: 'Sem pressa', texto: 'Ninguém corre com você. Bom para aprender.' },
  normal: { nome: 'Com rival', texto: 'Um rival imaginário volta a LEO num turno marcado. Depois disso, você tem mais 3 turnos.', turno: { sail: 11, rocket: 12 } },
  dificil: { nome: 'Rival rápido', texto: 'O mesmo, com um rival que volta mais cedo.', turno: { sail: 8, rocket: 9 } },
};
export const TIPOS = { gelo: 'gelo', ciencia: 'ciência', gema: 'gema', vida: 'vida', industrial: 'industrial', isofuel: 'isofuel' };
const JUP = 5, SAT = 6, conta = (n, um, varios) => `${n} ${n === 1 ? um : varios}`, fichasTxt = n => conta(n, 'ficha', 'fichas'), passosTxt = n => conta(n, 'passo', 'passos'), tanques = n => conta(n, 'tanque', 'tanques');

export class Diamonds extends Nucleo {
  prepara() {
    const { sd, mapa } = this.dados, c = this.config; this.M = this.dados._M ??= new Mapa(mapa); this.nave = c.modo === 'sail' ? sd.naves.sail : sd.naves.rocket.find(n => n.id === c.nave); this.foguete = !this.nave.solar;
    this.limiteZona = this.foguete ? 4 : 3; this.fichasMapa = new Map(); const sobra = {};
    for (const [esp, l] of Object.entries(sd.fichas)) sobra[esp] = this.embaralha(l.flatMap(x => Array.from({ length: x.n }, () => ({ tipo: x.tipo, vp: x.vp, gotas: x.gotas || 0, img: x.img, esp }))));
    for (const n of mapa.nos) if (n.site && n.z <= this.limiteZona) this.fichasMapa.set(n.id, sobra[n.site.tipo].pop());
    const tira = (l, id) => id ? l.find(m => m.id === id) : l[this.sorteia(l.length)];
    this.missoes = [tira(sd.missoes.sail, c.missaoSail), this.foguete && tira(sd.missoes.rocket, c.missaoRocket)].filter(Boolean).map(m => ({ ...m, feita: false }));
    this.no = this.M.leo; this.wet = this.foguete ? 8 * U : U; this.turno = 0; this.fichas = []; this.pegas = []; this.vistas = new Map(); this.mov = null; this.moveu = this.operou = false;
    this.seguidasEmerg = 0; this.isru = { no: null, n: 0 }; this.oberths = []; this.voltou = null; this.lugares = new Set([this.no]); this.trilha = [];
  }
  get seco() { return this.nave.seco * U; }
  get passos() { return this.foguete ? passos(this.wet, this.seco) : 0; }
  get podeVoltar() { return this.fichas.length >= 4; }
  get turnoRival() { return RITMOS[this.config.ritmo]?.turno?.[this.config.modo] ?? null; }
  get thrust() { return netThrust(this.M, this.nave, this.no, this.wet); }
  get semForca() { return emergencia(this.M, this.nave, this.no, this.wet); }
  nome(no) { return this.M.nome(no); }
  /** O movimento que está acontecendo ou, antes dele, como ele começaria. */
  get estado() { return this.mov ?? parado(this.no, this.thrust.total, this.wet, { bonus: this.bonusGuardado || 0 }); }

  * jogo() {
    this.diz(`${this.nave.nome} em LEO, pronta para sair.`, { k: 'comeco' });
    for (const m of this.missoes) this.diz(`Missão: ${m.nome}. ${m.pt}`, { k: 'missao' });
    for (;;) {
      this.turno++; this.moveu = this.operou = false; this.mov = null; this.bonusGuardado = 0; this.usou = new Set(); this.fontes = []; this.burnsTurno = 0; this.fezEmerg = false; this.pegouNoTurno = false; this.trilha = [this.no];
      this.diz(`Turno ${this.turno}`, { k: 'turno', turno: this.turno });
      if (this.turnoRival && this.turno === this.turnoRival + 1) this.diz('O rival voltou a LEO. Este é o primeiro dos 3 turnos que restam (iH1).', { k: 'rival' });
      yield* this.umTurno();
      this.seguidasEmerg = this.fezEmerg ? this.seguidasEmerg + 1 : 0; this.confere();
      if (this.voltou) break;
      if (this.turnoRival && this.turno >= this.turnoRival + 3) { this.diz('Acabaram os 3 turnos depois da volta do rival. O jogo termina.', { k: 'rival' }); break; }
    }
    this.acaba();
  }

  // ---------- o turno: mover e/ou 1 operação, em qualquer ordem (iD1) ----------
  * umTurno() {
    while (!this.voltou) {
      const site = this.M.nos[this.no].site, ops = [], nao = [];
      if (!this.moveu) ops.push(...this.saidas(nao));
      const op = (pode, o, motivo, regra) => pode ? ops.push(o) : nao.push({ ...o, motivo, regra: this.operou ? R1 : regra });
      const ja = 'Você já fez a operação deste turno. É 1 por turno.', R1 = 'iD1', ficha = this.fichasMapa.has(this.no);
      op(!this.operou && ficha, { k: 'descobrir', texto: 'Pegar a ficha (Discovery)' }, this.operou ? ja : !site ? 'Você não está num site. Só há fichas nos hexágonos pretos.' : this.pegas.some(p => p.no === this.no) ? 'Você já pegou a ficha deste site.' : `Este site não tem ficha: nesta partida elas vão só até a zona ${this.foguete ? 'Ceres' : 'Mars'}.`, 'iF1');
      op(!this.operou && this.escondidas.length > 0, { k: 'scanner', texto: 'Scanner: espiar a água de até 3 fichas' }, this.operou ? ja : 'Você já viu a água de todas as fichas.', 'iF2');
      if (this.foguete) { const cheio = this.wet >= 32 * U; op(!this.operou && site?.agua > 0 && !cheio, { k: 'isru', texto: `ISRU Refuel: abastecer ${site?.agua ? tanques(site.agua) : ''} aqui`.replace('  ', ' ') }, this.operou ? ja : !site ? 'Você não está num site. O gelo que vira combustível fica nos sites.' : !site.agua ? 'A Hydration deste site é 0: não há gota desenhada no hexágono.' : 'O tanque está cheio: Wet Mass 32.', 'iF3'); }
      ops.push(...this.descartes(!this.moveu)); ops.push({ k: 'fim', texto: 'Encerrar o turno', passa: true });
      const r = yield* this.escolhe(this.moveu ? 'Você já se moveu. Falta algo neste turno?' : 'O que você faz neste turno?', ops, { sempre: true, k: 'turno', nao });
      if (r.k === 'passo') { yield* this.move(r); this.moveu = true; this.mov = null; this.bonusGuardado = 0; }
      else if (r.k === 'descobrir') this.descobre();
      else if (r.k === 'scanner') yield* this.scanner();
      else if (r.k === 'isru') this.refuel(site);
      else if (r.k === 'fim') return;
      else this.descarta(r);
    }
  }
  /** Fichas que dão água ou bonus burns e podem ser gastas agora. */
  descartes(movendo) {
    const vistos = new Set(), l = []; this.fichas.forEach((f, i) => {
      const k = f.tipo + f.vp + f.gotas; if (vistos.has(k)) return;
      if (f.gotas && this.foguete && this.wet < 32 * U) { vistos.add(k); l.push({ k: 'gota', i, texto: `Gastar ${TIPOS[f.tipo]} ${f.vp}: +${tanques(f.gotas)} de água, −${f.vp} VP` }); }
      if (f.tipo === 'isofuel' && movendo && !(this.foguete && this.semForca && !this.mov)) { vistos.add(k); l.push({ k: 'isofuel', i, texto: `Gastar isofuel: +2 bonus burns, −${f.vp} VP` }); }
    }); return l;
  }
  descarta(r) {
    const f = this.fichas.splice(r.i, 1)[0];
    if (r.k === 'gota') { const a = abastece(this.mov ? this.mov.wet : this.wet, f.gotas); this.wet = a.wet; if (this.mov) this.mov.wet = a.wet; this.diz(`Ficha de ${TIPOS[f.tipo]} ${f.vp} gasta: +${tanques(a.postos)}. Wet Mass agora em ${escreve(a.wet)}.`, { k: 'agua' }); }
    else { if (this.mov) this.mov.bonus += 2; else this.bonusGuardado += 2; this.fontes.push({ fonte: 'isofuel', n: 2 }); this.diz('Isofuel gasto: +2 bonus burns, só neste turno (iE3b).', { k: 'bonus' }); }
  }

  // ---------- movimento ----------
  /** As saídas possíveis do espaço atual; as que não dão vão para `nao`, com o motivo. */
  saidas(nao) {
    const e = this.estado, l = [], volta = this.podeVoltar, emerg = !this.mov && !e.bonus && this.semForca;
    for (const v of this.M.viz[e.no]) {
      const a = avalia(this.M, this.nave, e, v, { volta }), o = { k: 'passo', para: v.para, rota: v.rota };
      if (emerg && !v.pontilhada && a.cod !== 'leo' && !(this.nave.solar && a.pode)) { l.push({ ...o, emerg: true, custo: 0, texto: `Vela de emergência até ${this.nome(v.para)}` }); continue; }
      if (a.pode) l.push({ ...o, custo: a.custo.total, pivo: a.custo.pivo, doBonus: a.doBonus, doThrust: a.doThrust, texto: `${this.nome(v.para)}${a.custo.total ? ` · ${BURNS(a.custo.total)}` : ''}` });
      else nao.push({ ...o, texto: this.nome(v.para), motivo: a.motivo, regra: a.regra, cod: a.cod });
    }
    return l;
  }
  * move(r) {
    this.mov = this.estado; if (this.isru.no === this.no) this.isru = { no: null, n: 0 };
    for (;;) {
      if (r.k === 'passo') { if (yield* this.passo(r)) return; }
      else if (r.k === 'parar') { this.diz(`Parou em ${this.nome(this.no)}.${this.mov.burns || this.mov.bonus ? ' O que sobrou de burns se perde.' : ''}`, { k: 'parou' }); return; }
      else this.descarta(r);
      const nao = [], ops = [...this.saidas(nao), ...this.descartes(true), { k: 'parar', texto: 'Parar aqui', passa: true }];
      r = yield* this.escolhe('Para onde, agora?', ops, { sempre: true, k: 'mover', nao });
    }
  }
  /** Um espaço. Devolve true se o movimento acabou. */
  * passo(r) {
    const M = this.M, v = M.saida(this.no, r.rota), d = M.nos[v.para], nome = this.nome(v.para); let partes = [];
    if (r.emerg) { this.fezEmerg = true; this.mov = { ...this.mov, no: v.para, entrou: v.rota, burns: 0, bonus: 0 }; partes.push('vela de emergência: 1 espaço, sem gastar burn (iE5)'); }
    else {
      const a = avalia(M, this.nave, this.mov, v, { volta: this.podeVoltar }), c = a.custo; this.mov = anda(M, this.nave, this.mov, v, a); this.burnsTurno += c.total; this.gastaBonus(a.doBonus);
      if (c.pivo) partes.push('virou num Hohmann (2 burns)'); if (c.entra) partes.push('entrou num espaço de burn (1 burn)'); if (a.doBonus) partes.push(a.doBonus === c.total ? 'pago com bônus' : `${a.doBonus} pago com bônus`);
      if (a.doThrust && this.nave.consumo) partes.push(`gastou ${passosTxt(a.doThrust * this.nave.consumo)} de combustível: Wet Mass ${escreve(a.wet)}`);
      if (!c.total) partes.push('de graça');
    }
    this.no = this.mov.no; this.wet = this.mov.wet; this.lugares.add(this.no); this.trilha.push(this.no); this.diz(`${nome}: ${partes.join('; ')}.`, { k: 'passo', no: this.no });
    if (this.no === M.leo) { this.voltou = this.turno; this.diz(`De volta a LEO no turno ${this.turno}, com ${fichasTxt(this.fichas.length)}!`, { k: 'volta' }); this.confere(); return true; }
    if (d.perigo) {
      const dado = this.d6('um dado de perigo'); const oque = d.perigo === 'aerobrake' ? 'paraquedas' : 'caveira';
      if (dado === 1) {
        this.diz(`Perigo em ${nome} (${oque}): saiu 1. A nave se danificou: perde metade das fichas, arredondada para cima, e para aqui (iE4).`, { k: 'dano', dado }); this.sofreu = true; this.confere(); yield* this.perdeMetade(); return true;
      }
      this.diz(`Perigo em ${nome} (${oque}): saiu ${dado}. Passou: só o 1 danifica a nave.`, { k: 'perigo', dado });
    }
    if (d.flyby && !r.emerg) {
      const ob = d.flyby === 'thrust', x = ob ? this.nave.thrust : d.flyby;
      if (ob && this.mov.viuOberth) this.diz('O Solar Oberth só dá bônus uma vez por turno (iE3a).', { k: 'bonus' });
      else { this.fontes.push({ fonte: ob ? 'oberth' : d.z === JUP && nome.includes('Jupiter') ? 'jupiter' : d.z === SAT && nome.includes('Saturn') ? 'saturno' : 'flyby', n: x }); this.diz(`${nome}: +${BURNS(x).replace('burn', 'bonus burn')}, sem gastar combustível, só neste turno (iE3a).`, { k: 'bonus' }); if (ob) { this.mov.viuOberth = true; if (!this.oberths.includes(this.turno)) this.oberths.push(this.turno); } }
    }
    this.confere();
    if (d.site) { this.diz(`Pousou em ${nome}. Pousar encerra o movimento (iE1l).`, { k: 'pouso' }); return true; }
    if (r.emerg) { this.diz('A vela de emergência anda só 1 espaço, sem deslizar depois.', { k: 'parou' }); return true; }
    return false;
  }
  /** Gasta bônus primeiro das fontes ainda não usadas: ajuda as missões de flyby. */
  gastaBonus(n) { for (; n > 0; n--) { const f = this.fontes.find(x => x.n && !this.usou.has(x.fonte)) ?? this.fontes.find(x => x.n); if (!f) return; f.n--; this.usou.add(f.fonte); } }
  * perdeMetade() {
    let n = Math.ceil(this.fichas.length / 2); if (!n) this.diz('Você não tinha fichas para perder.', { k: 'perda' });
    for (; n > 0; n--) {
      const r = yield* this.escolhe(`Escolha a ficha que você perde (${n === 1 ? 'a última' : `faltam ${n}`})`, this.fichas.map((f, i) => ({ k: 'perder', i, texto: `${TIPOS[f.tipo]} ${f.vp} VP` })), { k: 'perder', sempre: true });
      const f = this.fichas.splice(r.i, 1)[0]; this.diz(`Perdeu a ficha de ${TIPOS[f.tipo]}, ${f.vp} VP.`, { k: 'perda' });
    }
  }

  // ---------- operações ----------
  get escondidas() { return [...this.fichasMapa.keys()].filter(n => !this.vistas.has(n)); }
  descobre() {
    this.trava('a ficha deste site'); const f = this.fichasMapa.get(this.no); this.fichasMapa.delete(this.no); this.operou = this.pegouNoTurno = true; this.fichas.push(f); this.pegas.push({ no: this.no, ...f });
    this.diz(`${this.nome(this.no)}: ficha de ${TIPOS[f.tipo]}, ${f.vp} VP${f.gotas ? `, com ${conta(f.gotas, 'gota', 'gotas')}` : ''}.`, { k: 'ficha', ficha: f }); this.confere();
    if (this.fichas.length === 4) this.diz('Com 4 fichas, você já pode voltar a LEO (iH1). Ou seguir em busca de mais.', { k: 'podevoltar' });
  }
  * scanner() {
    const alvos = []; while (alvos.length < 3) {
      const l = this.escondidas.filter(n => !alvos.includes(n)); if (!l.length) break;
      const r = yield* this.escolhe(`Scanner: escolha o site ${alvos.length + 1} de até 3`, [...l.map(no => ({ k: 'alvo', no, texto: this.nome(no) })), ...(alvos.length ? [{ k: 'pronto', texto: `Espiar ${alvos.length === 1 ? 'só este' : 'só estes 2'}`, passa: true }] : [{ k: 'desiste', texto: 'Desistir do scanner', passa: true }])], { sempre: true, k: 'scanner', alvos: [...alvos] });
      if (r.k === 'desiste') return; if (r.k === 'pronto') break; alvos.push(r.no);
    }
    this.trava('a água destas fichas'); this.operou = true;
    for (const n of alvos) { const g = this.fichasMapa.get(n).gotas; this.vistas.set(n, g); this.diz(`Scanner em ${this.nome(n)}: ${g ? `a ficha tem ${conta(g, 'gota', 'gotas')}` : 'a ficha não tem gotas'}.`, { k: 'scanner', no: n }); }
  }
  refuel(site) {
    const a = abastece(this.wet, site.agua), antes = this.wet; this.operou = true; this.wet = a.wet; this.isru = { no: this.no, n: (this.isru.no === this.no ? this.isru.n : 0) + a.postos };
    this.diz(`ISRU Refuel em ${site.nome}: +${tanques(a.postos)}, um por gota do site. Wet Mass de ${escreve(antes)} para ${escreve(a.wet)} (iF3).`, { k: 'agua' }); this.confere();
  }

  // ---------- missões e fim ----------
  /** Quanto de uma missão já está feito: { feito, n, ok }. */
  progresso(m) {
    const r = m.regra, sites = r.sites?.map(s => this.M.porNome.get(s)), q = (feito, n) => ({ feito: Math.min(feito, n), n, ok: feito >= n });
    switch (r.k) {
      case 'ficha': return q(this.pegas.filter(p => sites.includes(p.no)).length, r.n);
      case 'sinodico': return q(this.pegas.filter(p => this.M.nos[p.no].site.sinodico).length, r.n);
      case 'zona': return q(this.pegas.filter(p => r.zonas.includes(this.M.nos[p.no].z)).length, r.n);
      case 'tipo': return q(this.fichas.filter(f => f.tipo === r.tipo).length, r.n);
      case 'total': return q(this.fichas.length, r.n);
      case 'espectros': return q(new Set(this.fichas.map(f => f.esp)).size, 6);
      case 'dano': return q(this.sofreu ? 1 : 0, 1);
      case 'chegar': return q(sites.some(s => this.lugares.has(s)) ? 1 : 0, 1);
      case 'isru': return q(this.isru.n, r.n);
      case 'emergencia': return q(this.seguidasEmerg, r.n);
      case 'flyby': return q(this.usou?.has(r.planeta) ? 1 : 0, 1);
      case 'flybyficha': return q((this.usou?.has(r.planeta) ? 1 : 0) + (this.usou?.has(r.planeta) && this.pegouNoTurno ? 1 : 0), 2);
      case 'burns': return q(this.burnsTurno ?? 0, r.n);
      case 'saida': return q([...this.lugares].some(n => this.M.nos[n].nome === 'Jupiter-Sol-Jupiter Exit') ? 1 : 0, 1);
      case 'oberth': return q(this.oberths.length, r.n);
      case 'passos': return q(this.passos, r.n);
    } throw new Error('Missão sem regra: ' + r.k);
  }
  confere() { for (const m of this.missoes) if (!m.feita && !m.fim && this.progresso(m).ok) { m.feita = true; this.diz(`Missão cumprida: ${m.nome}, ${m.vp} VP!`, { k: 'cumpriu' }); } }
  /** A conta dos pontos como estaria agora. */
  placar() {
    const fichas = this.fichas.reduce((a, f) => a + f.vp, 0), missoes = this.missoes.map(m => ({ nome: m.nome, vp: m.vp, ok: m.feita || (!!m.fim && this.progresso(m).ok) }));
    const corrida = !this.voltou ? 0 : !this.turnoRival || this.voltou <= this.turnoRival ? 4 : 3;
    return { fichas, missoes, corrida, total: fichas + corrida + missoes.reduce((a, m) => a + (m.ok ? m.vp : 0), 0) };
  }
  acaba() {
    for (const m of this.missoes) if (m.fim && this.progresso(m).ok) { m.feita = true; this.diz(`Missão cumprida: ${m.nome}, ${m.vp} VP!`, { k: 'cumpriu' }); }
    const p = this.placar(); this.fim = { ...p, voltou: this.voltou, turnos: this.turno, nivel: nivel(p.total, this.config.modo) }; this.diz(`Fim: ${p.total} VP. ${this.fim.nivel.nome}.`, { k: 'fim' });
  }
}
/** Faixas de pontos: nossas, medidas com partidas automáticas. O manual só compara jogadores entre si. */
export const NIVEIS = { sail: [[0, 'Cadete'], [16, 'Piloto'], [22, 'Comandante'], [29, 'Lenda do espaço']], rocket: [[0, 'Cadete'], [18, 'Piloto'], [25, 'Comandante'], [33, 'Lenda do espaço']] };
export const nivel = (vp, modo) => { const l = NIVEIS[modo], i = l.findLastIndex(x => vp >= x[0]); return { nome: l[i][1], prox: l[i + 1] ? { vp: l[i + 1][0], nome: l[i + 1][1] } : null }; };
export const novaConfig = (modo, x = {}) => ({ jogo: 'sd', versao: VERSAO, modo, ritmo: 'livre', semente: crypto.getRandomValues(new Uint32Array(1))[0], ...x });
