// As explicações: o que é cada coisa e por que dá ou não dá. Textos nossos; os códigos são os parágrafos do manual.
import { ZONAS } from '../motor/mapa.js';
import { avalia, anda, alcance, netThrust, emergencia, parado, BURNS } from '../motor/viagem.js';
import { novaConta } from './burns.js';
import { passos as conta, escreve, classe } from '../motor/regua.js';
import { TIPOS } from '../motor/diamonds.js';
const per = n => `${n} ${n === 1 ? 'perigo' : 'perigos'}`, psTxt = n => `${n} ${n === 1 ? 'passo' : 'passos'}`, esp = n => `${n} ${n === 1 ? 'espaço' : 'espaços'}`;

/** O que é este tipo de espaço, em duas frases. */
export function oque(M, no) {
  const n = M.nos[no];
  if (n.site) return 'Um **Site**: lugar onde se pousa. Pousar e decolar são de graça, mas pousar encerra o movimento do turno (iE1l).';
  if (n.rotulo === 'LEO') return '**LEO**, a órbita baixa da Terra: a partida e a chegada. Só se volta aqui com 4 fichas ou mais, e a volta encerra o jogo (iH1).';
  if (n.rotulo === 'saida') return 'A saída para fora do mapa, com estrelas. Entrar custa 1 burn, e só dá para voltar pelo mesmo caminho.';
  if (n.flyby === 'thrust') return `O **Solar Oberth**: passar raspando no Sol. Custa 1 burn, tem perigo, e dá bonus burns iguais ao thrust da nave, uma vez por turno (iE3a).`;
  if (n.flyby) return `Um **Flyby**: a gravidade do planeta empurra a nave. Entrar dá +${n.flyby} bonus ${n.flyby === 1 ? 'burn' : 'burns'}, que não gastam combustível e valem só neste turno (iE3a).`;
  const p = n.perigo === 'aerobrake' ? ' O paraquedas é um perigo: ao entrar, rola-se 1 dado, e o 1 danifica a nave (iE4).' : n.perigo ? ' A caveira é um perigo: ao entrar, rola-se 1 dado, e o 1 danifica a nave (iE4).' : '';
  if (n.t === 'burn') return 'Um **Burn Space**, de cor magenta: entrar custa 1 burn (iE1g). Depois de entrar, você pode sair para qualquer lado, de graça.' + p;
  if (n.t === 'hohmann') return 'Um **Hohmann**: esquina sem ícone. Passar reto é de graça; virar custa 2 burns (iE1i). Se você parar aqui, no turno seguinte sai para qualquer lado sem pagar a virada (iE1j).';
  if (n.t === 'radhaz') return 'Um **Radiation Belt**. No Space Diamonds ele não faz nada: passe e vire de graça. No jogo completo, ele queima cartas.';
  return 'Um **Lagrange**: esquina com ícone redondo. Entrar é de graça, e virar também (iE1h).' + p;
}
/** O que pode sair numa ficha desta letra. */
export function chances(sd, letra) { const l = sd.fichas[letra], n = l.reduce((a, x) => a + x.n, 0), t = {}; for (const x of l) { t[x.tipo] ??= { n: 0, min: 9, max: 0 }; t[x.tipo].n += x.n; t[x.tipo].min = Math.min(t[x.tipo].min, x.vp); t[x.tipo].max = Math.max(t[x.tipo].max, x.vp); } return { n, media: l.reduce((a, x) => a + x.n * x.vp, 0) / n, l: Object.entries(t).sort((a, b) => b[1].n - a[1].n).map(([k, v]) => ({ tipo: k, nome: TIPOS[k], ...v, pct: Math.round(v.n / n * 100) })) }; }

// ---------- fichas: o que é cada tipo e para que serve nesta partida ----------
const TIPO_E = { gelo: 'água congelada', ciencia: 'uma descoberta para os cientistas', gema: 'pedras preciosas', vida: 'sinais de vida', industrial: 'material bom para a indústria', isofuel: 'um combustível raro e forte' };
const GUARDA = 'Não se gasta: guarde até o fim, pelos VP.', PERDE = 'mas você perde a ficha e os VP dela';
/** Uma ou duas frases sobre um tipo de ficha. Com `f`, fala daquela ficha; sem ela, do tipo em geral. Devolve { nome, texto, missao }. */
export function oqueFicha(P, tipo, f) {
  const nome = TIPOS[tipo][0].toUpperCase() + TIPOS[tipo].slice(1), gasta = tipo === 'isofuel' || (P.foguete && (f ? f.gotas > 0 : ['gelo', 'ciencia'].includes(tipo)));
  const uso = tipo === 'isofuel' ? `Guarde pelos VP, ou gaste ao se mover: dá +2 bonus burns só naquele turno, ${PERDE}.`
    : gasta && f ? `Guarde pelos VP, ou gaste como combustível: +${f.gotas} ${f.gotas === 1 ? 'tanque' : 'tanques'} de água, ${PERDE}.`
    : gasta && tipo === 'gelo' ? `Guarde pelos VP, ou gaste como combustível: 1 tanque de água por gota, ${PERDE}.`
    : gasta ? `Guarde pelos VP. Se tiver gotas, também pode virar combustível: 1 tanque de água por gota, ${PERDE}.`
    : tipo === 'gelo' ? 'Só um foguete usa a água como combustível. Na sua sail, guarde até o fim, pelos VP.' : GUARDA;
  const m = P.missoes.find(m => m.regra.k === 'tipo' && m.regra.tipo === tipo), q = m && P.progresso(m);
  return { nome, texto: `**${nome}**: ${TIPO_E[tipo]}. ${uso}`, missao: m ? `Conta para a sua missão **${m.nome}**: você tem ${q.feito} de ${q.n}.${gasta ? ' Se gastar, ela deixa de contar.' : ''}` : null };
}

/** O espaço de onde veio uma ficha que ainda é sua. O diário guarda a própria ficha, na mesma ordem de `pegas`: assim duas fichas iguais não se confundem. */
export const origem = (P, f) => { const i = P.log.filter(l => l.k === 'ficha').findIndex(l => l.ficha === f); return i < 0 ? null : P.pegas[i].no; };
/** O que uma missão junta, peça por peça: { t, nome, ok } e, no que falta, o filtro do mapa ou o lugar. Null se ela não junta nada. */
export function pecas(P, m) {
  const r = m.regra, q = P.progresso(m), n = (t, nome) => Array.from({ length: q.n }, (_, i) => ({ t, nome, ok: i < q.feito, filtro: ['missao:' + m.id] })); if (m.feita && !m.fim) return null;
  switch (r.k) {
    case 'espectros': { const tem = new Set(P.fichas.map(f => f.esp)); return ['C', 'M', 'S', 'D', 'V', 'H'].map(l => ({ t: l, nome: `letra ${l}`, ok: tem.has(l), filtro: ['letra' + l, 'ficha'] })); }
    case 'tipo': return n(TIPOS[r.tipo], `ficha de ${TIPOS[r.tipo]}`); case 'total': case 'zona': return n('ficha', 'ficha');
    case 'ficha': return r.sites.length < 2 ? null : r.sites.map(s => { const no = P.M.porNome.get(s); return { t: P.nome(no), nome: P.nome(no), ok: P.pegas.some(p => p.no === no), no }; });
    default: return null;
  }
}
/** Os lugares que servem para uma missão: { f, nota } ou, se nenhum lugar a resolve, { motivo }. Usa só o que já se sabe: a ficha fechada continua fechada. */
export function lugaresDaMissao(P, m) {
  const r = m.regra, nos = P.M.nos, q = P.progresso(m), site = no => nos[no].site, ficha = no => P.fichasMapa.has(no), sites = r.sites?.map(s => P.M.porNome.get(s)), f = (f, nota) => ({ f, nota });
  if (m.feita || q.ok) return { f: () => false, motivo: m.feita ? 'ela já está cumprida.' : 'ela já vale, se nada mudar até o fim.' };
  switch (r.k) {
    case 'ficha': return f(no => sites.includes(no) && ficha(no));
    case 'sinodico': return f(no => !!site(no)?.sinodico && ficha(no));
    case 'zona': return f(no => !!site(no) && r.zonas.includes(nos[no].z) && ficha(no));
    case 'tipo': { const l = Object.keys(P.dados.sd.fichas).map(e => [e, chances(P.dados.sd, e).l.find(x => x.tipo === r.tipo)?.pct ?? 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); return f(no => ficha(no) && l.some(x => x[0] === site(no).tipo), `A ficha está fechada. A chance de ser ${TIPOS[r.tipo]} depende da letra: ${l.map(x => `**${x[0]}** ${x[1]}%`).join(', ')}.`); }
    case 'total': return f(no => ficha(no), 'Qualquer ficha serve.');
    case 'espectros': { const falta = Object.keys(P.dados.sd.fichas).filter(e => !P.fichas.some(x => x.esp === e)); return f(no => ficha(no) && falta.includes(site(no).tipo), `Faltam as letras **${falta.join(', ')}**.`); }
    case 'dano': return f(no => !!nos[no].perigo, 'São os espaços de perigo: o dano vem de um dado 1.');
    case 'chegar': return f(no => sites.includes(no));
    case 'isru': case 'passos': return f(no => site(no)?.agua > 0, 'São os sites com gotas, onde dá para abastecer.');
    case 'flyby': case 'flybyficha': { const [z, nome] = { jupiter: [5, 'Jupiter'], saturno: [6, 'Saturn'] }[r.planeta]; return f(no => !!nos[no].flyby && nos[no].z === z && P.M.nome(no).includes(nome)); }
    case 'saida': return f(no => nos[no].nome === 'Jupiter-Sol-Jupiter Exit');
    case 'oberth': return f(no => nos[no].flyby === 'thrust');
    default: return { f: () => false, motivo: 'ela não depende do lugar.' };
  }
}

/** O que um passo gasta e ganha, com a mesma conta do motor: { ev, s }, ou null se o passo não dá. */
export function evento(P, e, rota, emerg) {
  const M = P.M, v = M.saida(e.no, rota), d = M.nos[v.para], ev = { de: e.no, no: v.para, nome: M.nome(v.para), nomeDe: M.nome(e.no), pivo: 0, entra: 0, ganho: 0, perigo: !!d.perigo, cinto: d.t === 'radhaz', site: !!d.site, emerg: !!emerg }, tinha = e.burns + e.bonus;
  if (emerg) return { ev: { ...ev, sobraVirada: tinha, sobra: 0, ajuste: -tinha || 0 }, s: { ...e, no: v.para, entrou: rota, burns: 0, bonus: 0 } };
  const a = avalia(M, P.nave, e, v, { volta: true }); if (!a.pode) return null; const s = anda(M, P.nave, e, v, a), ganho = s.bonus - (e.bonus - a.doBonus);
  return { ev: { ...ev, pivo: a.custo.pivo, entra: a.custo.entra, saida: d.rotulo === 'saida', doBonus: a.doBonus, comb: a.doThrust * P.nave.consumo, ganho, fonte: ev.nome, sobraVirada: tinha - a.custo.pivo, sobra: s.burns + s.bonus }, s };
}
/** A conta de cada turno de uma rota ainda não andada. */
export function contaRota(P, passos, emerg) {
  const l = []; let e = P.estado, c = null;
  for (const p of passos) { const t = p.turno ?? 1; if (c?.turno !== t) { if (c || t > 1) e = parado(e.no, netThrust(P.M, P.nave, e.no, e.wet).total, e.wet); l.push(c = novaConta(t, e, e.no, t === 1 && !!P.mov)); } const x = evento(P, e, p.rota, p.emerg || emerg); if (!x) { c.falhou = true; break; } c.evs.push(x.ev); e = x.s; } return l;
}
export const CINTO = '**Radiation Belt**: neste modo não acontece nada. No jogo completo, ele pode queimar cartas da nave.';

/** A rota passo a passo, com o porquê de cada custo. Trechos sem custo seguidos viram uma linha só. */
export function passoAPasso(P, passos) {
  const M = P.M, l = []; let e = P.estado, livres = 0; const solta = () => { if (livres) l.push({ t: `Desliza por ${esp(livres)}, de graça.`, c: 0 }); livres = 0; };
  for (const p of passos) {
    const v = M.saida(e.no, p.rota), a = avalia(M, P.nave, e, v, { volta: true }), d = M.nos[p.no], nome = M.nome(p.no), ob = d.flyby === 'thrust'; if (!a.pode) break; const s = anda(M, P.nave, e, v, a), x = [];
    if (a.custo.pivo) x.push(`vira no Hohmann: 2 burns`); if (a.custo.entra) x.push('espaço de burn: 1 burn'); if (a.doBonus) x.push(`${a.doBonus} pago com bônus`);
    if (a.doThrust && P.nave.consumo) x.push(`${psTxt(a.doThrust * P.nave.consumo)} de combustível (${escreve(e.wet)} → ${escreve(s.wet)})`);
    if (d.flyby) x.push(ob && e.oberth ? 'o bônus do Sol já foi usado' : `flyby: +${ob ? P.nave.thrust : d.flyby} de bônus`); if (d.perigo) x.push('perigo: 1 dado, e o 1 danifica a nave'); if (d.site) x.push('pousa'); e = s;
    if (!x.length) { livres++; continue; } solta(); l.push({ t: `**${nome}**: ${x.join('; ')}.`, c: a.custo.total, perigo: !!d.perigo });
  }
  solta(); return l;
}
/** Uma linha: quanto a rota custa. */
export const resumoRota = (P, r) => { const b = bonusUsado(P, r); return [r.gastos ? BURNS(r.gastos) : b ? null : 'de graça', b ? `${r.gastos ? '+ ' : ''}${b} de bônus` : null, P.nave.consumo && r.gastos ? `${psTxt(r.gastos * P.nave.consumo)} de combustível (fica ${escreve(r.wet)})` : null, r.perigos ? per(r.perigos) : 'sem perigo'].filter(Boolean).join(' · ').replace(' · + ', ' + '); };
/** Quantos burns da rota são pagos com bônus. */
export function bonusUsado(P, r) { let n = 0, q = P.estado; if (r.emerg) return 0; for (const p of r.passos) { const v = P.M.saida(q.no, p.rota), d = P.M.nos[p.no]; n += (P.M.vira(q.no, q.entrou, p.rota) ? 2 : 0) + (d.t === 'burn' || d.rotulo === 'saida' ? 1 : 0); q = { no: v.para, entrou: p.rota }; } return n - r.gastos; }
export const risco = n => `${Math.round((1 - (5 / 6) ** n) * 100)}% de chance de dano`;

/** Por que não dá para chegar a `no` neste turno. Procura a rota sem limites e diz o que falta. */
export function porqueNao(P, no) {
  const M = P.M, e = P.estado, volta = P.podeVoltar, n = netThrust(M, P.nave, P.no, P.wet);
  if (no === M.leo && !volta) return [`Você tem ${P.fichas.length} de 4 fichas. Com menos de 4, não se volta a LEO (iH1).`];
  const livre = alcance(M, P.nave, e, { volta, limite: false }).get(no);
  if (!livre) return ['Nenhuma linha contínua leva até aqui. Só se chega por linhas pontilhadas, que o Space Diamonds não usa (iE1d).'];
  const r = livre[0], tem = e.burns + e.bonus, out = [];
  if (!P.mov && emergencia(M, P.nave, P.no, P.wet) && !e.bonus) out.push(P.nave.solar ? `Na zona ${ZONAS[n.zona]} a luz do Sol é fraca: o thrust ${n.base} com ${n.mod} dá ${n.total}. Você pode deslizar de graça ou usar a vela de emergência, que anda 1 espaço por turno (iE5).` : `Falta combustível: um burn gasta ${psTxt(P.nave.consumo)}, e você tem ${P.passos}. Só a vela de emergência, de 1 espaço por turno (iE5).`);
  else if (r.gastos + 0 > e.burns) { const pivos = passosComPivo(P, r.passos); out.push(`A rota mais barata custa **${BURNS(r.gastos + (e.bonus ? Math.min(e.bonus, r.gastos) : 0))}**${pivos ? ` (${pivos === 1 ? 'uma virada' : pivos + ' viradas'} em Hohmann, a 2 cada)` : ''}, e você tem **${tem}** neste turno.`); }
  const passosPrec = Math.min(r.gastos, 99) * P.nave.consumo; if (P.nave.consumo && passosPrec > conta(e.wet, P.seco)) out.push(`Ela também gasta ${psTxt(passosPrec)} de combustível, e você tem ${P.passos}. ISRU Refuel num site com gotas enche o tanque.`);
  // até onde dá para ir nesta rota
  let q = e, ult = null, trava = null; for (const p of r.passos) { const v = M.saida(q.no, p.rota), a = avalia(M, P.nave, q, v, { volta }); if (!a.pode) { trava = [p.no, a]; break; } q = anda(M, P.nave, q, v, a); ult = p.no; }
  if (trava) out.push(`${ult != null ? `Por essa rota você chega até **${M.nome(ult)}** e trava antes de` : 'O primeiro passo já trava em'} **${M.nome(trava[0])}**. ${trava[1].motivo}`);
  if (!out.length) out.push('Não há rota com o que você tem neste turno.'); return out;
}
function passosComPivo(P, passos) { let e = P.estado, n = 0; for (const p of passos) { const v = P.M.saida(e.no, p.rota); if (P.M.vira(e.no, e.entrou, p.rota)) n++; e = { ...e, no: v.para, entrou: p.rota }; } return n; }

export function contaThrust(P) {
  const n = P.thrust, sinal = n.mod > 0 ? `+${n.mod}` : n.mod < 0 ? `−${-n.mod}` : '+0';
  return [`Thrust da nave **${n.base}**, ${n.porque === 'zona' ? `zona ${ZONAS[n.zona]} **${sinal}**` : `classe ${n.classe} **${sinal}**`} = **${n.total}** burns por turno.`,
    P.nave.solar ? 'A sail é empurrada pela luz: perto do Sol ela ganha força, longe ela perde. Vale a zona onde o movimento começa (iE2a): Mercury +2, Venus +1, Earth 0, Mars −1, Ceres −2.' : 'O foguete leve acelera melhor. Vale a Wet Mass do começo do movimento (iE2b): wisp (menos de 2) +2, probe (até 4⅓) +1, scout (até 8) 0, transport (até 16) −1, tug (17 ou mais) −2.',
    'Burns que sobram não passam para o turno seguinte.'];
}
export function contaCombustivel(P) {
  return [`Wet Mass **${escreve(P.wet)}**, Dry Mass **${P.nave.seco}**: **${psTxt(P.passos)}** de combustível. Classe **${classe(P.wet).nome}**.`, `Cada burn gasta **${psTxt(P.nave.consumo)}** na linha preta da régua: ainda dá para ${BURNS(Math.floor(P.passos / P.nave.consumo))}.`,
    'Abastecer é diferente de gastar. Cada tanque anda 1 casa inteira pela linha vermelha; cada passo gasto anda uma casa da linha preta, que no lado leve da régua é só uma fração. Por isso um tanque rende mais passos quando a nave está leve.', 'Bonus burns e deslizar não gastam nada.'];
}
export const AJUDA = [
  ['O objetivo', ['Saia de LEO, pouse nos sites, pegue as fichas e volte com 4 ou mais. Ganha quem junta mais VP: fichas, missões e 4 VP pela volta.']],
  ['O seu turno', ['Mova a nave **e/ou** faça **1 operação**, na ordem que quiser (iD1). Quem pousa num site só pega a ficha no turno seguinte, se a operação deste turno já foi usada.']],
  ['Mover', ['O **net thrust** é o número de burns do turno. Só duas coisas gastam burns: entrar num espaço **magenta** (1) e **virar num Hohmann**, a esquina sem ícone (2). O resto é deslizar, de graça e sem limite de distância.', 'No começo do movimento, você sai para qualquer lado sem pagar virada. Por isso vale parar num Hohmann e virar no turno seguinte.', 'No mesmo turno, não se volta pela linha por onde se veio. Linhas pontilhadas não são usadas.']],
  ['Operações', ['**Discovery**: pegar a ficha do site onde você está.', '**Scanner**: espiar quantas gotas têm as fichas de até 3 sites, em qualquer lugar.', '**ISRU Refuel** (foguete): +1 tanque por gota desenhada no site.']],
  ['Perigos', ['Caveira ou paraquedas: role 1 dado ao entrar. Com **1**, você perde metade das fichas, arredondada para cima, e para ali.']],
  ['Fichas que se gastam', ['**Isofuel** vira 2 bonus burns. Fichas com **gotas** viram tanques de água, no foguete. Gastar tira os VP delas.']],
  ['Jogando sozinho', ['O manual é de 2 a 5 jogadores. Adaptamos duas coisas: as missões de "ter mais que os outros" viraram uma meta fixa, escrita na carta; e o rival é só um relógio: depois da volta dele, você tem 3 turnos, como no manual (iH1). Chegar antes dele vale 4 VP; depois, 3.']],
];
