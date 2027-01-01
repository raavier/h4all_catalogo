// O motor é determinístico: a mesma config e as mesmas respostas dão sempre a mesma partida. Salvar é guardar as duas.
export const FIM = Symbol('fim da partida');
/** Interrompe a cópia que testa uma escolha, no instante em que algo novo apareceria. */
class Novidade { constructor(oque) { this.oque = oque; } }

export class Nucleo {
  constructor(dados, config, respostas = []) { this.dados = dados; this.config = config; this.reinicia(respostas); }
  reinicia(respostas) {
    this.semente = this.config.semente >>> 0; this.respostas = []; this.limite = 0; this.novidade = null; this.ultima = null; this.log = []; this.fim = null; this.pedido = null;
    this.prepara(); this.it = this.jogo(); this.avanca();
    for (const r of respostas) this.responder(r);
  }
  avanca(v) { const r = this.it.next(v); this.pedido = r.done ? null : r.value; }
  responder(i) {
    if (!this.pedido?.opcoes[i]) throw new Error('Resposta que não existe');
    this.ultima = this.pedido.opcoes[i].texto; this.respostas.push(i); this.marcaLog = this.log.length; this.avanca(i);
  }
  /** Só volta até a última coisa revelada: dado rolado ou ficha virada não se desfaz. */
  get podeDesfazer() { return this.respostas.length > this.limite; }
  desfazer() { if (this.podeDesfazer) this.reinicia(this.respostas.slice(0, -1)); }
  /** Algo que quem joga não sabia vai aparecer: `oque` diz o que é, sem dizer o resultado. */
  trava(oque = 'algo novo') {
    if (this.espiando) throw new Novidade(oque);
    if (this.limite !== this.respostas.length || !this.novidade) this.novidade = oque; this.limite = this.respostas.length;
  }
  /** O que a escolha `i` faria aparecer, ou null se ela puder ser desfeita. Testa numa cópia, que para antes do primeiro sorteio: nada do resultado sai daqui. */
  espia(i) {
    const p = new this.constructor(this.dados, this.config, this.respostas); p.espiando = true;
    try { p.responder(i); return null; } catch (e) { if (e instanceof Novidade) return e.oque; throw e; }
  }
  salvar() { return { config: this.config, respostas: [...this.respostas] }; }

  /** Pergunta a quem joga. Sem opção devolve null; com uma só, ela vale sem perguntar (a não ser com `sempre`). */
  *escolhe(texto, opcoes, extra = {}) {
    if (!opcoes.length) return null;
    if (opcoes.length === 1 && !extra.sempre) return opcoes[0];
    return opcoes[yield { texto, opcoes, ...extra }];
  }
  *confirma(texto, sim, nao = 'Não', extra) { return (yield* this.escolhe(texto, [{ texto: sim, v: true }, { texto: nao, v: false, passa: true }], extra)).v; }
  sorteia(n) {
    this.semente = (this.semente + 0x6D2B79F5) >>> 0; let t = this.semente;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) % n;
  }
  rola(faces, oque = 'o resultado de um dado') { this.trava(oque); return faces[this.sorteia(faces.length)]; }
  d6(oque) { return this.rola([1, 2, 3, 4, 5, 6], oque); }
  embaralha(l) { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = this.sorteia(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /** Uma linha do diário. `k` diz o que houve; `q` é o id de quem fez e `a` o de quem sofreu, para a tela mostrar. */
  diz(t, x = {}) { this.log.push({ t, ...x }); }
}
