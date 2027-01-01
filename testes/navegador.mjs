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
const limpo = async (p, onde) => { const t = await p.textContent('body'); assert(!/undefined|\[object|NaN|null/.test(t), `${onde}: ${/.{0,50}(undefined|\[object|NaN|null).{0,30}/.exec(t)?.[0]}`); assert(await le(p, () => document.documentElement.scrollWidth <= innerWidth), 'sobra para o lado: ' + onde); const a = await le(p, () => { const b = document.querySelector('#acoes')?.getBoundingClientRect(); return !b?.width || b.bottom <= innerHeight + 1; }); assert(a, 'botões fora da tela: ' + onde); assert(await le(p, () => [...document.querySelectorAll('.pil')].every(e => !e.offsetWidth || e.getBoundingClientRect().right <= innerWidth + 1)), 'recurso fora da tela: ' + onde); };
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
/** A campanha, só com cliques: pede o conselho e faz. Para no fim ou quando `ate` disser. */
async function campanha(p, nome, { jogo = 'rfg', cenario, crew }, ate = () => false, max = 420) {
  await p.click(`[data-op=${jogo}]`); await p.click(`[data-op=${cenario}]`); await p.click(`[data-op=${crew}]`); await limpo(p, nome + ' início'); await foto(p, nome + '_inicio'); await p.click('#comecar'); await limpo(p, nome + ' abertura'); await foto(p, nome + '_abertura'); await p.click('#dlg .pri'); const vistos = new Set(); let n = 0;
  while (n++ < max && !await le(p, () => !!__jogo.P.fim) && !await le(p, ate)) {
    if (await p.$('#dlg[open]')) { await p.click('#dlg .pri'); continue; } await limpo(p, `${nome} ${n}`); const k = await le(p, () => `${__jogo.P.pedido.k}${document.querySelector('[aria-selected=true]')?.dataset.aba ?? ''}`);
    await p.click('#dica'); await p.waitForSelector('#conselho', { timeout: 15000 }); const f = await le(p, () => __jogo.P.pedido.k); if (!vistos.has(f) || n % 40 === 0) { vistos.add(f); await foto(p, `${nome}_${n}_${f}`); } const q = await le(p, () => __jogo.P.respostas.length); await p.click('#faz'); await p.waitForFunction(q => __jogo.P.respostas.length !== q || document.querySelector('#dlg[open]'), q);
  }
  await limpo(p, nome + ' fim'); return le(p, () => [__jogo.P.placar().total, __jogo.P.ano]);
}
const semente = (p, n) => p.addInitScript(n => { crypto.getRandomValues = a => { a.fill(n); return a; }; }, n);
/** Toca em todos os lugares do mapa e junta os textos estranhos. */
const todos = p => le(p, () => { const r = []; for (const n of __jogo.P.M.nos) { __jogo.toque(n.id); const t = document.querySelector('#corpo').textContent; if (/undefined|NaN|\[object|null/.test(t) || t.length < 60) r.push([n.id, t.slice(0, 160)]); } return r.slice(0, 5); });
/** Põe um império pronto na partida aberta e redesenha. */
const imperio = (p, n) => le(p, async n => { const { imperio } = await import('./testes/imperio.js'); imperio(__jogo.P, n); __jogo.toque(5); }, n);
const imperio2 = (p, n, qual) => le(p, async ([n, qual]) => { const m = await import('./testes/imperio2.js'); m[qual](__jogo.P, n); __jogo.toque(5); }, [n, qual]);
const PARTES = {
  async modulo1() { // ligar o módulo, um império pronto, escolher a nave, voar e ver as cartas
    const p = await abre(1280, 800); await semente(p, 77); await entra(p); await p.click('[data-op=core]'); await p.click('[data-op=altruismo]'); await p.click('[data-op=m1]'); await p.click('[data-op=CQ042f]'); await limpo(p, 'm1 início'); await foto(p, 'm1_inicio'); await p.click('#comecar'); await limpo(p, 'm1 abertura'); await p.click('#dlg .pri'); await p.click('[data-aba=cartas]'); await limpo(p, 'm1 cartas'); await foto(p, 'm1_cartas');
    await imperio(p, 4); await p.click('.cab .x'); await p.click('[data-aba=ano]'); await p.click('[data-op=renda]'); await limpo(p, 'm1 ano'); await foto(p, 'm1_ano'); await p.$$eval('#corpo details', l => l.forEach(d => { d.open = true; })); await limpo(p, 'm1 ano aberto');
    await p.click('[data-aba=carga]'); await limpo(p, 'm1 carga'); await foto(p, 'm1_carga'); for (const v of (await p.$$('.vista')).slice(0, 7)) { await v.click(); await limpo(p, 'm1 carta'); await p.keyboard.press('Escape'); }
    await p.click('.pilha .vista'); await foto(p, 'm1_carta'); await p.keyboard.press('Escape'); await p.click('[data-aba=ano]'); const fre = await p.$('[data-nave=cargueiro]'); if (fre) await fre.click(); await limpo(p, 'm1 nave'); await foto(p, 'm1_nave'); await p.click('[data-pil=thrust]'); await limpo(p, 'm1 thrust'); await foto(p, 'm1_thrust'); await p.keyboard.press('Escape'); assert.deepEqual(await todos(p), []); await p.click('.cab .x');
    const no = await le(p, () => { for (const n of __jogo.P.M.nos) { __jogo.toque(n.id); if (document.querySelector('#ir')) return n.id; } return null; }); assert(no != null, 'o Freighter não chega a lugar nenhum'); await foto(p, 'm1_rota'); await p.click('#ir'); await p.waitForFunction(() => document.querySelector('#acoes button')); await limpo(p, 'm1 voou'); await foto(p, 'm1_voou'); console.log('modulo1', no);
  },
  async modulo2() { // Bernals: o começo, ancorar a casa, a casa pronta, a segunda Bernal e as perguntas
    const p = await abre(1280, 800); await semente(p, 77); await entra(p); await p.click('[data-op=core]'); await p.click('[data-op=altruismo]'); await p.click('[data-op=m2]'); await p.click('[data-op=CQ042f]'); await limpo(p, 'm2 início'); await foto(p, 'm2_inicio'); await p.click('#comecar'); await limpo(p, 'm2 abertura'); await foto(p, 'm2_abertura'); await p.click('#dlg .pri'); await limpo(p, 'm2 ano 1'); await foto(p, 'm2_ano1'); await p.click('[data-aba=cartas]'); await limpo(p, 'm2 cartas'); await foto(p, 'm2_cartas');
    await imperio2(p, 4, 'imperio2'); await p.click('.cab .x'); await p.click('[data-aba=ano]'); await p.click('[data-op=renda]'); await p.click('[data-aba=carga]'); await limpo(p, 'm2 solta'); await foto(p, 'm2_solta'); const nv = await p.$('[data-nave=bernal2]'); if (nv) { await nv.click(); await limpo(p, 'm2 nave'); await foto(p, 'm2_nave'); } assert.deepEqual(await todos(p), []); console.log('modulo2');
  },
  async modulo2_casa() { // a casa pronta, a segunda Bernal e as perguntas
    const p = await abre(1280, 800); await semente(p, 77); await entra(p); await p.click('[data-op=core]'); await p.click('[data-op=altruismo]'); await p.click('[data-op=m2]'); await p.click('[data-op=CQ042f]'); await p.click('#comecar'); await p.click('#dlg .pri');
    await imperio2(p, 7, 'imperio3'); await p.click('.cab .x'); await p.click('[data-aba=ano]'); await limpo(p, 'm2 império'); await foto(p, 'm2_imperio'); await p.$$eval('#corpo details', l => l.forEach(d => { d.open = true; })); await limpo(p, 'm2 império aberto'); await p.click('[data-aba=carga]'); await limpo(p, 'm2 carga'); await foto(p, 'm2_carga'); for (const v of (await p.$$('.vista')).slice(0, 9)) { await v.click(); await limpo(p, 'm2 carta'); await p.keyboard.press('Escape'); }
    await p.click('[data-pil=vp]'); await limpo(p, 'm2 pontos'); await foto(p, 'm2_pontos'); await p.keyboard.press('Escape'); await le(p, () => __jogo.toque(__jogo.P.ancoradas()[1].no)); await limpo(p, 'm2 lugar'); await foto(p, 'm2_lugar'); assert.deepEqual(await todos(p), []); await p.click('.cab .x'); await p.click('[data-aba=ano]'); const h = await p.$('[data-op=homestead]'); if (h) { await h.click(); await limpo(p, 'm2 homestead'); await foto(p, 'm2_homestead'); await p.click('#passa'); } await p.click('[data-op=desancorar]'); await limpo(p, 'm2 escudo'); await foto(p, 'm2_escudo'); console.log('modulo2_casa');
  },
  async modulo2_dica() { // uma partida seguindo só o conselho, com o Módulo 2, até ancorar a casa
    const p = await abre(1280, 800); await semente(p, 77); await entra(p); await p.click('[data-op=core]'); await p.click('[data-op=m2]'); console.log('modulo2_dica', await campanha(p, 'm2d', { jogo: 'core', cenario: 'ceo', crew: 'CQ042f' }, () => !!__jogo.P.home, 110)); await foto(p, 'm2d_casa');
  },
  async modulo2_cel() { // as mesmas telas, no celular, clicando em muita coisa, com os dois módulos
    const p = await abre(390, 844, true); await semente(p, 78); await entra(p); await p.click('[data-op=core]'); await p.click('[data-op=ceo]'); await p.click('[data-op=m1]'); await p.click('[data-op=m2]'); await p.click('[data-op=CQ042v]'); await limpo(p, 'm2c início'); await p.click('#comecar'); await limpo(p, 'm2c abertura'); await foto(p, 'm2c_abertura'); await p.click('#dlg .pri'); await p.click('#menu'); await limpo(p, 'm2c menu'); await p.keyboard.press('Escape');
    await imperio2(p, 5, 'imperio3'); await p.click('.cab .x'); for (const a of ['ano', 'cartas', 'carga']) { await p.click(`[data-aba=${a}]`); await limpo(p, `m2c ${a}`); await foto(p, `m2c_${a}`); } await p.click('[data-aba=ano]');
    for (let i = 0; i < 14; i++) { const b = await p.$$('#corpo .op:not(#dica):not(#missoes)'); if (!b.length) break; await b[i * 5 % b.length].click(); await limpo(p, `m2c ${i}`); if (await p.$('#dlg[open]')) await p.keyboard.press('Escape'); } console.log('modulo2_cel');
  },
  async modulo1_cel() { // as mesmas telas, no celular
    const p = await abre(390, 844, true); await semente(p, 78); await entra(p); await p.click('[data-op=core]'); await p.click('[data-op=m1]'); await limpo(p, 'm1c início'); await p.click('#comecar'); await p.click('#dlg .pri'); await imperio(p, 9); await p.click('.cab .x'); for (const a of ['ano', 'carga', 'cartas']) { await p.click(`[data-aba=${a}]`); await limpo(p, 'm1c ' + a); await foto(p, 'm1c_' + a); }
    for (let i = 0; i < 12; i++) { const b = await p.$$('#corpo .op:not(#dica):not(#missoes)'); if (!b.length) break; await b[i % b.length].click(); await limpo(p, `m1c ${i}`); if (await p.$('#dlg[open]')) await p.keyboard.press('Escape'); } console.log('modulo1_cel');
  },
  async core_cel() { // o CEO Solitaire no celular, até uma fábrica ou o fim
    const p = await abre(390, 844, true); await semente(p, 315); await entra(p); const r = await campanha(p, 'core_cel', { jogo: 'core', cenario: 'ceo', crew: 'CQ042f' }, () => __jogo.P.fabricas.size > 0 && __jogo.P.pedido.k === 'turno'); await foto(p, 'core_cel_depois'); console.log('core_cel', ...r, [...await le(p, () => [__jogo.P.fabricas.size])]);
  },
  async core_pc() { // montar, ver cada aba e cada janela, voar
    const p = await abre(1280, 800); await semente(p, 315); await entra(p); await campanha(p, 'core_pc', { jogo: 'core', cenario: 'ceo', crew: 'CQ042f' }, () => __jogo.P.ano >= 6 && __jogo.P.pedido.k === 'turno'); if (await p.$('#dlg[open]')) await p.keyboard.press('Escape');
    for (const a of ['ano', 'cartas', 'carga']) { await p.click(`[data-aba=${a}]`); await limpo(p, a); await foto(p, 'core_pc_aba_' + a); } await p.click('[data-aba=cartas]'); await p.click('.vista'); await limpo(p, 'carta'); await foto(p, 'core_pc_carta'); await p.keyboard.press('Escape');
    for (const k of ['ano', 'aqua', 'vp']) { await p.click(`[data-pil=${k}]`); await limpo(p, k); await foto(p, 'core_pc_' + k); await p.keyboard.press('Escape'); } assert.deepEqual(await todos(p), []); await p.click('.cab .x');
  },
  async core_voo() { // com o foguete no espaço: as rotas, os cinturões e o motor com suportes
    const p = await abre(1280, 800); await semente(p, 315); await entra(p); const r = await campanha(p, 'core_voo', { jogo: 'core', cenario: 'altruismo', crew: 'CQ042f' }, () => __jogo.P.p.foguete?.cartas.length > 2 && __jogo.P.passosTanque > 3 && __jogo.P.pedido.k === 'turno'); if (await p.$('#dlg[open]')) await p.keyboard.press('Escape');
    await p.click('[data-aba=carga]'); await limpo(p, 'carga'); await foto(p, 'core_voo_carga'); await p.click('[data-pil=thrust]'); await limpo(p, 'thrust'); await foto(p, 'core_voo_thrust'); await p.keyboard.press('Escape'); assert.deepEqual(await todos(p), []);
    const c = await le(p, () => __jogo.P.M.nos.find(n => n.t === 'radhaz' && n.z === 2).id); await le(p, n => __jogo.toque(n), c); await p.$$eval('details', l => l.forEach(d => { d.open = true; })); await foto(p, 'core_voo_cinto'); console.log('core_voo', ...r);
  },
  async marte() { const p = await abre(390, 844, true); await entra(p); const r = await campanha(p, 'cel_marte', { cenario: 'marte', crew: 'CQ042f' }); assert(await le(p, () => !!__jogo.P.fim), 'não acabou'); await foto(p, 'cel_marte_fim'); console.log('marte', r); await p.reload(); await p.waitForSelector('#vInicio:not([hidden])'); await p.click('.linha .jogo'); assert.equal(await le(p, () => __jogo.P.fim.total), r[0]); },
  async campanha_pc() { // até o foguete em voo; depois, mexe em tudo
    const p = await abre(1280, 800); await entra(p); await campanha(p, 'pc_feliz', { cenario: 'felicidade', crew: 'CQ038f' }, () => __jogo.P.p.foguete && __jogo.P.no !== __jogo.P.M.leo && __jogo.P.pedido.k === 'turno'); if (await p.$('#dlg[open]')) await p.keyboard.press('Escape');
    for (const a of ['ano', 'cartas', 'carga']) { if (await p.$('.cab .x')) await p.click('.cab .x'); await p.click(`[data-aba=${a}]`); await limpo(p, a); await foto(p, 'pc_aba_' + a); }
    for (const k of ['ano', 'aqua', 'thrust', 'agua', 'vp']) { await p.click(`[data-pil=${k}]`); await limpo(p, k); if (k === 'thrust') await foto(p, 'pc_thrust'); await p.keyboard.press('Escape'); } await p.click('.vista'); await limpo(p, 'carta'); await foto(p, 'pc_carta'); await p.keyboard.press('Escape'); await p.click('[data-aba=ano]'); await p.click('#missoes'); await p.waitForFunction(() => !/Calculando/.test(document.querySelector('#dlg').textContent), null, { timeout: 15000 }); await foto(p, 'pc_missoes'); await p.keyboard.press('Escape');
    const ruim = await le(p, () => { const r = []; for (const n of __jogo.P.M.nos) { __jogo.toque(n.id); const t = document.querySelector('#corpo').textContent; if (/undefined|NaN|\[object|null/.test(t) || t.length < 60) r.push([n.id, t.slice(0, 120)]); } return r; }); assert.deepEqual(ruim, []);
  },
  async montar() { // as abas antes do lançamento, a conta dos tanques e os "não"
    const p = await abre(390, 844, true); await entra(p); await campanha(p, 'cel_montar', { cenario: 'marte', crew: 'CQ038f' }, () => __jogo.P.p.leo.cartas.length > 2 && __jogo.P.pedido.k === 'turno' && !__jogo.P.p.foguete); await p.click('[data-aba=carga]'); await foto(p, 'cel_carga'); await limpo(p, 'carga'); for (let i = 0; i < 3; i++) if (await p.$('[data-para=foguete]')) await p.click('[data-para=foguete]'); await foto(p, 'cel_foguete'); await limpo(p, 'foguete'); await p.click('[data-q=eleo] .faz'); await p.click('#voltar');
    await le(p, () => __jogo.toque(__jogo.P.M.porNome.get('Mars: Arsia Mons caves'))); await limpo(p, 'marte'); await foto(p, 'cel_site'); await p.click('#tanques button'); await p.waitForSelector('#tanques .tq, #tanques p:not(.peq)', { timeout: 15000 }); await p.$eval('#tanques', e => e.scrollIntoView()); await foto(p, 'cel_tanques'); await p.click('.cab .x'); await p.click('[data-aba=cartas]'); await limpo(p, 'cartas'); await foto(p, 'cel_cartas'); await p.click('[data-aba=ano]'); const d = await p.$('#corpo details summary'); if (d) { await d.click(); await d.scrollIntoViewIfNeeded(); await foto(p, 'cel_naos'); } await p.click('#passa'); await foto(p, 'cel_encerra');
  },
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
