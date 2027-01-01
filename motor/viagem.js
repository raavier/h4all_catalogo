// Andar no Space Diamonds: o que um passo custa, por que não dá, e a procura de rotas (neste turno e em vários).
import { gasta, passos, classe } from './regua.js';

/** O estado de um movimento. `entrou` é a rota usada para chegar aqui neste turno (null = ainda não saiu). */
export const parado = (no, burns, wet, x = {}) => ({ no, entrou: null, burns, bonus: 0, wet, oberth: false, gastos: 0, ...x });
/** Quantos burns custa sair de `e.no` pela saída `v`: virar num Hohmann são 2, entrar num espaço de burn é 1. */
export function custo(M, e, v) { const pivo = M.vira(e.no, e.entrou, v.rota) ? 2 : 0, d = M.nos[v.para], entra = d.t === 'burn' || d.rotulo === 'saida' ? 1 : 0; return { pivo, entra, total: pivo + entra }; }
export const BURNS = n => `${n} ${n === 1 ? 'burn' : 'burns'}`;

/** Avalia um passo. Devolve { pode, custo, doBonus, doThrust, wet, motivo, regra }: quando não dá, o motivo é para quem joga ler. */
export function avalia(M, nave, e, v, { volta = true } = {}) {
  const c = custo(M, e, v), nome = M.nome(v.para), nao = (motivo, regra, cod) => ({ pode: false, custo: c, motivo, regra, cod });
  if (v.pontilhada) return nao('Linha pontilhada não é usada no Space Diamonds. Ela é o caminho do aerobrake, do jogo completo.', 'iE1d', 'pontilhada');
  if (v.rota === e.entrou && M.nos[e.no].rotulo !== 'saida') return nao('Você acabou de vir por esta linha. No mesmo turno não se volta por onde veio.', 'iE1e', 'volta');
  if (v.para === M.leo && !volta) return nao('Você só pode voltar a LEO com 4 fichas ou mais.', 'iH1', 'leo');
  const doBonus = Math.min(c.total, e.bonus), doThrust = c.total - doBonus, porque = c.pivo && c.entra ? 'virar no Hohmann (2) e entrar num espaço de burn (1)' : c.pivo ? 'virar num Hohmann' : 'entrar num espaço de burn';
  if (doThrust > e.burns) return nao(`Custa ${BURNS(c.total)} (${porque}), e você ${e.burns + e.bonus ? 'só tem ' + BURNS(e.burns + e.bonus) : 'não tem mais nenhum'} neste turno.`, c.pivo ? 'iE1i' : 'iE1g', 'burns');
  const wet = nave.consumo && doThrust ? gasta(e.wet, nave.seco * 36, doThrust * nave.consumo) : e.wet;
  if (wet === null) return nao(`${BURNS(doThrust)} gastam ${doThrust * nave.consumo} passos de combustível, e você tem ${passos(e.wet, nave.seco * 36)}.`, 'iE6e', 'combustivel');
  return { pode: true, custo: c, doBonus, doThrust, wet };
}
/** O estado depois do passo, sem contar o dado de perigo. */
export function anda(M, nave, e, v, a) {
  const d = M.nos[v.para], ob = d.flyby === 'thrust', ganho = ob ? (e.oberth ? 0 : nave.thrust) : d.flyby || 0;
  return { ...e, no: v.para, entrou: v.rota, burns: e.burns - a.doThrust, bonus: e.bonus - a.doBonus + ganho, wet: a.wet, oberth: e.oberth || ob, gastos: e.gastos + a.doThrust };
}
/** O net thrust no começo de um movimento, com a conta aberta. */
export function netThrust(M, nave, no, wet) {
  const z = M.nos[no].z, solar = nave.solar ? M.zonas[z].solar : 0, c = nave.solar ? null : classe(wet), mod = nave.solar ? solar : c.mod;
  return { base: nave.thrust, mod, total: Math.max(0, nave.thrust + mod), porque: nave.solar ? 'zona' : 'classe', classe: c?.nome, zona: z };
}
/** Precisa da vela de emergência? Sail sem thrust, ou foguete sem combustível para um burn. */
export const emergencia = (M, nave, no, wet) => nave.solar ? netThrust(M, nave, no, wet).total <= 0 : passos(wet, nave.seco * 36) < nave.consumo;

class Fila { // heap simples
  constructor() { this.h = []; } get n() { return this.h.length; }
  poe(k, v) { const h = this.h; let i = h.length; h.push([k, v]); while (i) { const p = (i - 1) >> 1; if (h[p][0] <= k) break; h[i] = h[p]; i = p; } h[i] = [k, v]; }
  tira() { const h = this.h, r = h[0], u = h.pop(); if (h.length) { let i = 0; for (;;) { let f = 2 * i + 1; if (f >= h.length) break; if (f + 1 < h.length && h[f + 1][0] < h[f][0]) f++; if (h[f][0] >= u[0]) break; h[i] = h[f]; i = f; } h[i] = u; } return r[1]; }
}
const caminho = r => { const l = []; for (; r; r = r.de) l.push(r); return l.reverse(); };

/** Tudo o que dá para alcançar neste turno a partir de `e`. Mapa: espaço → rotas, da mais barata para a mais segura. */
export function alcance(M, nave, e, { volta = true, limite = true } = {}) {
  const fila = new Fila(), vistos = new Map(), out = new Map();
  const nova = (est, de, perigos, tam, flybys) => {
    const k = est.no + ':' + est.entrou, l = vistos.get(k) ?? [], r = { ...est, perigos, tam, flybys, de };
    if (l.some(o => o.gastos <= r.gastos && o.bonus >= r.bonus && o.perigos <= r.perigos && (!o.oberth || r.oberth))) return; l.push(r); vistos.set(k, l); fila.poe(r.gastos * 1e4 + perigos * 200 + tam, r);
  };
  nova({ ...e, ...(limite ? {} : { burns: 99 }) }, null, 0, 0, []); let giros = 0;
  const nv = limite ? nave : { ...nave, consumo: 0 };
  while (fila.n && giros++ < 60000) {
    const r = fila.tira();
    if (r.de) { const l = out.get(r.no) ?? []; if (!l.some(o => o.perigos <= r.perigos && o.gastos <= r.gastos)) { l.push(r); out.set(r.no, l); } }
    if (r.de && (M.nos[r.no].site || r.no === M.leo)) continue;
    for (const v of M.viz[r.no]) {
      const a = avalia(M, nv, r, v, { volta }); if (!a.pode) continue;
      const s = anda(M, nv, r, v, a), fly = M.nos[v.para].flyby; if (fly && r.flybys.includes(v.para)) s.bonus = r.bonus - a.doBonus;
      nova(s, r, r.perigos + (M.nos[v.para].perigo ? 1 : 0), r.tam + 1, fly ? [...r.flybys, v.para] : r.flybys);
    }
  }
  return new Map([...out].map(([no, l]) => [no, l.map(r => ({ gastos: r.gastos, bonus: r.bonus, perigos: r.perigos, wet: r.wet, passos: caminho(r).slice(1).map(x => ({ no: x.no, rota: x.entrou, gastos: x.gastos, bonus: x.bonus, burns: x.burns, wet: x.wet })) }))]));
}

/** Viagens de vários turnos, sem abastecer no meio: o menor número de turnos e, nele, o menor gasto. `seguro` evita todo espaço de perigo. Mapa: espaço → melhor viagem { turnos, gastos, perigos, paradas }. `alvo` para a procura logo depois de achar. */
export function viagens(M, nave, e, { volta = true, alvo = null, maxTurnos = 12, podeMover = true, seguro = false } = {}) {
  const fila = new Fila(), vistos = new Map(), out = new Map();
  const nova = (r) => {
    const k = r.no + ':' + r.entrou, l = vistos.get(k) ?? [], sobra = r.burns + r.bonus;
    if (l.some(o => o.turno <= r.turno && o.total <= r.total && (o.turno < r.turno || (o.burns + o.bonus >= sobra && o.bonus >= r.bonus)))) return;
    l.push(r); vistos.set(k, l); fila.poe(r.turno * 1e6 + r.total * 2e3 + r.perigos * 100 + Math.min(99, r.tam), r);
  };
  const comeca = (no, wet, turno, de, total, perigos, tam) => ({ ...parado(no, netThrust(M, nave, no, wet).total, wet), turno, de, total, perigos, tam, flybys: [], emerg: emergencia(M, nave, no, wet), inicio: true });
  const p = podeMover ? { ...e, turno: 1, de: null, total: 0, perigos: 0, tam: 0, flybys: [], emerg: e.entrou == null && e.bonus === 0 && emergencia(M, nave, e.no, e.wet), inicio: e.entrou == null } : comeca(e.no, e.wet, 2, null, 0, 0, 0);
  nova(p); let giros = 0;
  while (fila.n && giros++ < 90000) {
    const r = fila.tira(); if (r.turno > maxTurnos) break;
    if (r.de && !out.has(r.no) && !r.inicio) { out.set(r.no, r); if (r.no === alvo) break; }
    if (r.de && !r.inicio) { if (r.no === M.leo) continue; nova(comeca(r.no, r.wet, r.turno + 1, r, r.total, r.perigos, r.tam)); if (M.nos[r.no].site || r.parou) continue; }
    for (const v of M.viz[r.no]) {
      let a = avalia(M, nave, r, v, { volta }), parou = false; const d = M.nos[v.para], per = r.perigos + (d.perigo ? 1 : 0); if (seguro && d.perigo) continue;
      if (r.inicio && r.emerg && !(nave.solar && a.pode)) { if (v.pontilhada || (v.para === M.leo && !volta)) continue; a = { pode: true, doThrust: 0, doBonus: 0, wet: r.wet }; parou = true; }
      if (!a.pode) continue;
      const s = anda(M, nave, r, v, a), ja = d.flyby && r.flybys.includes(v.para); if (ja) s.bonus = r.bonus - a.doBonus;
      nova({ ...s, flybys: d.flyby && !ja ? [...r.flybys, v.para] : r.flybys, bonus: parou ? 0 : s.bonus, burns: parou ? 0 : s.burns, turno: r.turno, de: r, total: r.total + a.doThrust, perigos: per, tam: r.tam + 1, parou, emergPasso: parou, inicio: false });
    }
  }
  const monta = r => { const l = caminho(r).filter(x => !x.inicio || !x.de); return { turnos: r.turno, gastos: r.total, perigos: r.perigos, wet: r.wet, passos: l.filter(x => x.de).map(x => ({ no: x.no, rota: x.entrou, turno: x.turno, emerg: !!x.emergPasso })) }; };
  return { giros, para: no => out.has(no) ? monta(out.get(no)) : null, tem: no => out.has(no), resumo: no => { const r = out.get(no); return r && { turnos: r.turno, gastos: r.total, perigos: r.perigos }; } };
}
