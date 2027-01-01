// A conta dos burns de uma viagem, sem tela: o que entra, o que sai, o que sobra e o que dizer em cada parada.
import { num } from '../motor/voo.js';

/** A conta de um turno. `e` é o estado antes do primeiro passo; cada evento é um passo, feito pelo `evento` de cada jogo. */
export const novaConta = (turno, e, no, emVoo) => ({ turno, burns: e.burns, bonus: e.bonus, emVoo, no, evs: [] });
export const sobraDe = c => c.evs.length ? c.evs.at(-1).sobra : c.burns + c.bonus;
const vezes = (n, um, varios) => n === 1 ? um : `de ${n} ${varios}`, flyby = nome => nome.replace(/^Flyby/, 'flyby');
/** "2 da nave + 2 do flyby de Venus − 1 do espaço de burn = 3": a conta inteira numa linha. */
export function soma(c) {
  if (c.evs.some(x => x.emerg)) return 'a vela de emergência não gasta nenhum';
  const p = [`${num(c.burns)} ${c.emVoo ? 'que restavam' : 'da nave'}`], g = new Map(), viradas = c.evs.filter(x => x.pivo), burns = c.evs.filter(x => x.entra), ajuste = c.evs.reduce((a, x) => a + (x.ajuste || 0), 0); if (c.bonus) p.push(`+ ${num(c.bonus)} ${c.emVoo ? 'de bônus' : 'de isofuel'}`);
  for (const x of c.evs) if (x.ganho) g.set(x.fonte, (g.get(x.fonte) ?? 0) + x.ganho); for (const [nome, n] of g) p.push(`+ ${num(n)} ${nome === 'isofuel' ? 'de isofuel' : `do ${flyby(nome)}`}`);
  if (viradas.length) p.push(`− ${2 * viradas.length} ${vezes(viradas.length, 'da virada', 'viradas')}`); if (burns.length) p.push(`− ${burns.length} ${vezes(burns.length, 'do espaço de burn', 'espaços de burn')}`); if (Math.abs(ajuste) > 1e-6) p.push(`${ajuste < 0 ? '−' : '+'} ${num(Math.abs(ajuste))} porque o motor mudou no caminho`);
  return `${p.join(' ')} = **${num(sobraDe(c))}**`;
}
/** As paradas de um passo: a virada, no espaço de onde se sai, e o que há no espaço onde se entra. Cada uma tem a etiqueta do mapa e as linhas do painel. */
export function paradas(x, u = 'turno') {
  const l = [], pago = x.doBonus ? x.doBonus === x.pivo + x.entra ? ' Pago com bônus.' : ` ${num(x.doBonus)} pago com bônus.` : '', comb = x.comb ? ` Gastou ${num(x.comb)} ${x.comb === 1 ? 'passo' : 'passos'} de combustível.` : '', fim = pago + comb;
  if (x.pivo) l.push({ no: x.de, t: '−2 virada', curta: '−2 virada', k: 'gasta', sobra: x.sobraVirada, linhas: [{ t: `**Virada em ${x.nomeDe}**: −2 burns. A nave saiu por uma linha que não é a continuação daquela por onde entrou.${x.entra ? '' : fim}` }] }); else if (x.pivoLivre) l.push({ no: x.de, t: 'virada grátis', curta: 'virada grátis', k: 'ganha', sobra: x.sobraVirada, linhas: [{ t: `**Virada em ${x.nomeDe}**: de graça, com o Bonus Pivot.` }] });
  const t = [], curta = [], linhas = []; let k = null;
  if (x.entra) { t.push(x.lander ? '−1 lander burn' : '−1 burn'); curta.push('−1'); k = 'gasta'; linhas.push({ t: `**${x.nome}**: −1 burn. ${x.lander ? 'É um lander burn: só o motor paga, bônus não vale.' : x.saida ? 'É a saída do mapa.' : 'É um espaço de burn, a bolinha rosa.'}${fim}` }); }
  if (x.ganho) { t.push(`+${num(x.ganho)} ${flyby(x.fonte)}`); curta.push(`+${num(x.ganho)}`); k = 'ganha'; linhas.push({ t: x.fonte === 'isofuel' ? `**Isofuel gasto**: +${num(x.ganho)} bonus burns.` : `**${x.nome}**: +${num(x.ganho)} ${x.ganho === 1 ? 'bonus burn' : 'bonus burns'}. ${x.cinto ? 'O cinto empurra esta nave' : 'A gravidade empurra a nave'}, sem gastar combustível. Valem só neste ${u}.` }); }
  if (x.emerg) { t.push('vela de emergência'); k ??= 'ganha'; linhas.push({ t: `**Vela de emergência** até ${x.nome}: 1 espaço, sem gastar burn.` }); }
  for (const q of x.textos ?? []) linhas.push({ t: q }); const pr = x.log?.find(q => q.dado);
  if (x.perigo) { t.push(pr ? `dado ${pr.dado}: ${pr.k === 'dano' ? 'dano' : 'passou'}` : 'perigo'); k = pr?.k === 'dano' || !pr ? 'perigo' : k ?? 'neutra'; if (!x.log) linhas.push({ t: `**${x.nome}**: perigo, 1 dado.` }); }
  for (const q of x.log ?? []) if (!['passo', 'motor', 'turno'].includes(q.k) && !(q.k === 'bonus' && x.ganho)) linhas.push({ t: q.t, dado: q.dado, dano: q.k === 'dano' });
  if (x.cinto && !x.ganho && (x.textos?.length || pr)) { t.push(pr ? `Radiation Belt: dado ${pr.dado}` : 'Radiation Belt: nada aqui'); k ??= pr?.k === 'dano' ? 'perigo' : 'neutra'; } if (x.site) { t.push('pouso'); k ??= 'neutra'; }
  if (t.length || linhas.length) l.push({ no: x.no, t: t.join(' · ') || x.nome, curta: curta.join(' '), k: k ?? 'neutra', sobra: x.sobra, linhas }); return l;
}
/** As etiquetas da rota antes de andar: só onde se gasta e onde se ganha. */
export function etiquetas(contas) { const m = new Map(); for (const c of contas) for (const x of c.evs) for (const p of paradas(x)) if (p.curta) { const v = m.get(p.no); m.set(p.no, v ? { ...v, t: `${v.t} ${p.curta}` } : { no: p.no, t: p.curta, k: p.k }); } return [...m.values()].sort((a, b) => b.t.length - a.t.length); }
