// O começo de tudo: entra, lê os dados, mostra a tela inicial e abre o jogo de cada partida.
/* global Conta, lerCatalogo */
import { $, el, poe } from './tela/util.js';
import { Q, mostra, camera } from './tela/quadro.js';
import { inicio } from './tela/inicio.js';
import * as SD from './tela/diamonds.js';
import * as Campanha from './tela/campanha.js';
import { uma, novoId } from './partidas.js';

const abre = (r, nova) => (['rfg', 'core'].includes(r.config.jogo) ? Campanha : SD).abre(r, nova);
Q.inicio = () => { mostra('vInicio'); scrollTo(0, 0); inicio({ D: Q.D, comeca: config => abre({ id: novoId(), config, respostas: [], criado: Date.now() }, true), abre: id => abre(uma(id)) }); };
camera();
Conta.abre(async () => { try { Q.D = await lerCatalogo(); Q.inicio(); } catch (e) { mostra('carga'); poe($('#carga'), el('div', {}, el('p', {}, e.message || 'Não consegui abrir os dados.'), el('button', { onclick: () => location.reload() }, 'Tentar de novo'))); } });
