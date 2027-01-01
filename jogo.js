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
  try { aberta = r.id; (['rfg', 'core'].includes(r.config.jogo) ? Campanha : SD).abre(r, nova); }
  catch (e) { console.error(e); Q.inicio(); janela('Não consegui abrir esta partida', par('Ela continua guardada. Recarregue a página para usar a versão mais nova do app e tente de novo.')); }
}
const pinta = () => inicio({ D: Q.D, comeca: config => abre({ id: novoId(), config, respostas: [], criado: Date.now() }, true), abre: id => abre(uma(id)) });
const retrato = () => todas().map(p => p.id + p.mexido).join();
/** Mostra na hora o que está no aparelho; a lista da conta chega depois, e só redesenha se trouxe algo. */
Q.inicio = () => { aberta = null; mostra('vInicio'); scrollTo(0, 0); pinta(); const antes = retrato(); lista().then(() => { if (!aberta && retrato() !== antes) pinta(); }, e => { console.warn('lista', e.message); document.body.dataset.nuvem = 'aparelho'; if (!aberta) pinta(); }); };
ouve(s => { document.body.dataset.nuvem = s; if (!aberta) pinta(); }, id => {
  if (aberta !== id) return; const p = uma(id);
  if (!p || antiga(p.config)) { Q.inicio(); return janela(p ? 'Esta partida mudou em outro aparelho' : 'Esta partida foi apagada', par(p ? 'Lá o app está em outra versão. Recarregue a página para continuar.' : 'Ela foi apagada em outro aparelho.')); }
  abre(p); janela('Esta partida avançou em outro aparelho', par('Ela foi atualizada para o ponto de lá. A última escolha feita aqui não valeu.'));
});
camera();
Conta.abre(async () => { try { Q.D = await lerCatalogo(); Q.inicio(); } catch (e) { mostra('carga'); poe($('#carga'), el('div', {}, el('p', {}, e.message || 'Não consegui abrir os dados.'), el('button', { onclick: () => location.reload() }, 'Tentar de novo'))); } });
