// O conselheiro dos Futures: tentar quando tudo está pronto. Devolve null quando não tem nada a dizer.
import { plural } from './voo.js';

export function conselhoF(P, { o, i, diz }) {
  const l = o.map((x, j) => [x, j]).filter(([x]) => x.k === 'futuro').sort((a, b) => (P.textoF(b[0].f).vp ?? 8) - (P.textoF(a[0].f).vp ?? 8)); if (!l.length) return null; const [x, j] = l[0], t = P.textoF(x.f), gasto = x.f === 'uplift' ? 20 : 0, paga = P.monetizado ? P.podeFinao : P.aquas - gasto >= P.finao, resta = P.cen.max - P.ano;
  if (!paga && resta > 4 && !P.monetizado) { const r = i('renda'); return r >= 0 ? diz(r, 'Junte dinheiro para o FINAO', `O Future ${t.nome} está pronto. Com ${plural(P.finao, 'Aqua', 'Aquas')} você o cumpre sem depender do dado, e sem arriscar uma vida.`) : null; }
  return diz(j, o[j].texto, `Está tudo no lugar. ${P.cen.ceo && !P.estrelas.length ? 'Um Future cumprido é o que o conselho vai cobrar na última reunião.' : t.fim ?? t.efeito}`, paga ? 'Pague o FINAO, e o dado não conta.' : 'O dado só falha no 1.');
}
