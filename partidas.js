// As partidas ficam neste aparelho: a configuração e a lista de respostas. Refazer as respostas refaz a partida.
/* global S */
import { le, guarda } from './tela/util.js';
const chave = () => 'f4_partidas:' + S.login;
export const todas = () => Object.values(le(chave()) || {}).sort((a, b) => b.mexido - a.mexido);
export const uma = id => (le(chave()) || {})[id];
export const novoId = () => [...crypto.getRandomValues(new Uint8Array(5))].map(x => x.toString(36).padStart(2, '0')).join('');
export function salva(p) { const m = le(chave()) || {}; m[p.id] = { ...p, mexido: Date.now() }; const velhas = Object.values(m).filter(x => x.fim).sort((a, b) => a.mexido - b.mexido); while (velhas.length > 60) delete m[velhas.shift().id]; guarda(chave(), m); }
export function apaga(id) { const m = le(chave()) || {}; delete m[id]; guarda(chave(), m); }
