// Abre o app num navegador de verdade, com o Firebase e o GitHub imitados, entra e joga.
// Precisa de ../h4all_catalogo_dados e do Playwright: PLAYWRIGHT=/pasta/node_modules/playwright node testes/navegador.mjs [pasta das fotos]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const AQUI = new URL('..', import.meta.url), DADOS = new URL('../h4all_catalogo_dados/', AQUI), FOTOS = process.argv[2];
const TIPO = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', webmanifest: 'application/manifest+json', woff2: 'font/woff2' };
const servidor = createServer(async (q, r) => { const n = new URL(q.url, 'http://x').pathname.slice(1) || 'index.html'; try { const b = await readFile(new URL(n, AQUI)); r.setHeader('content-type', TIPO[n.split('.').pop()] || 'text/plain'); r.end(b); } catch { r.statusCode = 404; r.end(); } });
await new Promise(r => servidor.listen(0, r)); const BASE = `http://localhost:${servidor.address().port}/`, C = JSON.parse(await readFile(new URL('catalogo.json', DADOS)));
const nav = await chromium.launch(), erros = []; let semRepo = false;
const json = (r, o, status = 200) => r.fulfill({ status, json: o, headers: { 'access-control-allow-origin': '*' } }), texto = o => ({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }])) });
async function abre(w, h, toque) {
  const cx = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: !!toque, isMobile: !!toque, reducedMotion: 'reduce' }), p = await cx.newPage(); p.setDefaultTimeout(6000);
  p.on('pageerror', e => erros.push(String(e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/404|400/.test(m.text())) erros.push(m.text()); });
  await cx.route(u => u.protocol === 'https:', async r => {
    const u = r.request().url(); if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    if (u.includes(':signInWithPassword')) return JSON.parse(r.request().postData()).password === 'certa1' ? json(r, { localId: 'u1', refreshToken: 'r', idToken: 'i', expiresIn: '3600' }) : json(r, { error: { message: 'INVALID_LOGIN_CREDENTIALS' } }, 400);
    if (u.includes('securetoken')) return json(r, { id_token: 'i', refresh_token: 'r', expires_in: '3600' }); if (u.endsWith('/pessoas/u1')) return json(r, texto({ apelido: 'teste', estado: 'aprovado' })); if (u.endsWith('/segredos/github')) return json(r, texto({ token: 't' }));
    assert(u.startsWith('https://api.github.com/repos/raavier/h4all_catalogo_dados/'), 'pedido inesperado: ' + u); if (semRepo) return json(r, {}, 404);
    if (u.endsWith('/contents/')) return json(r, [{ name: 'catalogo.json', sha: 'abc' }]); if (u.endsWith('/git/blobs/abc')) return json(r, C); return r.fulfill({ body: await readFile(new URL('img/' + u.split('/img/')[1], DADOS)), headers: { 'access-control-allow-origin': '*' } });
  }); return p;
}
const entra = async p => { await p.goto(BASE); await p.fill('#c_email', 'a@b.c'); await p.fill('#c_senha', 'certa1'); await p.click('button.pri'); await p.waitForSelector('#vInicio:not([hidden])'); };
const foto = async (p, n) => { if (FOTOS) { await p.waitForTimeout(350); await p.screenshot({ path: `${FOTOS}/${n}.png` }); } }, le = (p, f, a) => p.evaluate(f, a);
const limpo = async (p, onde) => { const t = await p.textContent('body'); assert(!/undefined|\[object|NaN|null/.test(t), `${onde}: ${/.{0,50}(undefined|\[object|NaN|null).{0,30}/.exec(t)?.[0]}`); assert(await le(p, () => document.documentElement.scrollWidth <= innerWidth), 'sobra para o lado: ' + onde); const a = await le(p, () => { const b = document.querySelector('#acoes')?.getBoundingClientRect(); return !b?.width || b.bottom <= innerHeight + 1; }); assert(a, 'botões fora da tela: ' + onde); };
/** Joga pela tela, só com cliques: segue a dica até o fim. */
async function joga(p, nome, { modo, nave, ritmo }, max = 260) {
  await p.click(`[data-op=${modo}]`); if (nave) await p.click(`[data-op=${nave}]`); await p.click(`[data-op=${ritmo}]`); await p.click('#comecar'); await limpo(p, nome + ' abertura'); await foto(p, nome + '_abertura'); await p.click('#dlg .pri'); let n = 0, pegou = 0;
  while (n++ < max && !await le(p, () => !!__jogo.P.fim)) {
    await limpo(p, `${nome} ${n}`); if (await p.$('#dlg[open]')) { await p.click('#dlg .pri'); continue; }
    if (await p.$('.fichas button')) { await foto(p, nome + '_perde'); await p.click('.fichas button'); continue; }
    if (await p.$('#corpo [data-op=descobrir]')) { await p.click('#corpo [data-op=descobrir]'); if (++pegou === 1) await foto(p, nome + '_ficha'); continue; }
    if (await p.$('#corpo [data-op=isru]') && await le(p, () => __jogo.P.passos < 12)) { await p.click('#corpo [data-op=isru]'); continue; }
    if (!await le(p, () => __jogo.P.moveu) && await le(p, () => __jogo.P.pedido.k === 'turno')) {
      await p.click('#dica'); const casa = await le(p, () => __jogo.P.podeVoltar) && await p.$('section:has(> h3:text("Bons destinos")) button:not([data-dica])'), d = casa || (await p.$$('#corpo [data-dica]')).at(0); if (d) { await d.click(); if (n < 12) await foto(p, `${nome}_${n}`); const ir = await p.$('#ir') || await p.$('#plano'); if (ir) { await ir.click(); await p.waitForFunction(() => __jogo.P.fim || document.querySelector('#acoes button')); continue; } const x = await p.$('.cab .x'); if (x) await x.click(); } }
    await p.click('#passa'); if (await p.$('#dlg[open] .pri')) await p.click('#dlg .pri');
  }
  assert(await le(p, () => !!__jogo.P.fim), nome + ': não acabou'); await limpo(p, nome + ' fim'); await foto(p, nome + '_fim'); return le(p, () => [__jogo.P.fim.total, __jogo.P.turno]);
}
const PARTES = {
  async conta() {
    const p = await abre(390, 844, true); await p.goto(BASE); await p.fill('#c_email', 'a@b.c'); await p.fill('#c_senha', 'errada'); await p.click('button.pri'); await p.waitForFunction(() => document.querySelector('.errada').textContent.includes('incorretos')); await entra(p); await foto(p, 'inicio'); await limpo(p, 'início');
    semRepo = true; const s = await abre(390, 844); await s.goto(BASE); await s.fill('#c_email', 'a@b.c'); await s.fill('#c_senha', 'certa1'); await s.click('button.pri'); await s.waitForFunction(() => /ainda não alcança/.test(document.querySelector('#carga').textContent)); semRepo = false;
  },
  async explica() { // tocar em todo lugar sempre dá uma resposta inteira; o mapa responde ao toque de verdade
    const p = await abre(1280, 800); await entra(p); await p.click('#comecar'); await p.click('#dlg .pri'); await p.waitForTimeout(600);
    const no = await le(p, () => __jogo.P.M.nos.find(n => n.nome === 'GEO').id), q = await le(p, n => __jogo.mapa.ponto(n), no); await p.mouse.click(q.x, q.y); assert.match(await p.textContent('#corpo'), /GEO/); await foto(p, 'pc_geo');
    const ruim = await le(p, () => { const r = []; for (const n of __jogo.P.M.nos) { __jogo.toque(n.id); const t = document.querySelector('#corpo').textContent; if (/undefined|NaN|\[object|null/.test(t) || t.length < 60) r.push([n.id, t.slice(0, 120)]); } return r; }); assert.deepEqual(ruim, []);
    await le(p, () => __jogo.toque(__jogo.P.M.porNome.get('Venus Aerostat-Xity'))); await foto(p, 'pc_longe'); await p.keyboard.press('Escape');
    // voltar desfaz a rota inteira de uma vez
    await le(p, n => __jogo.toque(n), no); await p.click('#ir'); await p.waitForFunction(() => __jogo.P.pedido.k === 'mover'); await foto(p, 'pc_movendo'); await p.click('#voltar'); assert.equal(await le(p, () => __jogo.P.respostas.length), 0);
    for (const k of ['turno', 'thrust', 'fichas', 'vp']) { await p.click(`[data-pil=${k}]`); await limpo(p, k); await p.keyboard.press('Escape'); }
    await p.click('.missao'); await foto(p, 'pc_missao'); await p.keyboard.press('Escape'); await p.click('#corpo [data-op=scanner]'); await foto(p, 'pc_scanner'); await p.click('#corpo .op'); await p.click('#passa'); assert.equal(await le(p, () => __jogo.P.vistas.size), 1); assert(await p.isDisabled('#voltar'));
    // recarregar volta para a mesma partida
    const r = await le(p, () => __jogo.P.respostas.join()); await p.reload(); await p.waitForSelector('#vInicio:not([hidden])'); await p.click('.linha .jogo'); assert.equal(await le(p, () => __jogo.P.respostas.join()), r);
  },
  async sail() { const p = await abre(390, 844, true); await entra(p); console.log('sail', await joga(p, 'cel_sail', { modo: 'sail', ritmo: 'normal' })); },
  async electric() { const p = await abre(1280, 800); await entra(p); console.log('electric', await joga(p, 'pc_electric', { modo: 'rocket', nave: 'electric', ritmo: 'normal' })); },
  async nuclear() { const p = await abre(820, 1180, true); await entra(p); console.log('nuclear', await joga(p, 'tab_nuclear', { modo: 'rocket', nave: 'nuclear', ritmo: 'livre' })); },
  async deitado() { const p = await abre(844, 390, true); await entra(p); await p.click('#comecar'); await p.click('#dlg .pri'); await limpo(p, 'deitado'); await foto(p, 'cel_deitado'); },
};
const so = process.env.SO?.split(',') ?? Object.keys(PARTES); const r = await Promise.allSettled(so.map(k => PARTES[k]())); r.forEach((x, i) => { if (x.status === 'rejected') console.error('FALHOU', so[i], x.reason.stack); });
if (erros.length) console.error([...new Set(erros)].slice(0, 4)); await nav.close(); servidor.close(); process.exitCode = erros.length || r.some(x => x.status === 'rejected') ? 1 : 0; if (!process.exitCode) console.log('tudo certo:', so.join(', '));
