// O que só o Módulo 2 tem na tela: Bernals, Home Bernal, Colonists, profissões e as explicações de onde se pode ancorar.
import { el, par } from './util.js';
import { plural } from '../motor/voo.js';
import { PROF, OFICIO } from '../motor/m2.js';
import { cupulaTxt } from '../motor/m1.js';

export const tem = P => !!P.config.modulos?.includes(2);
const lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? '';
const vpC = (P, n) => { const s = P.M.nos[n].site; return 1 + (s.sub ? 2 : 0) + (s.bio ? 1 : 0); };

// ---------- o mapa ----------
/** As Bernals no mapa: casa dourada, ancorada lilás, solta branca. */
export const marcas = P => !tem(P) ? [] : P.todas().filter(x => P.ehBernal(x.c) && !(x.k === P.nave)).map(x => [x.no, { bernal: x.k === 'leo' ? 'casa' : x.c.ancora ? 'ancora' : 'nave' }]);
/** O que dizer de um espaço: a Bernal que está nele, ou por que se pode ou não ancorar uma ali. */
export function oEspaco(P, no) {
  if (!tem(P)) return null; const n = P.M.nos[no], l = [], an = P.ancoradas().find(b => b.no === no), serve = n.site && P.fabricas.has(no) && P.bernalDe(no);
  if (an) { const d = P.dirtsides(an); l.push(`**${P.face(an.c).nome}** está ancorada aqui${an.home ? ': é o seu **Home Bernal**, o banco e a casa da Crew.' : `. Fábricas que a servem: ${lista(d.map(x => P.nome(x)))}.`}`); const m = an.r ? null : P.semPromover(an.c, no); l.push(an.r ? 'Já é um **Lab**: sustenta 2 Colonists, e nele se promovem Colonists, Freighter e GW Thruster.' : m ? `Para virar Lab: ${m}` : 'Já pode virar **Lab**: use a operação Promote.'); }
  if (serve) l.push(`Esta fábrica é um **Dirtside**: fornece água e escudo à Bernal ${P.face(serve.c).nome}, em ${P.nome(serve.no)}. O que ela produz pode nascer direto lá em cima.`);
  if (!an && !n.site) { const k = ['bernal1', 'bernal2'].find(x => P.cartaB(x) && !P.cartaB(x).ancora), q = P.ondeAncora(no, k && P.cartaB(k)), fs = P.perto(no).filter(x => P.M.nos[x].site).map(x => `${P.nome(x)} (${plural(P.M.nos[x].site.agua, 'gota', 'gotas')})`); l.push(q ? `**Não dá para ancorar uma Bernal aqui.** ${q[0]} (${q[1]})` : `**Dá para ancorar uma Bernal aqui**${n.casa === 'terra' && !P.home ? ': é uma Home Orbit. Ela viraria a sua casa, e vale 10 VP no fim.' : `, servida por ${lista(P.perto(no).filter(x => P.fabricas.has(x) && !P.ehLuna(x)).map(x => P.nome(x)))}.`}`); if (fs.length && !n.pouso && !n.perigo) l.push(`Sites ao lado, que poderiam servir uma Bernal se virarem fábricas: ${lista(fs)}.`); }
  return l.length ? el('section', { id: 'bernalAqui' }, el('h3', {}, 'Bernals'), l.map(par)) : null;
}

// ---------- cartas ----------
export const TIPO = { bernal: 'Bernal', colonist: 'Colonist' }, UM = { bernal: 'uma Bernal', colonist: 'um Colonist' };
export const PARA = { bernal: 'É uma **colônia em órbita**. Você lança vazia, voa com ela até uma órbita e ancora. Em casa, perto da Terra, vira o seu banco e destrava o privilégio da Crew.', colonist: 'É **gente, ou um robô, com profissão**. Trabalha onde estiver, sem gastar nada.' };
export const resumo = (c, f) => [c.prof && PROF[c.prof], c.robo && 'robô', c.tipo === 'bernal' && 'motor de terra'].filter(Boolean);
export const legenda = (c, x) => x === 'r' ? 'lado roxo: depois de promovida' : c.robo ? 'lado preto: feito numa fábrica' : c.tipo === 'bernal' ? 'lado branco: lançada da Terra' : 'lado branco: chega por exomigração';
export function lado(P, c, l) {
  const x = []; if (c.prof) x.push(`**Profissão: ${PROF[c.prof]}.** ${OFICIO[c.prof]}`);
  if (c.tipo === 'colonist') x.push(c.robo ? `**Robô.** Vem para a sua mão, e uma fábrica de tipo ${c.esp} o constrói. Pode ser vendido em casa, e perdê-lo não é fatalidade.` : '**Human.** Chega sozinho à sua casa. Pode fundar colônias e pegar glórias. Se morrer, é fatalidade. Não pode ser vendido nem dispensado: isso é crime.');
  if (c.tipo === 'bernal' && l !== 'r') x.push('**Para ancorar:** uma Home Orbit, ou um espaço ao lado de uma fábrica sua, com os suportes que ela pede no mesmo stack. Eles são gastos.');
  x.push(l === 'r' ? c.tipo === 'bernal' ? '**É um Lab:** sustenta 2 Colonists e promove as outras cartas roxas.' : 'Este lado vale para sempre, e a habilidade dele funciona onde o Colonist estiver.' : c.tipo === 'bernal' ? `**Para promover:** ancorada ao lado de uma colônia sua ${cupulaTxt(c.cupula)}.` : `**Para promover:** numa colônia sua ${cupulaTxt(c.cupula)}, ou em qualquer Lab seu.`);
  if (c[l].futuro) x.push('O texto em azul da carta é o **Future** dela. Os Futures pedem os Módulos 1 e 2 juntos, e ainda não estão no app.'); return x;
}

// ---------- stacks ----------
export function selos(P, k) {
  const c = P.cartaB(k) ?? (k === 'leo' ? P.home : null); if (!c) return null; const b = P.ancoradas().find(x => x.c === c); return [el('span', { class: 'selo' + (b ? ' bom' : '') }, b ? b.home ? 'ancorada em casa' : 'ancorada' : 'solta'), c.lado === 'r' && el('span', { class: 'selo bom' }, 'Lab')];
}
export function textoStack(P, k) {
  if (!tem(P)) return null; if (k === 'orbita') return 'Cartas que ficaram em LEO. Os Aquas estão no Home Bernal: aqui não há como abastecer. Lançar para LEO continua custando o preço normal.';
  if (k === 'leo' && P.home) { const d = P.dados.rfg.hab[P.face(P.home).hab]; return `É o seu banco: os Aquas ficam aqui, e a Crew volta para cá. Rende 1 Aqua por ano. ${P.semDobro ? 'Lançar direto para cá custa o preço normal.' : 'Lançar direto para cá custa o dobro; para LEO, o preço normal.'}${d ? ` ${d[0]}: ${d[1]}` : ''}`; }
  const c = P.cartaB(k); if (!c) return null; if (c.ancora) { const b = P.ancoradas().find(x => x.c === c); return `Dirtsides: ${lista(P.dirtsides(b).map(n => `${P.nome(n)} (${plural(P.M.nos[n].site.agua, 'gota', 'gotas')})`))}.`; }
  const m = P.semAncora(k); return m ? `Ainda não dá para ancorar: ${m[0]} (${m[1]})` : 'Pronta para ancorar aqui: é uma operação.';
}
/** A gente em serviço: quem são, onde estão e o que fazem. */
export function gente(P) {
  if (!tem(P)) return null; const l = P.emJogo(), v = P.vagasColono; if (!v && !l.length) return el('section', {}, el('h3', {}, 'Bernals e Colonists'), par('Ancore uma **Bernal** numa Home Orbit: ela vira sua casa, vale 10 VP no fim, rende 1 Aqua por ano, destrava o privilégio da Crew e traz um Colonist.'), par(P.minhasBernais().length ? 'Você já tem uma: leve-a com os suportes dela até uma Home Orbit, a estrela de 7 pontas perto da Terra.' : 'O baralho de Bernals está na aba Cartas.'));
  return el('section', { id: 'gente' }, el('h3', {}, `Colonists: ${l.length} de ${v}`), l.map(({ c, no }) => { const x = P.carta.get(c.id), h = c.lado === 'r' && P.dados.rfg.hab[x.r.hab]; return el('p', {}, el('b', {}, P.face(c).nome), `, ${PROF[x.prof]}, em ${P.nome(no)}. ${OFICIO[x.prof]}${P.oficioUsado.has(c.id) ? ' Já fez a ação deste ano.' : ''}${h ? ` ${h[0]}: ${h[1]}` : ''}`); }), el('p', { class: 'peq' }, `Cada Bernal ancorada sustenta 1, e um Lab, 2. Há ${P.filaC.length} na fila.`));
}
export const EFEITO = {
  ancorar: o => 'Gasta os suportes dela: voltam para a mão. Traz um Colonist.', homestead: () => 'Uma carta preta paga a mudança: nasce uma colônia numa fábrica sua, e um Colonist novo chega.', subir: () => 'Tudo o que está nesse stack sobe da fábrica para a Bernal, sem foguete.', nano: () => 'Constrói um cubo novo no espaço. As cartas usadas voltam para a mão.', procurar: () => 'Você vê o baralho inteiro e escolhe. Depois ele é embaralhado. Não se desfaz.',
};
export const LIVRE = {
  desancorar: 'O domo desce para uma fábrica sem colônia, e ela volta a voar, com o escudo de combustível. Você passa a sustentar menos Colonists.', constroi: 'Ela aparece ao lado da sua casa, sem lançamento. Depois, leve-a para perto de uma fábrica.',
  colonia: 'O Colonist fica morando lá e volta para a fila. Outro chega no lugar dele.', gloria: 'Vale 1 VP já, e mais se ele voltar para casa com ela.', crime: 'Uma vez por ano. Ele reaparece em casa, no lado branco.',
};
export const PERGUNTA = {
  dispensa: 'Cada Bernal ancorada sustenta 1 Colonist, e um Lab, 2. Quem sai volta para o fundo da fila; um robô também pode voltar para a mão.', escudo: 'De graça, e só agora. Mais tanques levam mais longe, mas pesam. A Bernal gasta 3 passos por burn e só queima terra.',
  entrega: 'Ela vai para o fundo do baralho, em vez de ser vendida. Entregue a que vale menos.', domo: 'Sites com ondas valem +2 VP, e com folha, +1. Uma fábrica com colônia não pode mais voar.', morador: 'Escolha quem faz menos falta: o próximo da fila pode ser de outra profissão.', escolhida: 'Ela vem com os suportes de cima dos outros baralhos, pelo mesmo preço de sempre.',
};
export const AJUDA = [
  ['Módulo 2: a Bernal', ['Uma estação grande, de massa 10, que **você lança, voa e ancora**. Enquanto voa, é uma nave com tanque próprio: thrust 3, 3 passos por burn, e só queima terra. Água no tanque dela vira terra.', 'Ela ancora em dois lugares: numa **Home Orbit**, a estrela de 7 pontas perto da Terra; ou **ao lado de uma fábrica sua**, que passa a se chamar Dirtside. Os suportes são gastos.']],
  ['Módulo 2: o Home Bernal', ['A primeira, em casa, vale **10 VP**. Vira o banco, rende **1 Aqua por ano** e destrava o **privilégio da Crew**, que neste módulo começa trancado.', 'O lado ruim: os Aquas saem de LEO. Lançar direto para a casa custa o **dobro**, e um foguete em LEO não tem como abastecer. Por isso vale deixar o primeiro foguete voando antes de ancorar.']],
  ['Módulo 2: Colonists', ['Cada Bernal ancorada traz um. **Humans** chegam sozinhos. **Robots** vêm para a mão, e uma fábrica os constrói. Cada um tem uma profissão, que só funciona **onde ele está**: leve-o de foguete até lá.', `**Mineiro:** ${OFICIO.miner} **Prospector:** ${OFICIO.prospector} **Industrialista:** ${OFICIO.industrialist} **Engenheiro:** ${OFICIO.engineer}`]],
  ['Módulo 2: a segunda Bernal', ['Pode ser lançada ou montada no Home Bernal por **10 Aquas**. Ao lado das suas fábricas, vale 4 VP mais **a água de todas elas**.', 'Ao lado de uma colônia do tipo que ela pede, a operação Promote a transforma num **Lab**: sustenta 2 Colonists e promove as outras cartas.']],
  ['Módulo 2: Homestead', ['Outro jeito de fundar colônias: entregue uma carta preta que está em casa ou em LEO. Um Colonist se muda para uma fábrica sua, onde quer que ela esteja, e outro chega no lugar.']],
  ['Módulo 2: o que ainda falta', ['Os **Futures** chegam na próxima versão, para quem joga com os Módulos 1 e 2 juntos. Delegados e votos são do Módulo 0, que o app não tem: as duas habilidades da Bernal diplomática não fazem nada aqui.']],
];
