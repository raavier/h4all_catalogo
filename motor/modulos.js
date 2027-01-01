// Que módulos existem e a classe do jogo para cada combinação escolhida.
import { Core } from './core.js';
import { comFrota } from './frota.js';
import { comModulo1 } from './m1.js';
import { comModulo2 } from './m2.js';
import { comModulo4 } from './m4.js';
import { comFuturos } from './futuros.js';
import { comExodo } from './exodo.js';

export const MODULOS = {
  1: { nome: 'Terawatt', sobre: 'Freighters, Mobile Factories, GW/TW Thrusters e elevadores espaciais.', camada: comModulo1 },
  2: { nome: 'Colonization', sobre: 'Bernals, que são colônias em órbita, e Colonists com profissão.', camada: comModulo2 },
  4: { nome: 'Exodus', sobre: 'Contratos que adiantam dinheiro e cobram prazo, e uma assembleia com leis que você ajuda a escolher.', camada: comModulo4 },
};
/** Os Futures só existem com os Módulos 1 e 2 juntos (1Da). Com o 4 também, entra o Exodus completo: isobank, contratos dourados, melhorias e a nave estelar. */
export const temFuturos = modulos => modulos.includes(1) && modulos.includes(2);
/** Esta combinação liga o Exodus completo? */
export const temExodo = (modulos, futuros) => !!futuros && temFuturos(modulos) && modulos.includes(4);
const classes = new Map();
/** Sempre a mesma classe para a mesma combinação: a cópia que testa uma escolha depende disso. */
export function classeDe(modulos = [], futuros = false) {
  const l = [...modulos].map(Number).sort(), k = l.join() + (futuros ? 'F' : ''); if (classes.has(k)) return classes.get(k); if (futuros && !temFuturos(l)) throw new Error('Os Futures pedem os Módulos 1 e 2 juntos');
  const C = l.reduce((C, m) => { if (!MODULOS[m]) throw new Error(`Módulo ${m} não existe nesta versão`); return MODULOS[m].camada(C); }, l.length ? comFrota(Core) : Core); classes.set(k, !futuros ? C : l.includes(4) ? comExodo(comFuturos(C)) : comFuturos(C)); return classes.get(k);
}
export const criaCore = (dados, config, respostas) => new (classeDe(config.modulos, config.futuros))(dados, config, respostas);
