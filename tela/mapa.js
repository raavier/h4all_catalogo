// O mapa num canvas: arrastar, aproximar, tocar. Quem chama diz o que pintar por cima em `cena`.
const CORES = ['#19f59a', '#35c8ff', '#a06bff', '#ff3b4e'];
export const corCusto = n => CORES[Math.min(n, 3)];
export const CORES_TURNO = ['#7df9ff', '#ff9df2', '#ffd166', '#b9ff66', '#c3a6ff', '#ff9a76'];
export class MapaTela {
  constructor(canvas, M, img, urlImagem, { toque, paira }) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.M = M; this.img = img; this.url = urlImagem; this.cam = { x: img.w * .8, y: img.h * .7, s: .1 }; this.cena = {}; this.pics = new Map(); this.toque = toque; this.paira = paira; this.dedos = new Map();
    this.pos = M.nos.map(n => [n.x * img.w, n.y * img.h]); this.pega('geral', img.geral); new ResizeObserver(() => this.mede()).observe(canvas); this.mede(); this.gestos();
  }
  pega(k, nome, t = 'm') { let p = this.pics.get(k); if (!p) { p = { i: null }; this.pics.set(k, p); this.url(nome, t).then(u => { const i = new Image(); i.onload = () => { p.i = i; this.pede(); }; i.src = u; }, () => setTimeout(() => this.pics.delete(k), 4000)); } return p.i; }
  mede() { const r = this.c.getBoundingClientRect(); if (!r.width) return; this.l = r.width; this.a = r.height; this.d = Math.min(3, devicePixelRatio || 1); this.c.width = Math.round(this.l * this.d); this.c.height = Math.round(this.a * this.d); this.prende(); this.desenha(); }
  get minimo() { return Math.min(this.l / this.img.w, this.a / this.img.h); }
  prende() { const c = this.cam; c.s = Math.max(this.minimo, Math.min(1.6, c.s)); const f = this.solto ? .55 : .88, preso = (v, m, t) => m * (this.solto ? 1.1 : 2) >= t ? t / 2 : Math.max(m * f, Math.min(t - m * f, v)); c.x = preso(c.x, this.l / 2 / c.s, this.img.w); c.y = preso(c.y, this.a / 2 / c.s, this.img.h); }
  pede() { if (!this.pedido) this.pedido = requestAnimationFrame(() => { this.pedido = 0; this.desenha(); }); }
  tela([x, y]) { return [(x - this.cam.x) * this.cam.s + this.l / 2, (y - this.cam.y) * this.cam.s + this.a / 2]; }
  /** Onde um espaço está na tela: para os testes e para a seta de fora da tela. */
  ponto(no) { const r = this.c.getBoundingClientRect(), [x, y] = this.tela(this.pos[no]); return { x: x + r.left, y: y + r.top }; }
  zoom(f, x = this.l / 2, y = this.a / 2) { const c = this.cam, mx = c.x + (x - this.l / 2) / c.s, my = c.y + (y - this.a / 2) / c.s; c.s = Math.max(this.minimo, Math.min(1.6, c.s * f)); c.x = mx - (x - this.l / 2) / c.s; c.y = my - (y - this.a / 2) / c.s; this.prende(); this.pede(); }
  /** Leva a câmera a caber todos estes espaços. */
  enquadra(nos, { folga = 1.35, max = .42, ja = false, margem: [mc, md, mb, me] = [0, 0, 0, 0] } = {}) { // margem: o que fica coberto em cima, à direita, embaixo e à esquerda
    this.solto = mc + md + mb + me > 0; // com margem, a câmera pode passar mais da borda do mapa: um lugar do canto não fica embaixo de um botão
    const p = nos.map(n => this.pos[n]), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const s = Math.max(this.minimo, Math.min(max, (this.l - md - me) / ((x1 - x0) * folga + 300), (this.a - mc - mb) / ((y1 - y0) * folga + 300))); this.voa({ x: (x0 + x1) / 2 + (md - me) / 2 / s, y: (y0 + y1) / 2 + (mb - mc) / 2 / s, s }, ja);
  }
  voa(para, ja) {
    cancelAnimationFrame(this.voo); if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { Object.assign(this.cam, para); this.prende(); return this.pede(); }
    const de = { ...this.cam }, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / 450), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; for (const q of 'xy') this.cam[q] = de[q] + (para[q] - de[q]) * e; this.cam.s = de.s * (para.s / de.s) ** e; this.prende(); this.desenha(); if (k < 1) this.voo = requestAnimationFrame(f); }; this.voo = requestAnimationFrame(f);
  }
  perto(x, y, raio = 26) { let m = null, dm = raio; for (const n of this.M.nos) { const [a, b] = this.tela(this.pos[n.id]); let d = Math.hypot(a - x, b - y); if (n.site) d -= Math.min(70 * this.cam.s, 30); if (d < dm) { dm = d; m = n.id; } } return m; }
  gestos() {
    const c = this.c, D = this.dedos, loc = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; let mexeu = 0, dist = 0;
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); D.set(e.pointerId, loc(e)); if (D.size === 1) mexeu = 0; else { const [a, b] = [...D.values()]; dist = Math.hypot(a[0] - b[0], a[1] - b[1]); mexeu = 99; } cancelAnimationFrame(this.voo); };
    c.onpointermove = e => {
      const p = loc(e), v = D.get(e.pointerId); if (!v) { if (e.pointerType === 'mouse') { const n = this.perto(...p, 16); c.style.cursor = n == null ? 'grab' : 'pointer'; this.paira(n, e); } return; }
      if (D.size === 1) { mexeu += Math.hypot(p[0] - v[0], p[1] - v[1]); if (mexeu > 6) { this.cam.x -= (p[0] - v[0]) / this.cam.s; this.cam.y -= (p[1] - v[1]) / this.cam.s; this.prende(); this.pede(); } D.set(e.pointerId, p); }
      else { D.set(e.pointerId, p); const [a, b] = [...D.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) this.zoom(d / dist, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); dist = d; }
    };
    const solta = e => { const p = D.get(e.pointerId); D.delete(e.pointerId); if (p && !D.size && mexeu <= 6 && e.type === 'pointerup') { const n = this.perto(...p); this.toque(n); } };
    c.onpointerup = solta; c.onpointercancel = solta; c.onpointerleave = e => { if (!D.size) this.paira(null, e); }; c.onwheel = e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0015), ...loc(e)); };
  }
  linha(de, passo) { // a rota desenhada, pelos pontos de curva
    const r = this.M.rotas[passo.rota], v = (r.via || []).map(([x, y]) => [x * this.img.w, y * this.img.h]); return [this.pos[de], ...(r.a === de ? v : v.reverse()), this.pos[passo.no]];
  }
  desenha() {
    const g = this.g, { s } = this.cam, I = this.img, S = this.cena; if (!this.l) return; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.fillStyle = '#0b0d1c'; g.fillRect(0, 0, this.l, this.a);
    const R = this.realce, aceso = R?.nos, fraco = no => { g.globalAlpha = aceso && !aceso.has(no) ? .22 : 1; }, raio = no => Math.max(this.M.nos[no].site ? 15 : 10, (this.M.nos[no].site ? 108 : 54) * s), [ox, oy] = this.tela([0, 0]), geral = this.pics.get('geral')?.i; g.imageSmoothingQuality = 'high';
    const fundo = () => { if (geral) g.drawImage(geral, ox, oy, I.w * s, I.h * s);
    if (s * this.d > .3) for (let i = 0; i < I.quadros.length; i++) { const x = ox + i % I.cols * I.pw * s, y = oy + Math.floor(i / I.cols) * I.ph * s; if (x > this.l || y > this.a || x + I.pw * s < 0 || y + I.ph * s < 0) continue; const p = this.pega('q' + i, I.quadros[i]); if (p) g.drawImage(p, x, y, p.width * s + .5, p.height * s + .5); } }; fundo();
    if (S.escurece) { g.fillStyle = 'rgba(8,10,28,.38)'; g.fillRect(0, 0, this.l, this.a); }
    if (aceso) { g.fillStyle = 'rgba(6,8,22,.64)'; g.fillRect(0, 0, this.l, this.a); if (aceso.size) { g.save(); g.beginPath(); for (const no of aceso) { const [x, y] = this.tela(this.pos[no]), r = raio(no); if (x < -r || y < -r || x > this.l + r || y > this.a + r) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.clip(); fundo(); g.restore(); } } // o que combina com o filtro fica aceso; o resto escurece
    const circ = (no, r, cor, larg, tr) => { const [x, y] = this.tela(this.pos[no]); if (x < -60 || y < -60 || x > this.l + 60 || y > this.a + 60) return; g.beginPath(); g.arc(x, y, r, 0, 7); g.setLineDash(tr || []); g.lineWidth = larg + 3; g.strokeStyle = 'rgba(8,9,28,.9)'; g.stroke(); g.lineWidth = larg; g.strokeStyle = cor; g.stroke(); g.setLineDash([]); };
    for (const [no, a] of S.alcance || []) { const st = this.M.nos[no].site; fraco(no); circ(no, Math.max(st ? 11 : 4, (st ? 88 : 36) * s), corCusto(a.gastos), Math.max(st ? 3.5 : 2, (st ? 14 : 9) * s), a.perigos ? [5, 3] : null); } g.globalAlpha = 1;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [no, f] of S.fichas || []) { const [x, y] = this.tela(this.pos[no]), r = Math.max(7.5, 40 * s); if (x < -40 || y < -40 || x > this.l + 40 || y > this.a + 40) continue; fraco(no); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f.escolhida ? '#7df9ff' : '#f4ecd8'; g.fill(); g.lineWidth = Math.max(1, 4 * s); g.strokeStyle = '#1a1430'; g.stroke(); if (r > 6) { g.fillStyle = '#1a1430'; g.font = `600 ${r * 1.15}px Oxanium, sans-serif`; g.fillText(f.letra, x, y + r * .07); } if (f.gotas != null && r > 5) { g.fillStyle = f.gotas ? '#4cc3ff' : '#8a86a0'; g.beginPath(); g.arc(x + r, y - r * .8, r * .62, 0, 7); g.fill(); g.fillStyle = '#04121f'; g.font = `600 ${r * .85}px Oxanium, sans-serif`; g.fillText(f.gotas, x + r, y - r * .76); } }
    for (const [no, m] of S.marcas || []) { fraco(no); this.marca(no, m); } g.globalAlpha = 1; for (const no of aceso || []) circ(no, raio(no), '#ffe14d', 3);
    for (const r of S.rotas || []) { let de = r.de; const pts = new Map(); for (const p of r.passos) { const k = (p.turno || 1) - 1; if (!pts.has(k)) pts.set(k, []); pts.get(k).push(...this.linha(de, p)); de = p.no; }
      for (const [cor, larg] of [['rgba(5,7,20,.85)', 9], [null, 4.5]]) for (const [k, l] of pts) { g.beginPath(); l.forEach((p, i) => { const q = this.tela(p); i ? g.lineTo(...q) : g.moveTo(...q); }); g.lineJoin = g.lineCap = 'round'; g.lineWidth = larg; g.strokeStyle = cor || CORES_TURNO[k % 6]; if (r.fraca && cor === null) g.setLineDash([2, 8]); g.stroke(); g.setLineDash([]); }
      for (let i = 0; i < r.passos.length; i++) { const p = r.passos[i], prox = r.passos[i + 1]; if (!p.turno || (prox && prox.turno === p.turno)) continue; const [x, y] = this.tela(this.pos[p.no]); g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = CORES_TURNO[(p.turno - 1) % 6]; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0b0d1c'; g.stroke(); g.fillStyle = '#0b0d1c'; g.font = '600 13px Oxanium, sans-serif'; g.fillText(p.turno, x, y + 1); } }
    if (S.alvo != null) this.bandeira(S.alvo); if (S.sel != null) circ(S.sel, Math.max(14, (this.M.nos[S.sel].site ? 96 : 44) * s), '#ffffff', 3);
    if (S.nave) this.nave(S.nave); if (S.etiquetas?.length) this.etiquetas(S); if (R?.foco != null) this.foco(R.foco, raio(R.foco));
  }
  /** Claim, fábrica, colônia, Busted e postos: fichas desenhadas por cima do site. */
  marca(no, m) {
    const g = this.g, [x, y] = this.tela(this.pos[no]), r = Math.max(9, Math.min(24, 62 * this.cam.s)); if (x < -60 || y < -60 || x > this.l + 60 || y > this.a + 60) return; g.save(); g.translate(x, y); g.scale(r / 10, r / 10); g.lineWidth = 1.6; g.strokeStyle = '#0b0d1c';
    if (m.busted) { g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fillStyle = '#5b2733'; g.fill(); g.stroke(); g.strokeStyle = '#ffb3a8'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-4, -4); g.lineTo(4, 4); g.moveTo(4, -4); g.lineTo(-4, 4); g.stroke(); }
    else if (m.fabrica) { g.fillStyle = '#ffb13d'; g.beginPath(); g.moveTo(-8, 8); g.lineTo(-8, -3); g.lineTo(-3, 1); g.lineTo(-3, -3); g.lineTo(2, 1); g.lineTo(2, -9); g.lineTo(6, -9); g.lineTo(8, 8); g.closePath(); g.fill(); g.stroke(); }
    else if (m.claim) { g.fillStyle = '#6dffb0'; g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#0b2b1c'; g.beginPath(); g.moveTo(-3, -5); g.lineTo(5, -2); g.lineTo(-1.6, 1); g.lineTo(-1.6, 5); g.lineTo(-3, 5); g.fill(); }
    if (m.contrato) { g.strokeStyle = '#7db2ff'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.arc(0, 0, 13, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 1.2; }
    if (m.glitch) { g.strokeStyle = '#0b0d1c'; g.fillStyle = '#ff7a6b'; g.beginPath(); g.moveTo(11, -16); g.lineTo(5, -7); g.lineTo(9, -7); g.lineTo(7, 0); g.lineTo(15, -10); g.lineTo(11, -10); g.lineTo(14, -16); g.closePath(); g.fill(); g.stroke(); } if (m.colonia) { g.strokeStyle = '#0b0d1c'; g.fillStyle = '#c3a6ff'; g.beginPath(); g.arc(8, 6, 5, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); } if (m.posto) { g.strokeStyle = '#0b0d1c'; g.fillStyle = '#7df9ff'; g.beginPath(); g.rect(-13, -12, 8, 8); g.fill(); g.stroke(); } if (m.cubo) this.cubo(-9, 9, 5.5); if (m.isobank) { g.strokeStyle = '#0b0d1c'; g.fillStyle = '#ffd76a'; for (const d of [0, 1, 2]) { g.beginPath(); g.ellipse(12, 12 - d * 3.2, 5, 2.4, 0, 0, 7); g.fill(); g.stroke(); } } if (m.estelar) this.estelar(12, -11, 9); if (m.bernal) this.estacao(0, 0, 9, { casa: '#ffd76a', ancora: '#c3a6ff', nave: '#f4f6ff' }[m.bernal]); if (m.foguete) { g.strokeStyle = '#0b0d1c'; g.fillStyle = '#f4f6ff'; g.beginPath(); g.moveTo(10, -14); g.quadraticCurveTo(15, -8, 13, -1); g.lineTo(7, -1); g.quadraticCurveTo(5, -8, 10, -14); g.fill(); g.stroke(); } if (m.elevador) { g.strokeStyle = '#0b0d1c'; g.fillStyle = '#ffffff'; g.beginPath(); g.rect(5, 4, 9, 10); g.fill(); g.stroke(); g.fillStyle = '#0b0d1c'; g.beginPath(); g.moveTo(9.5, 5.5); g.lineTo(12, 8.5); g.lineTo(7, 8.5); g.moveTo(9.5, 12.8); g.lineTo(12, 9.8); g.lineTo(7, 9.8); g.fill(); } if (m.mira) { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.moveTo(-15, 0); g.lineTo(-8, 0); g.moveTo(15, 0); g.lineTo(8, 0); g.moveTo(0, -15); g.lineTo(0, -8); g.moveTo(0, 15); g.lineTo(0, 8); g.stroke(); }
    g.restore();
  }
  /** Uma Bernal: um anel com raios, visto de frente. */
  estacao(x, y, r, cor) { const g = this.g, risca = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); for (const a of [0, 1, 2]) { const s = Math.sin(a * Math.PI / 3) * r, k = Math.cos(a * Math.PI / 3) * r; g.moveTo(x - k, y - s); g.lineTo(x + k, y + s); } g.stroke(); }; risca('#0b0d1c', r * .62); risca(cor, r * .3); g.beginPath(); g.arc(x, y, r * .36, 0, 7); g.fillStyle = cor; g.fill(); g.strokeStyle = '#0b0d1c'; g.lineWidth = 1.2; g.stroke(); }
  /** A nave estelar: um casco comprido, com três anéis e o clarão do motor. */
  estelar(x, y, r) { const g = this.g; g.save(); g.translate(x, y); g.rotate(-Math.PI / 4); g.scale(r / 11, r / 11); g.strokeStyle = '#0b0d1c'; g.lineWidth = 1.2; g.fillStyle = '#ff4fa3'; g.beginPath(); g.moveTo(-6, -4); g.lineTo(-14, 0); g.lineTo(-6, 4); g.closePath(); g.fill(); g.fillStyle = '#ffd76a'; g.beginPath(); g.moveTo(-6, -2); g.lineTo(-11, 0); g.lineTo(-6, 2); g.closePath(); g.fill(); g.fillStyle = '#f4f6ff'; g.beginPath(); g.moveTo(-7, -2.6); g.lineTo(8, -2.6); g.lineTo(13, 0); g.lineTo(8, 2.6); g.lineTo(-7, 2.6); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = '#7df9ff'; g.lineWidth = 1.8; for (const p of [-3, 1, 5]) { g.beginPath(); g.ellipse(p, 0, 1.8, 6.5, 0, 0, 7); g.stroke(); } g.restore(); }
  /** O cubo do Freighter e das Mobile Factories. */
  cubo(x, y, r) { const g = this.g, f = (cor, ...p) => { g.fillStyle = cor; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(x + a * r, y + b * r) : g.moveTo(x + a * r, y + b * r)); g.closePath(); g.fill(); g.strokeStyle = '#0b0d1c'; g.lineWidth = 1.2; g.stroke(); }; f('#ffe2ae', [0, -1.15], [1, -.6], [0, 0], [-1, -.6]); f('#ffb13d', [-1, -.6], [0, 0], [0, 1.15], [-1, .6]); f('#c97a12', [1, -.6], [0, 0], [0, 1.15], [1, .6]); }
  /** Etiquetas ao lado dos espaços da rota: onde se gasta e onde se ganha. Cada uma procura um canto livre, para não cobrir as outras nem a nave. */
  etiquetas(S) {
    const g = this.g, postas = [], bate = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; if (S.nave) { const [x, y] = this.tela(S.nave.xy ?? this.pos[S.nave.no]); postas.push([x - 17, y - 17, x + 17, y + 17]); }
    for (const e of S.etiquetas) {
      const [x, y] = this.tela(this.pos[e.no]); if (x < -20 || y < -20 || x > this.l + 20 || y > this.a + 20) continue; g.font = `700 ${e.forte ? 17 : 13}px Alegreya Sans, sans-serif`; const w = g.measureText(e.t).width + (e.forte ? 18 : 10), h = e.forte ? 28 : 18, r = (e.forte ? 20 : 7) + Math.min(14, 30 * this.cam.s);
      const caixa = ([a, b]) => { const cx = Math.max(w / 2 + 3, Math.min(this.l - w / 2 - 3, x + a * (r + w / 2))), cy = Math.max(h / 2 + 3, Math.min(this.a - h / 2 - 3, y + b * (r + h / 2))); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; }, op = (e.forte ? [[0, -1], [0, 1], [1, 0], [-1, 0]] : [[1, 0], [-1, 0], [0, -1], [0, 1], [.8, -.9], [-.8, -.9], [.8, .9], [-.8, .9], [1.5, 0], [-1.5, 0], [0, -2.2], [0, 2.2]]).map(caixa), c = op.find(q => !postas.some(p => bate(p, q))) ?? op[0]; postas.push(c);
      const cor = { gasta: '#ffb13d', ganha: '#6dffb0', perigo: '#ff7a6b' }[e.k] ?? '#eef0ff', mx = (c[0] + c[2]) / 2, my = (c[1] + c[3]) / 2; g.lineWidth = e.forte ? 3 : 2; g.strokeStyle = cor; g.beginPath(); g.moveTo(x, y); g.lineTo(mx, my); g.stroke(); g.fillStyle = cor; g.strokeStyle = '#0b0d1c'; g.beginPath(); g.roundRect(c[0], c[1], w, h, 6); g.fill(); g.stroke(); g.fillStyle = '#14102a'; g.fillText(e.t, mx, my + 1);
    }
  }
  /** O lugar achado pela busca: dois anéis grandes e o nome, para achar mesmo com o mapa todo na tela. */
  foco(no, r) {
    const g = this.g, [x, y] = this.tela(this.pos[no]), R = Math.max(22, r + 6); for (const [q, l, cor] of [[R, 8, 'rgba(8,9,28,.9)'], [R + 8, 6, 'rgba(8,9,28,.9)'], [R, 4, '#ffe14d'], [R + 8, 2, '#ffe14d']]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.lineWidth = l; g.strokeStyle = cor; g.stroke(); }
    g.font = '700 15px Alegreya Sans, sans-serif'; const t = this.M.nome(no), w = g.measureText(t).width + 16, tx = Math.max(w / 2 + 4, Math.min(this.l - w / 2 - 4, x)), ty = y + R + 26 < this.a - 14 ? y + R + 26 : y - R - 26; g.fillStyle = '#ffe14d'; g.beginPath(); g.roundRect(tx - w / 2, ty - 12, w, 24, 7); g.fill(); g.fillStyle = '#1a1430'; g.fillText(t, tx, ty + 1);
  }
  bandeira(no) { const g = this.g, [x, y] = this.tela(this.pos[no]); g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y - 34); g.lineTo(x + 20, y - 27); g.lineTo(x, y - 20); g.lineWidth = 2; g.strokeStyle = '#0b0d1c'; g.fillStyle = '#ff4fa3'; g.fill(); g.stroke(); }
  nave({ no, tipo, xy }) {
    const g = this.g, [x, y] = this.tela(xy ?? this.pos[no]), r = Math.max(15, Math.min(26, 60 * this.cam.s)); g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = 'rgba(12,16,44,.92)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#7df9ff'; g.stroke(); g.scale(r / 16, r / 16);
    if (tipo === 'sail') { g.fillStyle = '#ffd76a'; g.beginPath(); g.moveTo(0, -11); g.lineTo(9, 0); g.lineTo(0, 11); g.lineTo(-9, 0); g.fill(); g.strokeStyle = '#8a5a10'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 11); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); }
    else if (tipo === 'cubo') { this.cubo(0, 0, 8); }
    else if (tipo === 'estelar') { this.estelar(0, 0, 11); }
    else if (tipo === 'bernal') { this.estacao(0, 0, 9, '#f4f6ff'); }
    else { g.fillStyle = '#f4f6ff'; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(6, -5, 4, 6); g.lineTo(-4, 6); g.quadraticCurveTo(-6, -5, 0, -12); g.fill(); g.fillStyle = '#ff4fa3'; g.beginPath(); g.moveTo(4, 1); g.lineTo(8, 8); g.lineTo(4, 6); g.moveTo(-4, 1); g.lineTo(-8, 8); g.lineTo(-4, 6); g.fill(); g.fillStyle = '#ffb13d'; g.beginPath(); g.moveTo(-3, 7); g.lineTo(0, 13); g.lineTo(3, 7); g.fill(); g.fillStyle = '#35b6ff'; g.beginPath(); g.arc(0, -3, 2, 0, 7); g.fill(); }
    g.restore();
  }
}
