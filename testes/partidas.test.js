// As partidas na conta, com dois aparelhos e uma conta de mentira (nuvem.mjs).
import test from 'node:test'; import assert from 'node:assert/strict'; import { nuvem } from './nuvem.mjs';
const N = nuvem(), guardas = {}; let quem = 'a', durante = null; const aparelho = k => guardas[k] ??= new Map();
globalThis.localStorage = { getItem: k => aparelho(quem).get(k) ?? null, setItem: (k, v) => aparelho(quem).set(k, String(v)), removeItem: k => aparelho(quem).delete(k) }; globalThis.S = { login: 'ana' };
const valor = v => typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }, solta = d => ({ id: d.name.split('/').pop(), versao: d.updateTime, ...Object.fromEntries(Object.entries(d.fields).map(([k, v]) => [k, v.stringValue ?? +v.integerValue])) });
const pede = (rota, corpo) => { const r = N.atende('https://firestore.googleapis.com/v1/projects/x/databases/(default)/documents' + rota, corpo ? 'POST' : 'GET', corpo && JSON.stringify(corpo)); if (r.status !== 200) throw Object.assign(new Error('erro ' + r.status), { cod: r.status }); return r.o; };
globalThis.Conta = {
  leDoc: async c => { try { return solta(pede('/' + c)); } catch (e) { if (e.cod === 404) return null; throw e; } },
  consulta: async (c, k, v) => { const l = pede(':runQuery', { structuredQuery: { from: [{ collectionId: c }], where: { fieldFilter: { field: { fieldPath: k }, value: valor(v) } } } }).filter(x => x.document).map(x => solta(x.document)); await durante?.(); return l; },
  gravaDoc: async (c, o, versao) => { assert(o.json.length < 5e5 && ['jogando', 'fim', 'apagada'].includes(o.estado)); return pede(':commit', { writes: [{ update: { name: 'x/documents/' + c, fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, valor(v)])) }, ...(versao === undefined ? {} : { currentDocument: versao ? { updateTime: versao } : { exists: false } }) }] }).writeResults[0].updateTime; },
};
const O = await import('../partidas.js'), trocas = []; O.ouve(() => {}, id => trocas.push(id + ':' + (O.uma(id)?.respostas.join('') ?? 'apagada')));
const d = (id, r, x = {}) => ({ id, config: { semente: 1 }, respostas: r, resumo: '', fim: null, ...x }), la = id => JSON.parse(N.valor('f4_partidas/' + id, 'json')).respostas.join(''), aqui = id => O.uma(id)?.respostas.join(''), espera = () => new Promise(r => setTimeout(r, 3));

test('guarda no aparelho e na conta; outro aparelho continua', async () => {
  O.salva(d('p1', [0, 1])); assert.equal(aqui('p1'), '01'); await O.envia(); assert.equal(la('p1'), '01'); assert.equal(O.agora(), 'conta');
  quem = 'b'; assert.deepEqual((await O.lista()).map(x => x.id), ['p1']); O.salva(d('p1', [0, 1, 2])); await O.envia(); assert.equal(la('p1'), '012');
});
test('quem ficou para trás recebe a do outro aparelho; voltar atrás vale', async () => {
  quem = 'a'; O.salva(d('p1', [0, 1, 5])); await O.envia(); assert.equal(la('p1'), '012'); assert.equal(aqui('p1'), '012'); assert.deepEqual(trocas.splice(0), ['p1:012']); O.salva(d('p1', [0, 1])); await O.envia(); assert.equal(la('p1'), '01');
  quem = 'b'; await O.lista(); assert.equal(aqui('p1'), '01'); assert.deepEqual(trocas.splice(0), ['p1:01'], 'a lista avisa a partida que está na tela'); quem = 'a';
});
test('sem conexão nada se perde, e vai depois', async () => {
  N.cai(true); O.salva(d('p1', [0, 1, 7])); O.salva(d('p2', [3])); await O.envia(); assert.equal(O.agora(), 'aparelho'); assert.equal(aqui('p2'), '3'); await assert.rejects(O.lista());
  N.cai(false); await O.lista(); await O.envia(); assert.equal(la('p1'), '017'); assert.equal(la('p2'), '3'); assert.equal(O.agora(), 'conta');
});
test('a jogada feita durante um envio, ou durante a leitura da lista, não se perde', async () => {
  O.salva(d('p2', [3, 4])); const e = O.envia(); O.salva(d('p2', [3, 4, 5])); await e; await O.envia(); assert.equal(la('p2'), '345');
  durante = async () => { durante = null; O.salva(d('p2', [3, 4, 5, 6])); O.salva(d('p3', [1])); await O.envia(); }; await O.lista(); assert.equal(aqui('p2'), '3456'); assert.equal(aqui('p3'), '1'); await O.envia(); assert.equal(la('p2'), '3456'); assert.deepEqual(trocas.splice(0), []);
});
test('apagar vale em todo aparelho; uma jogada mais nova que a marca traz de volta', async () => {
  quem = 'b'; await O.lista(); assert.equal(aqui('p2'), '3456'); quem = 'a'; await espera(); O.apaga('p2'); assert.equal(aqui('p2'), undefined); await O.envia(); assert.equal(N.valor('f4_partidas/p2', 'estado'), 'apagada');
  quem = 'b'; trocas.splice(0); await O.lista(); assert.equal(aqui('p2'), undefined); assert.deepEqual(trocas.splice(0), ['p2:apagada']); assert(!O.todas().some(x => x.id === 'p2'));
  quem = 'a'; O.apaga('p3'); await O.envia(); quem = 'b'; await espera(); O.salva(d('p3', [1, 2])); await O.envia(); assert.equal(la('p3'), '12');
});
test('as partidas guardadas até a versão 8 entram na conta', async () => { quem = 'c'; localStorage.setItem('f4_partidas:ana', JSON.stringify({ v1: { ...d('v1', [9, 9]), mexido: 4 } })); assert.equal(aqui('v1'), '99'); await O.lista(); await O.envia(); assert.equal(la('v1'), '99'); });
test('uma partida recusada não segura as outras', async () => { const g = Conta.gravaDoc; Conta.gravaDoc = async (c, ...x) => { if (c.endsWith('ruim')) throw Object.assign(new Error('não'), { cod: 403 }); return g(c, ...x); }; O.salva(d('ruim', [1])); O.salva(d('boa', [2])); await O.envia(); assert.equal(la('boa'), '2'); assert.equal(aqui('ruim'), '1'); assert.equal(O.agora(), 'aparelho'); Conta.gravaDoc = g; await O.envia(); assert.equal(la('ruim'), '1'); });
