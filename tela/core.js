// O que só o Core tem na tela: suportes, o relógio do Sol com os eventos, as reuniões do conselho, o Radiation Belt e o Glitch.
import { el, par, janela } from './util.js';
import { plural, num } from '../motor/voo.js';
import { porque, cadeias, pedidoTxt, REATOR, GERADOR } from '../motor/cadeia.js';
import { kpi } from '../motor/core.js';
import * as F from './futuros.js';
import * as M4 from './modulo4.js';
import * as X from './exodo.js';

export const SEASON = { blue: 'azul', yellow: 'amarela', red: 'vermelha' }, UM = { thruster: 'um thruster', robonaut: 'um robonaut', refinery: 'uma refinery', reactor: 'um reator', generator: 'um gerador', radiator: 'um radiador', gw: 'um GW Thruster', freighter: 'um Freighter', bernal: 'uma Bernal', colonist: 'um Colonist' };
const lista = l => l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0] ?? '', CINCO = { blue: ['Anarchy', 'até o azul acabar, sua Crew troca o privilégio por Felonious'], yellow: ['Budget Cuts', 'você descarta 1 carta da mão'], red: ['Solar Flare', 'um dado de força derruba cartas de Rad-Hard baixa no espaço aberto; no chão e em LEO você está a salvo'] };

// ---------- cartas ----------
export const PARA = { reactor: 'É um **suporte**: dá energia a cartas que pedem um reator. Sozinho, não faz nada.', generator: 'É um **suporte**: dá eletricidade a cartas que pedem um gerador. Sozinho, não faz nada.', radiator: 'É o **frio**: cada therm esfria um ícone de calor das cartas que você usa. Lança-se leve ou pesado.' };
/** Todas as suas cartas, de qualquer lugar, como se estivessem juntas. Radiador da mão conta do lado pesado, que dá mais frio. */
export const minhas = P => [...P.mao.map(id => ({ id, lado: 'f', peso: P.formas(id)[0] && 'p' })), ...Object.values(P.p).filter(Boolean).flatMap(s => s.cartas)].map(c => ({ id: c.id, f: P.face(c), tipo: P.carta.get(c.id).tipo }));
const CTX = P => ({ zona: 2, push: P.powersat });
/** Os números de suporte, em poucas palavras. */
export const curto = f => [`Rad-Hard ${f.rad}`, f.pede && `pede ${pedidoTxt(f.pede).join(' + ')}`, f.da && `dá ${[...(f.da.ger ?? []).map(g => `gerador ${GERADOR[g]}`), ...(f.da.rea ?? []).map(r => `reator ${REATOR[r]}`)].join(' e ')}`, f.frio && `dá ${f.frio} de frio${f.pesado ? ` (pesado: ${f.pesado.frio}, massa ${f.pesado.massa})` : ''}`].filter(Boolean);
export function lado(f) {
  const x = [`**Rad-Hard ${f.rad}.** A resistência à radiação. Quanto maior, mais a carta aguenta Radiation Belts e Solar Flares.`];
  if (f.pede) x.push(`**Para funcionar, pede** ${lista(pedidoTxt(f.pede))}. ${f.pede.term ? 'Os suportes também podem pedir frio: a conta soma tudo. ' : ''}Tem de estar no mesmo stack (J1).`);
  if (f.da) x.push(`**Dá suporte:** ${curto({ rad: 0, da: f.da })[1].slice(3)}. Um só serve a todas as cartas do stack que o pedem (J1b).`);
  if (f.mod) { const c = f.mod.c[0] / f.mod.c[1], m = [f.mod.t && `${f.mod.t > 0 ? '+' : '−'}${Math.abs(f.mod.t)} de thrust`, c !== 1 && `consumo × ${num(c)}`, f.mod.solar && 'o motor passa a depender do Sol'].filter(Boolean); if (m.length) x.push(`**Muda o motor:** ${lista(m)}, mas só se o thruster ligado pede este suporte (J5).`); }
  if (f.pesado) x.push(`**Lado leve:** massa ${f.massa}, ${f.frio} de frio, Rad-Hard ${f.rad}. **Lado pesado:** massa ${f.pesado.massa}, ${f.pesado.frio} de frio, Rad-Hard ${f.pesado.rad}. Você escolhe ao lançar. O pesado vira leve quando sofre dano, e não volta.`); else if (f.frio) x.push(`**${plural(f.frio, 'therm', 'therms')} de frio.** O mesmo frio serve ao movimento e de novo à operação (J4).`); return x;
}
/** O que esta carta faria junto das suas: funciona? falta o quê? a quem ela serve? `ids` são as que vêm com ela na pesquisa. */
export function comAsMinhas(P, c, ids = [c.id]) {
  const tenho = minhas(P), novas = ids.filter(id => !tenho.some(x => x.id === id)).map(id => ({ id, f: P.face({ id, lado: 'f', peso: P.formas(id)[0] && 'p' }), tipo: P.carta.get(id).tipo })), todas = [...tenho, ...novas], ctx = CTX(P), anda = (l, x) => !porque(l, x.id, { ...ctx, semFrio: x.tipo === 'refinery' }), nome = id => todas.find(x => x.id === id).f.nome;
  if (c.tipo === 'freighter' && !c.f.da) return { ok: true, t: 'Não pede suporte: funciona sozinho.' };
  if (c.tipo === 'colonist') return { ok: true, t: c.robo ? `Uma fábrica sua de tipo ${c.esp} o constrói.` : 'Trabalha sozinho, onde estiver.' }; if (['thruster', 'robonaut', 'refinery', 'gw', 'bernal'].includes(c.tipo)) { const f = todas.find(x => x.id === c.id).f; if (!f.pede) return { ok: true, t: 'Não pede suporte: funciona sozinha.' }; const m = porque(todas, c.id, { ...ctx, semFrio: c.tipo === 'refinery' }); if (m) return { ok: false, t: `Com as suas cartas, ainda não funciona. ${m}` }; const x = cadeias(todas, c.id, { ...ctx, semFrio: c.tipo === 'refinery' }).filter(y => y.ok).sort((a, b) => a.sup.length - b.sup.length)[0], com = [...x.sup, ...(x.radiadores ?? [])]; return { ok: true, t: com.length ? `Funciona com ${lista([...new Set(com)].map(nome))}.` : 'Funciona com o que você tem.' }; }
  const uso = todas.filter(x => ['thruster', 'robonaut', 'refinery', 'gw', 'bernal'].includes(x.tipo)), ganha = uso.filter(x => !anda(tenho, x) && anda(todas, x)), ja = uso.filter(x => anda(todas.filter(y => y.id !== c.id), x) && cadeias(todas, x.id, ctx).some(y => y.ids.includes(c.id))), falta = uso.filter(x => !anda(todas, x) && cadeias(todas, x.id, { ...ctx, semFrio: true }).some(y => y.ids.includes(c.id)));
  if (ganha.length) return { ok: true, t: `Com ela, ${lista(ganha.map(x => x.f.nome))} ${ganha.length === 1 ? 'passa' : 'passam'} a funcionar.` }; if (falta.length) return { ok: false, t: `Serve a ${lista(falta.map(x => x.f.nome))}, mas ainda falta outra coisa.` }; if (ja.length) return { ok: true, t: `Serve a ${lista(ja.map(x => x.f.nome))}, que já ${ja.length === 1 ? 'funciona' : 'funcionam'} sem ela.` };
  return { ok: false, t: c.tipo === 'radiator' ? 'Nenhuma carta sua precisa de mais frio agora.' : uso.length ? 'Nenhuma carta sua usa este suporte.' : 'Você ainda não tem cartas que usem suportes.' };
}
/** Por que um motor com suportes funciona: quem o sustenta e a conta do frio. */
export const cadeiaTxt = (P, m) => m.nomes?.length || m.pede ? `${m.nomes?.length ? `Sustentado por ${lista(m.nomes)}.` : ''}${m.pede ? ` Precisa de ${plural(m.pede, 'therm', 'therms')} de frio${m.radiadores?.length ? `, de ${lista(m.radiadores.map(id => P.carta.get(id).f.nome))}` : ''}${m.ab ? `${m.radiadores?.length ? ' e' : ','} do afterburn` : ''}.` : ''}`.trim() : null;

// ---------- o relógio e o conselho ----------
const ciclo = P => el('div', { class: 'sol', role: 'img', 'aria-label': `Casa ${P.casaDe(P.ano)} de 12 do ciclo solar` }, P.dados.core.sol.casas.map((s, i) => el('span', { class: `${s}${i + 1 === P.casaDe(P.ano) ? ' ja' : ''}` }, P.dados.core.sol.evento.includes(i + 1) ? '✹' : i === 11 ? '⚑' : '·')));
export function faltaVP(P) { const r = P.reuniao, vp = P.vpConselho; return { ...r, vp, falta: Math.max(0, r.kpi - vp), anos: r.ano - P.ano }; }
export const metaTxt = P => { const r = faltaVP(P); return r.futuro ? F.ultima(P) : r.kpi ? r.falta ? `O conselho se reúne no fim do ano **${r.ano}** e cobra **${r.kpi} VP**. Você tem ${r.vp}: faltam **${r.falta}**, e ${r.anos ? `há mais ${plural(r.anos, 'ano', 'anos')} depois deste` : 'este é o último ano'}.` : `O conselho se reúne no fim do ano **${r.ano}** e cobra ${r.kpi} VP. Você tem ${r.vp}: já está a salvo.` : `A primeira reunião do conselho, no fim do ano **${r.ano}**, não cobra nada. A seguinte cobra ${kpi(1)} VP.`; };
export function relogio(P) {
  const e = P.proximoEvento, [nome, oque] = CINCO[e.season], ceo = P.cen.ceo;
  return janela('O relógio do Sol', par(`Ano **${P.ano}** de ${P.cen.max}, season **${SEASON[P.season]}**. Restam **${plural(P.discos, 'Seniority Disk', 'Seniority Disks')}**.`), ciclo(P), el('p', { class: 'peq' }, 'Uma casa por ano. ✹ tem evento no fim do ano; ⚑ fecha o ciclo de 12 anos e tira um disco.'),
    el('h3', {}, `O próximo evento: no fim ${e.ano === P.ano ? 'deste ano' : `do ano ${e.ano}`}`), el('table', {}, el('tbody', {}, [['1–2', 'Inspiration', 'a carta de cima de cada baralho vai para o fundo'], ['3', 'Glitch', 'seu maior stack sem gente por perto ganha um defeito'], ['4', 'Explosão em LEO', 'a carta branca mais pesada que está em LEO volta para a mão'], ['5–6', nome, `${oque} (season ${SEASON[e.season]})`]].map(([d, n, t]) => el('tr', {}, el('td', {}, el('b', {}, n), el('br'), el('small', {}, t)), el('td', { class: 'junto' }, d))))), M4.eventos(P),
    ceo ? [el('h3', {}, 'O conselho'), par(metaTxt(P)), el('table', {}, el('tbody', {}, Array.from({ length: P.cen.discos }, (_, n) => { const r = P.reunioes[n]; return el('tr', { class: r ? 'certa' : '' }, el('td', {}, `${r ? '✓ ' : ''}Ano ${(n + 1) * 12}`), el('td', {}, P.cen.futuros && n === 6 ? P.completo ? 'Exodus e Future, ou a nave' : 'um Future' : r ? `${r.vp} de ${r.kpi} VP` : `${kpi(n, n === P.pilha ? P.fatalidades : 0)} VP`)); }))), el('p', { class: 'peq' }, `A conta é discos já tirados × (7 + discos já tirados), mais 3 por Crew perdida desde a última reunião${P.fatalidades ? `: agora são ${P.fatalidades}` : ''} (V6c). Quem fica abaixo é demitido na hora.`)] : par(P.completo ? 'Neste cenário não há cobrança: vence quem tira a nave estelar do mapa com **18 isótopos**. Quanto antes, melhor o nível.' : `Neste cenário não há cobrança: o que conta é chegar a **${P.cen.futuros ? 100 : 40} VP** no fim.`), P.fimEstelar && par(`A nave estelar partiu: o jogo acaba no fim do ano **${P.fimEstelar}**.`));
}
/** A caixa da aba O ano: o que o conselho quer e o que o Sol prepara. */
export function situacao(P) {
  const r = faltaVP(P), e = P.proximoEvento, aperta = P.cen.ceo && r.falta > 0 && r.anos <= 5, g = P.fora.filter(k => P.p[k]?.glitch), s = P.season === 'red';
  return el('section', { id: 'situacao' }, el('h3', {}, P.cen.ceo ? 'O conselho e o Sol' : 'O Sol'), P.cen.ceo && el('div', { class: aperta ? 'pq' : '' }, par(metaTxt(P))), par(`Season **${SEASON[P.season]}**${s ? ': Radiation Belts com +2 no dado' : ''}. ${e.ano === P.ano ? 'No fim deste ano há um evento' : `O próximo evento vem no fim do ano ${e.ano}`}: no 5 ou 6 é **${CINCO[e.season][0]}**, e ${CINCO[e.season][1]}.`), P.anarquia && par(`**Anarchy:** o privilégio da sua Crew está trocado por Felonious até o azul acabar.${M4.tem(P) ? ' A lei ativa está suspensa, e ninguém pega contrato.' : ''}`), g.length > 0 && par('**Glitch** à solta: ao mexer na carga ou operar com aquele stack, um dado derruba cartas de Rad-Hard igual a ele. Levar gente até lá conserta de graça.'), el('button', { class: 'link', onclick: () => relogio(P) }, 'Ver o relógio e a tabela de eventos'));
}

// ---------- Radiation Belt ----------
/** O que um Radiation Belt faria com o foguete, com este net thrust. */
export function cinto(P, net) {
  const mais = P.season === 'red' ? 2 : 0, l = P.riscoCinto(net), pior = l.map((x, i) => [i + 1, x]).filter(([, x]) => x.length); if (!P.naveP) return 'Ao entrar, role 1 dado, tire o net thrust e some 2 na season vermelha. Cai a carta com Rad-Hard menor que o resultado (H10).';
  return `Ao entrar: 1 dado − net thrust ${Math.max(0, net)}${mais ? ' + 2 da season vermelha' : ''}. Cai a carta com Rad-Hard menor que o resultado. ${pior.length ? `Hoje isso acontece tirando **${pior[0][0]}${pior[0][0] < 6 ? ' ou mais' : ''}**, e o primeiro a cair é ${lista(pior[0][1].map(f => f.nome))}. Não há FINAO para isto: só thrust, cartas resistentes ou outra rota.` : 'Com esta nave, **nenhum dado** derruba nada: pode passar tranquilo.'}`;
}
export const CINTO_MAPA = '**Radiation Belt** (o símbolo de radiação): ao entrar, role 1 dado. Ele pode queimar cartas da nave; quanto maior o net thrust, menor o risco.';
export const riscoCintoPct = (P, net, n) => { const p = P.riscoCinto(net).filter(l => l.length).length / 6; return Math.round((1 - (1 - p) ** n) * 100); };
export const PERDER = { glitch: 'O defeito fica no stack até alguém consertar. Prefira um que você vá usar pouco, ou de cartas com Rad-Hard variada.', explode: 'Ela volta para a mão: você só perde o que pagou para lançar.', corte: 'Ela vai para o fundo do baralho. Fique com as que formam o seu foguete.' };

// ---------- ajuda ----------
export const AJUDA = [
  ['O objetivo', ['Você dirige uma empresa espacial, e um conselho cobra resultados. A cada 12 anos ele compara os seus VP com a meta: **0, 8, 18 e 30**. Abaixo dela, você é demitido. Chegar ao ano 48 com 30 VP já é vencer.']],
  ['O ano', ['Cada turno é um ano. Você faz **1 movimento**, **1 operação** e quantas ações livres quiser, na ordem que quiser.']],
  ['Dinheiro', ['Começa-se com pouco. **Income** dá 1 Aqua; vender uma carta da mão dá **3**; vender em LEO uma carta **preta**, feita na sua fábrica, dá até **10**. Pesquisar custa 1 Aqua por carta.']],
  ['Net thrust', ['Thrust da carta, mais o que os suportes somam, mais o ajuste do peso, mais a luz do Sol se algo for solar. Ele diz **quantos burns** você tem no ano, **onde pode pousar** e quanto os Radiation Belts doem.']],
  ['Suportes', ['No Core, muitas cartas só funcionam com ajuda. Um thruster pode pedir um **gerador**, que pede um **reator**, que pede **radiadores**. Todos no mesmo stack.', 'O gerador é elétrico (e) ou pulsado. O reator é estacionário (~), burst (bomba) ou exótico (X). O subtipo tem de ser o pedido.', 'Um suporte serve a várias cartas ao mesmo tempo. Se o thruster ligado o pede, o ajuste de thrust e consumo dele entra na conta.']],
  ['Frio', ['Some os ícones de calor da carta e dos suportes dela: os radiadores do stack precisam cobrir essa soma. O afterburn dá 1 therm ao motor. Para **construir fábrica**, o frio não é exigido.', 'O radiador sobe **leve** (menos massa) ou **pesado** (mais frio).']],
  ['Pesquisar', ['A carta que você pega traz junto a de cima do baralho de cada suporte que ela pede. Não há garantia de que o subtipo sirva: a tela diz antes de você pagar. Cada carta custa 1 Aqua, e com 4 na mão não se pesquisa.']],
  ['O relógio do Sol', ['12 anos por ciclo: azul, amarelo, vermelho e azul de novo. A cada 2 anos cai um **evento**. Toque no ano, no topo, para ver a tabela.']],
  ['Radiation Belt', ['1 dado − net thrust, +2 no vermelho. Cai a carta com **Rad-Hard** menor que o resultado. Fuja do vermelho, vá mais forte ou leve cartas resistentes.']],
  ['Glitch', ['Um defeito num stack sem gente. Ao usar o stack, role 1 dado: caem as cartas com Rad-Hard **igual** a ele. Gente no mesmo lugar conserta.']],
  ['Prospectar', ['Uma plataforma que **funcione**, com **ISRU menor ou igual às gotas** do site. Role 1 dado: igual ou menor que o tamanho, a Claim é sua; maior, o site fica Busted. De 6 para cima, é garantido.']],
  ['Fábrica', ['Claim, robonaut e refinery no mesmo site, **com os suportes que eles pedem**. Todos voltam para a mão. Ela vale 1 VP mais o preço da letra: a primeira de cada letra vale 9.']],
  ['Colônia e glória', ['A Crew que fica numa fábrica funda uma **colônia**: 1 VP, e mais onde há oceano ou vida. A primeira visita a cada zona rende uma **glória**, que vale mais se a Crew voltar a LEO.']],
  ['Perigos', ['Caveiras e aerobrakes: role 1 dado, e com **1** o foguete se perde. **FINAO** paga 4 Aquas e passa sem dado. Crew perdida soma 3 VP à próxima cobrança.']],
  ['Como adaptamos', ['CEO Solitaire e Altruism são os solos do apêndice do manual. Os baralhos começam pela metade, e três privilégios que sozinhos valem pouco começam com 6 Aquas a mais: as duas coisas são do manual.']],
];
