// As explicações da campanha: cada lugar, cada carta, cada rota e cada "não". Textos nossos; os códigos são os parágrafos dos manuais.
import { ZONAS } from '../motor/mapa.js';
import { avalia, anda, alcance, sai, liga, wetDe, num, plural, BURN } from '../motor/voo.js';
import { escreve, passos as conta, U } from '../motor/regua.js';
import { novaConta } from './burns.js';
const sinal = n => n > 0 ? `+${num(n)}` : n < 0 ? `−${num(-n)}` : '+0', passosTxt = n => plural(n, 'passo', 'passos');
import * as K from './core.js';
import * as M1 from './modulo1.js';
import * as M2 from './modulo2.js';
import * as M4 from './modulo4.js';
import * as X from './exodo.js';
const core = P => P.config.jogo === 'core';
export const ajuda = (P, t) => (core(P) ? K.AJUDA : AJUDA).find(x => x[0] === t)[1];
export const PLAT = { missil: 'míssil', raio: 'raygun', buggy: 'buggy' }, TIPO = { thruster: 'Thruster', robonaut: 'Robonaut', refinery: 'Refinery', reactor: 'Reator', generator: 'Gerador', radiator: 'Radiador', crew: 'Crew', gw: 'GW Thruster', freighter: 'Freighter', contrato: 'Contrato', ...M2.TIPO };
export const LETRAS = { C: 'carbonáceo', S: 'rochoso', M: 'metálico', V: 'basáltico', D: 'gelo e poeira escura', H: 'hidrogênio e hélio' };

export function oque(P, no, net = P.mov?.n.net ?? P.ligadoNave()?.net ?? 0) {
  const M = P.M, n = M.nos[no], p = n.perigo ? ` ${n.perigo === 'aerobrake' ? 'O paraquedas' : 'A caveira'} é um perigo: role 1 dado, e com 1 o foguete se perde; ou pague ${P.finaoTxt()} de FINAO (H7).` : '';
  if (n.site) return `Um **Site**: lugar de pouso. Para pousar ou decolar, o net thrust tem de ser **maior** que o tamanho, ${n.site.tam} (H6a). Pousar encerra o movimento.`;
  if (n.rotulo === 'LEO') return '**LEO**, a órbita baixa da Terra. Aqui chegam as cartas do Boost, e aqui ficam as suas Aquas' + (P.home ? ', até você ancorar a casa: agora elas estão no Home Bernal.' : '.');
  if (n.rotulo === 'saida') return P.cen.futuros ? 'A saída para as estrelas. Entrar custa 1 burn. Dois Futures partem daqui: Enzmann Starship e Lithiated Ammonia Starship.' : 'A saída para fora do mapa. Nesta partida, ela não é usada.';
  if (n.flyby === 'thrust') return 'O **Solar Oberth**: passar raspando no Sol. Custa 1 burn e tem perigo, mas dá bonus burns iguais ao thrust da carta, uma vez por turno (H8).' + p;
  if (n.flyby) return `Um **Flyby**: a gravidade empurra a nave. Entrar dá +${n.flyby} bonus ${n.flyby === 1 ? 'burn' : 'burns'}, que não gastam combustível e valem só neste turno (H8).` + p;
  if (n.pouso) return `Um **${n.pouso === 1 ? 'Lander Burn' : 'Half Lander Burn'}**: a descida ou a subida de um corpo com gravidade. Custa 1 burn do próprio motor${n.pouso === .5 ? ', com metade do combustível' : ''}, não aceita bônus, e não se para aqui (H5e).` + p;
  if (n.perigo === 'aerobrake') return 'Um **Aerobrake**: frear na atmosfera, de graça. As linhas pontilhadas só andam no sentido da seta, e por elas se pousa sem depender do net thrust. Solar sails queimam aqui.' + p;
  if (n.t === 'burn') return 'Um **Burn Space**, de cor magenta: entrar custa 1 burn. Depois, você sai para qualquer lado, de graça.' + p;
  if (n.t === 'hohmann') return 'Um **Hohmann**: esquina sem ícone. Passar reto é de graça; virar custa 2 burns (H4c). Quem para aqui sai, no turno seguinte, para qualquer lado sem pagar a virada.';
  if (n.t === 'radhaz') return core(P) ? `Um **Radiation Belt**: partículas presas num campo magnético, que queimam cartas. ${K.cinto(P, net)}` : 'Um **Radiation Belt**. No Race for Glory ele não faz nada. No Core, ele queima cartas.';
  return 'Um **Lagrange**: esquina com ícone redondo. Entrar e virar são de graça.' + p;
}
/** A conta do net thrust de um motor ligado, linha por linha. */
export const contaThrust = n => n.partes.map(p => ({ t: p.zona != null ? `${p.t} ${ZONAS[p.zona]}` : p.t, v: p === n.partes[0] ? String(p.v) : sinal(p.v), regra: p.regra }));
export const nomeMotor = n => n.m.nome + (n.ab ? ' com afterburn' : '');

/** O que um passo gasta e ganha, com a mesma conta do motor: { ev, s }, ou null se o passo não dá. */
export function evento(P, n, e, rota) {
  const M = P.M, v = M.saida(e.no, rota), d = M.nos[v.para], a = avalia(M, n, e, v, P.regras); if (!a.pode) return null; const s = anda(M, n, e, v, a), tinha = e.burns + e.bonus, nome = M.nome(v.para), textos = [];
  if (a.metodo === 'fabrica') textos.push('A fábrica dá o empurrão que falta ao motor.'); if (a.metodo === 'aerobrake') textos.push('Desceu planando, sem depender do net thrust.'); if (d.flyby && !a.fly) textos.push(`**${nome}**: sem bônus desta vez. ${a.azul ? 'Este flyby só empurra na season azul.' : 'O daqui já foi usado neste turno, ou o motor parou.'}`);
  return { ev: { de: e.no, no: v.para, nome, nomeDe: M.nome(e.no), pivo: a.custo.pivo, pivoLivre: !!a.usaPivo, entra: a.custo.entra, lander: !!d.pouso, saida: d.rotulo === 'saida', doBonus: a.doBonus, comb: a.comb, ganho: a.fly > 0 ? a.fly : 0, fonte: nome, perigo: a.perigos > 0, cinto: d.t === 'radhaz', site: !!d.site, textos, sobraVirada: tinha - a.custo.pivo, sobra: s.burns + s.bonus }, s };
}
/** A conta de cada ano de uma rota ainda não andada. `r` traz o motor ligado, quando a rota é só deste ano. */
export function contaRota(P, passos, r) {
  const l = []; let n = r?.n ?? P.mov?.n, e = r?.e ?? P.mov?.e, c = null, no = P.no, wet = P.ligavelNave?.wet;
  for (const p of passos) { const t = p.turno ?? 1; if (c?.turno !== t) { if (c) wet = wetDe(n, e); if (c || !n || t > 1) { n = liga(P.M, { ...P.ligavelNave, no, wet }, p.m, P.ctx); if (n.motivo) break; e = sai(no, n, { turno: t }); } l.push(c = novaConta(t, e, no, t === 1 && !!P.mov)); } const x = evento(P, n, e, p.rota); if (!x) { c.falhou = true; break; } c.evs.push(x.ev); e = x.s; no = x.ev.no; } return l;
}
export const CINTO = '**Radiation Belt**: no Race for Glory não acontece nada. No Core, ele pode queimar cartas do foguete.';

export function passoAPasso(P, n, e0, passos) {
  const M = P.M, l = []; let e = e0, livres = 0; const solta = () => { if (livres) l.push({ t: `Desliza por ${plural(livres, 'espaço', 'espaços')}, de graça.` }); livres = 0; };
  for (const p of passos) {
    const v = M.saida(e.no, p.rota), a = avalia(M, n, e, v, P.regras); if (!a.pode) break; const d = M.nos[p.no], s = anda(M, n, e, v, a), x = [], b = a.fly || 0;
    if (a.metodo === 'fabrica') x.push('a fábrica dá o empurrão que falta ao motor'); if (a.metodo === 'aviao') x.push(`decola no avião da fábrica, por ${plural(a.agua, 'tanque', 'tanques')} do site`); if (a.metodo === 'aerobrake') x.push('desce planando, sem depender do net thrust');
    if (a.custo.pivo) x.push('vira no Hohmann: 2 burns'); if (a.custo.entra) x.push(d.pouso ? 'lander burn: 1 burn, que não aceita bônus' : 'espaço de burn: 1 burn'); if (a.doBonus) x.push(`${a.doBonus} pago com bônus`); if (a.comb) x.push(`${passosTxt(a.comb)} de combustível`);
    if (b > 0) x.push(`flyby: +${b} de bônus`); else if (d.flyby) x.push('o bônus daqui já foi usado neste turno'); if (a.livre) x.push('perigo conhecido: passa sem dado'); if (a.perigos) x.push(`perigo: dado ou FINAO de ${P.finaoTxt()}`); if (a.usaPivo) x.push('vira no Hohmann com o Bonus Pivot, de graça'); if (core(P) && d.t === 'radhaz') { const q = K.riscoCintoPct(P, e.semMotor ? 0 : n.net, 1); x.push(q ? `Radiation Belt: ${q}% de perder alguma carta` : 'Radiation Belt, sem risco para este foguete'); } if (d.site) x.push('pousa'); e = s;
    if (!x.length) { livres++; continue; } solta(); l.push({ t: `**${M.nome(p.no)}**: ${x.join('; ')}.`, c: a.custo.total, perigo: a.perigos > 0 });
  }
  solta(); return l;
}
export const bonusUsado = (P, r) => { let e = { no: P.no, entrou: P.mov?.e.entrou ?? null }, n = 0; for (const p of r.passos) { const d = P.M.nos[p.no]; n += (P.M.vira(e.no, e.entrou, p.rota) ? 2 : 0) + (d.t === 'burn' ? 1 : 0); e = { no: p.no, entrou: p.rota }; } return Math.max(0, n - r.gastos); };
export const resumoRota = (P, r) => { const b = bonusUsado(P, r); return [`${r.gastos ? BURN(r.gastos) : b ? '' : 'de graça'}${b ? `${r.gastos ? ' + ' : ''}${b} de bônus` : ''}`, r.f - (r.f0 || 0) > 1e-6 && `${passosTxt(r.f - (r.f0 || 0))} de combustível`, r.perigos ? plural(r.perigos, 'perigo', 'perigos') : r.rad > .05 ? 'risco de radiação' : 'sem perigo'].filter(Boolean).join(' · '); };
export const risco = n => `${Math.round((1 - (5 / 6) ** n) * 100)}%`;

/** Por que não dá para chegar a `no` agora, com os motores que há. */
export function porqueNao(P, no) {
  const M = P.M, d = M.nos[no]; if (d.z > P.cen.zonaMax) return [`A zona ${ZONAS[d.z]} fica fora da área do ${P.cen.nome} (iiD).`]; if (d.pouso) return ['Num lander burn não se para: ele é só passagem para o site (H5e).'];
  const t = !P.mov && P.travaMovimento(); if (t) return [`${t[0]} (${t[1]})`]; if (P.naveMoveu) return [`${P.naveNome[0].toUpperCase()}${P.naveNome.slice(1)} já se moveu este ano. É 1 movimento por ano (D1a).`];
  const ls = P.mov ? [P.mov.n] : P.motoresNave().map(m => liga(M, P.ligavelNave, m, P.ctx)), bons = ls.filter(n => !n.motivo); if (!bons.length) return [...new Set(ls.map(n => `${n.m.nome}: ${n.motivo}`))]; const out = [];
  const n = bons.sort((a, b) => b.net - a.net)[0], e = P.mov ? P.mov.e : sai(P.no, n); if (!P.mov && n.net <= 0) out.push(`O net thrust do melhor motor, ${nomeMotor(n)}, é ${n.net}. Sem ao menos 1, não há burns. Alivie o foguete ou chegue mais perto do Sol, se o motor for solar.`);
  if (!P.mov && n.consumo && n.max < n.consumo) out.push(n.max ? `O tanque tem **${passosTxt(n.max)}**, e um burn de ${nomeMotor(n)} gasta **${num(n.consumo)}**: não dá nem para 1.` : 'O **tanque está vazio**: sem combustível, o foguete só desliza pelas linhas grátis. Abasteça na aba Foguete e carga.');
  const folga = { ...n, max: 1e6 }, rico = { ...e, burns: 999, max: 1e6 }, acha = x => alcance(M, x, rico, P.regras).get(no)?.[0], r = acha(folga);
  if (!r) { const g = acha({ ...folga, net: 99 }); if (!g) return [...out, 'Nenhum caminho leva até aqui: as linhas pontilhadas só andam no sentido da seta.']; let q = { ...rico }; for (const p of g.passos) { const v = M.saida(q.no, p.rota), a = avalia(M, folga, q, v, P.regras); if (!a.pode) { out.push(`${a.motivo} (${a.regra})`); break; } q = anda(M, folga, q, v, a); } if (d.site) out.push(n.frete ? 'Um Freighter só desce sozinho em mundos muito pequenos. Nos outros: uma fábrica sua lá, um aerobrake, ou viajar como carga no foguete.' : `Thrust maior resolve: um motor mais forte, afterburn, ou menos massa. Cada classe mais leve dá +1.`); return out; }
  const falta = r.gastos + bonusUsado(P, r); if (r.gastos > e.burns) out.push(`O caminho mais barato custa **${BURN(falta)}**${falta > r.gastos ? `, dos quais ${falta - r.gastos} saem de bônus` : ''}, e ${nomeMotor(n)} dá **${BURN(e.burns + e.bonus)}** por ano.`);
  const f = r.f - e.f; if (f > n.max - e.f + 1e-6 && n.max >= n.consumo) out.push(`Ele gasta **${passosTxt(f)}** de combustível, e você tem **${num(Math.max(0, n.max - e.f))}**.`);
  let q = e, ult = null; for (const p of r.passos) { const v = M.saida(q.no, p.rota), a = avalia(M, n, q, v, P.regras); if (!a.pode) { out.push(`${ult != null ? `Por aí você chega até **${M.nome(ult)}** e trava antes de` : 'O primeiro passo já trava em'} **${M.nome(p.no)}**. ${a.motivo} (${a.regra})`); break; } q = anda(M, n, q, v, a); ult = p.no; }
  return out.length ? out : ['Não há rota com os burns e o combustível deste ano.'];
}

const areaSites = P => P.M.nos.filter(n => n.site && n.z <= P.cen.zonaMax);
/** O que os números de uma carta querem dizer, nesta partida. */
export function lado(P, c, l) {
  const f = c[l]; if (c.tipo === 'contrato') return [`**Massa ${f.massa}, Rad-Hard ${f.rad}.** Lançar custa ${plural(f.massa, 'Aqua', 'Aquas')}.`, ...M4.lado(P, c), ...X.icones(P, c)]; const x = [`**Massa ${f.massa}.** ${c.tipo === 'crew' ? 'Ela já começa em LEO: nunca é preciso lançar.' : c.tipo === 'colonist' && !c.robo ? 'Chega por exomigração: nunca é lançado.' : l === 'f' && !f.soPreta ? `Lançar custa ${f.massa === 0 ? 'nada' : plural(f.massa, 'Aqua', 'Aquas')}.` : 'Nasce no espaço: não se lança da Terra.'}`];
  if (f.tri) { const t = f.tri; x.push(`**Thrust ${t.t}, consumo ${num(t.c[0] / t.c[1])}.** ${t.t} burns por ano antes dos ajustes; cada burn gasta ${t.c[0] ? passosTxt(t.c[0] / t.c[1]) : 'nada'}${t.c[0] ? ` de ${t.cor === 'iso' ? 'isótopo' : t.cor === 'terra' ? 'combustível de terra ou água' : 'água'}` : ''}.${t.solar ? ' É solar: ganha força perto do Sol e perde longe.' : ''}${t.push ? ' Tem push: +1 com Powersat.' : ''}${t.ab ? ` Afterburn: +${t.mais || 1} de thrust por ${passosTxt(t.ab)}.` : ''}`); }
  if (f.plat) { const n = areaSites(P).filter(s => f.plat.isru <= s.site.agua).length, k = f.plat.k; x.push(`**Plataforma ${k.map(y => PLAT[y]).join(' e ')}, ISRU ${f.plat.isru}.** Prospecta onde há ${plural(f.plat.isru, 'gota', 'gotas')} ou mais: ${n} dos ${areaSites(P).length} sites da área.${k.includes('raio') ? ' O raygun alcança sites vizinhos, sem pousar, se não tiverem atmosfera.' : ''}${k.includes('buggy') ? ' O buggy rola de novo se falhar.' : ''}${n / areaSites(P).length < .35 ? ' É pouco: pense duas vezes antes de contar com ela.' : ''}`); }
  if (f.pac) x.push('**Air-eater.** Num aerobrake, com o motor ligado, suga combustível do ar: 5 tanques menos o consumo.');
  const h = f.hab && P.dados.rfg.hab[f.hab]; if (h) x.push(`**${h[0]}.** ${core(P) && h[3] ? h[3] : h[1]}${h[2] === false && !core(P) ? ' Jogando sozinho, não muda nada.' : ''}`); if (core(P)) x.push(...K.lado(f)); if (M2.TIPO[c.tipo]) x.push(...M2.lado(P, c, l)); else if (c.cupula) x.push(...M1.lado(c, l)); return x;
}
export function paraQue(P, c) {
  if (c.tipo === 'contrato') return [M4.PARA.contrato]; if (c.tipo === 'crew') return ['Ela pega glórias e funda colônias. Não serve de robonaut para construir fábrica. Se o foguete se perder, volta a LEO.'];
  const n = areaSites(P).filter(s => s.site.tipo === c.esp).length, x = { thruster: 'É o **motor**. Sem um triângulo de thrust, o foguete não sai do lugar.', robonaut: 'É quem **prospecta** e, junto com uma refinery, **constrói a fábrica**.', refinery: 'Só serve para **construir fábrica**, junto com um robonaut. Leve-a só quando for construir.', ...K.PARA, ...M1.PARA, ...M2.PARA }[c.tipo];
  const jt = core(P) && K.comAsMinhas(P, c); return [x, ...(jt ? [`**Com as suas cartas:** ${jt.t}`] : []), c.esp === '-' ? c.tipo === 'bernal' ? 'Nenhuma fábrica a produz: ela só vem da Terra, ou é montada no Home Bernal por 10 Aquas.' : 'Não se pesquisa nem se fabrica: vem da fila, quando uma Bernal é ancorada.' : c.esp === 'any' ? '**Tipo ANY:** qualquer fábrica sua o produz, e por isso ninguém o compra em LEO.' : `**Letra ${c.esp}** (${LETRAS[c.esp]}). Uma fábrica num site ${c.esp} produz o lado preto desta carta; vendido em LEO, ele rende ${P.preco(c.esp)} Aquas agora. Há ${plural(n, 'site', 'sites')} ${c.esp} na área deste cenário.`];
}
/** Um site, visto pelas cartas que você tem: o que dá para fazer e com quem. */
export function oSite(P, no) {
  const s = P.M.nos[no].site, z = P.M.nos[no].z, ag = P.agua(no), l = [], minhas = [...P.mao.map(id => ({ id, lado: 'f', onde: 'na mão' })), ...Object.entries(P.p).filter(([, x]) => x).flatMap(([k, x]) => x.cartas.map(c => ({ ...c, onde: k === 'leo' ? P.home ? 'no Home Bernal' : 'em LEO' : k === 'orbita' ? 'em LEO' : k.startsWith('bernal') ? `na ${P.pil(k)}` : `no ${P.pil(k)}` })))].filter(c => P.face(c).plat);
  if (P.fabricas.has(no)) l.push(['Sua fábrica', `Vale 1 VP mais o preço da letra ${s.tipo}: ${P.preco(s.tipo)}. Ela produz cartas pretas de letra ${s.tipo} e 7 tanques por operação.`]);
  else if (P.claims.has(no)) l.push(['Sua Claim', `Com um robonaut e uma refinery aqui, vira fábrica: 1 VP mais o preço da letra ${s.tipo}, que passaria a ser ${[8, 5, 4][[...P.fabricas.keys()].filter(x => P.M.nos[x].site.tipo === s.tipo).length] ?? 4}.`]);
  else if (P.busted.has(no)) l.push(['Busted', 'A prospecção falhou aqui. Não há segunda chance, mas dá para reabastecer e pegar a glória.']);
  else { const q = P.chance(no, no); l.push(['Prospectar', `Tamanho ${s.tam}: ${q.certo ? 'sucesso garantido, sem dado.' : `no dado, ${q.alvo} ou menos dá certo: ${Math.round(q.p * 100)}% de chance.`} Precisa de plataforma com ISRU ${ag} ou menor, porque o site tem ${plural(ag, 'gota', 'gotas')}.`]); }
  if (!P.fabricas.has(no)) for (const c of minhas) { const f = P.face(c), ok = f.plat.isru <= ag; l.push([`${ok ? '✓' : '✗'} ${f.nome}`, `ISRU ${f.plat.isru}, ${c.onde}: ${ok ? `serve aqui, e reabastece ${plural(1 + ag - f.plat.isru, 'tanque', 'tanques')} por operação.` : `não serve aqui, porque ${f.plat.isru} é maior que ${ag}.`}`, ok]); }
  const g = P.dados.rfg.glorias[z]; if (P.cen.glorias.includes(z)) l.push([`Glória de ${ZONAS[z]}`, P.glorias.has(z) ? `Livre. A Crew pega pousando em qualquer site da zona: 1 VP, e ${g} se voltar a LEO.` : 'Você já pegou.']);
  if (s.atm) l.push(['Atmosfera', 'O raygun não funciona daqui de fora: é preciso pousar.']); if (s.sub || s.bio) l.push(['Bom para colônia', `+${(s.sub ? 2 : 0) + (s.bio ? 1 : 0)} VP além do normal.`]); return l;
}
export const AJUDA = [
  ['O objetivo', ['**Race to Mars**: pouse em Marte, construa uma fábrica lá, venda um produto feito no espaço e traga a glória. **In Pursuit of Happiness**: só fábricas e glórias contam.']],
  ['O ano', ['Cada turno é um ano. Você faz **1 movimento**, **1 operação** e quantas ações livres quiser, na ordem que quiser.']],
  ['Do papel ao espaço', ['**Research** traz uma patente para a mão. **Boost** lança cartas a LEO, por 1 Aqua por ponto de massa. Em LEO, monte o **Foguete** e encha o tanque: 1 Aqua é 1 tanque.']],
  ['Dinheiro', ['Income dá 1 Aqua. Vender uma carta da mão dá **3**. Vender em LEO uma carta **preta**, feita no espaço, dá até **10**. Por isso se constroem fábricas.']],
  ['Net thrust', ['Thrust da carta, mais o ajuste do peso, mais a luz do Sol se o motor for solar. Ele diz **quantos burns** você tem no ano e **onde pode pousar**: precisa ser maior que o tamanho do site.']],
  ['Massa e combustível', ['**Dry Mass** é o peso das cartas e da carga. **Wet Mass** soma o combustível. Foguete pesado acelera menos: levar tanque demais atrapalha.']],
  ['Prospectar', ['Uma plataforma com **ISRU menor ou igual às gotas** do site pode prospectar. Role 1 dado: igual ou menor que o tamanho, a Claim é sua; maior, o site fica Busted. De 6 para cima, é garantido.']],
  ['Fábrica', ['Claim, robonaut e refinery no mesmo site viram uma fábrica. As duas cartas voltam para a mão. Prospectar e construir são duas operações: dois anos.']],
  ['Glória', ['A Crew pega a glória da zona ao pousar: 1 VP. Se voltar a LEO com ela, vale o lado maior.']],
  ['Perigos', ['Caveiras e aerobrakes: role 1 dado, e com **1** o foguete se perde. As cartas voltam para a mão, mas a viagem acabou. **FINAO** paga 4 Aquas e passa sem dado.']],
  ['Como adaptamos', ['In Pursuit of Happiness é o solo do manual. Race to Mars é de 2 a 5 jogadores: aqui você joga sozinho, as faixas de pontos são nossas, e o leilão não tem rivais, então a carta sai de graça.']],
];
