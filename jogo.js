// O começo de tudo: entra, lê os dados, mostra a tela inicial e abre o jogo de cada partida.
/* global Conta, lerCatalogo */
import { $, el, poe, par, janela } from './tela/util.js';
import { Q, mostra, camera } from './tela/quadro.js';
import { inicio, antiga } from './tela/inicio.js';
import * as SD from './tela/diamonds.js';
import * as Campanha from './tela/campanha.js';
import { uma, todas, novoId, ouve, lista } from './partidas.js';

let aberta = null; // a partida que está na tela
function abre(r, nova) {
  try { aberta = Q.id = r.id; history.replaceState(null, '', `#p/${r.id}`); (['rfg', 'core'].includes(r.config.jogo) ? Campanha : SD).abre(r, nova); }
  catch (e) { console.error(e); Q.inicio(); janela('Não consegui abrir esta partida', par('Ela continua guardada. Recarregue a página para usar a versão mais nova do app e tente de novo.')); }
}
const pinta = () => inicio({ D: Q.D, comeca: config => abre({ id: novoId(), config, respostas: [], criado: Date.now() }, true), abre: id => abre(uma(id)) });
const retrato = () => todas().map(p => p.id + p.mexido).join();
/** Mostra na hora o que está no aparelho; a lista da conta chega depois, e só redesenha se trouxe algo. */
Q.inicio = () => { aberta = Q.id = null; if (location.hash) history.replaceState(null, '', location.pathname); mostra('vInicio'); scrollTo(0, 0); pinta(); const antes = retrato(); lista().then(() => { if (!aberta && retrato() !== antes) pinta(); }, e => { console.warn('lista', e.message); document.body.dataset.nuvem = 'aparelho'; if (!aberta) pinta(); }); };
ouve(s => { document.body.dataset.nuvem = s; if (!aberta) pinta(); }, id => {
  if (aberta !== id) return; const p = uma(id);
  if (!p || antiga(p.config)) { Q.inicio(); return janela(p ? 'Esta partida mudou em outro aparelho' : 'Esta partida foi apagada', par(p ? 'Lá o app está em outra versão. Recarregue a página para continuar.' : 'Ela foi apagada em outro aparelho.')); }
  abre(p); janela('Esta partida avançou em outro aparelho', par('Ela foi atualizada para o ponto de lá. A última escolha feita aqui não valeu.'));
});
// O endereço #p/<id> abre direto naquela partida. Lê a conta antes, para não abrir uma cópia velha deste aparelho.
const doEndereco = () => /^#p\/([a-z0-9]{4,20})$/.exec(location.hash)?.[1];
async function vai(id) {
  const l = await lista().catch(() => todas()); if (doEndereco() !== id) return; const p = l.find(x => x.id === id); if (p && !antiga(p.config)) return abre(p);
  Q.inicio(); janela('Não consegui abrir esta partida', par(p ? 'Ela foi feita numa versão antiga das regras.' : `Nenhuma partida sua tem o ID **${id}**. Ela pode ser de outra conta, ter sido apagada ou ainda estar só no aparelho em que foi jogada.`));
}
addEventListener('hashchange', () => { const id = doEndereco(); if (Q.D && id && id !== aberta) vai(id); });
camera();
Conta.abre(async () => { try { Q.D = await lerCatalogo(); const id = doEndereco(); if (id) await vai(id); else Q.inicio(); } catch (e) { mostra('carga'); poe($('#carga'), el('div', {}, el('p', {}, e.message || 'Não consegui abrir os dados.'), el('button', { onclick: () => location.reload() }, 'Tentar de novo'))); } });
