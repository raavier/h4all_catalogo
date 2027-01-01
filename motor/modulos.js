// Que módulos existem e a classe do jogo para cada combinação escolhida.
import { Core } from './core.js';
import { comFrota } from './frota.js';
import { comModulo1 } from './m1.js';
import { comModulo2 } from './m2.js';

export const MODULOS = {
  1: { nome: 'Terawatt', sobre: 'Freighters, Mobile Factories, GW/TW Thrusters e elevadores espaciais.', camada: comModulo1 },
  2: { nome: 'Colonization', sobre: 'Bernals, que são colônias em órbita, e Colonists com profissão.', camada: comModulo2 },
};
const classes = new Map();
/** Sempre a mesma classe para a mesma combinação: a cópia que testa uma escolha depende disso. */
export function classeDe(modulos = []) { const l = [...modulos].map(Number).sort(), k = l.join(); if (!classes.has(k)) classes.set(k, l.reduce((C, m) => { if (!MODULOS[m]) throw new Error(`Módulo ${m} não existe nesta versão`); return MODULOS[m].camada(C); }, l.length ? comFrota(Core) : Core)); return classes.get(k); }
export const criaCore = (dados, config, respostas) => new (classeDe(config.modulos))(dados, config, respostas);
