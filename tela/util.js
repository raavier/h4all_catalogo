export const $ = s => document.querySelector(s);
export function el(t, p = {}, ...f) { const e = document.createElement(t); for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e[k] = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...f.flat(5).filter(x => x != null && x !== false && x !== '')); return e; }
export const poe = (e, ...f) => e.replaceChildren(...f.flat(5).filter(x => x != null && x !== false && x !== ''));
export const le = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export const guarda = (k, v) => localStorage.setItem(k, JSON.stringify(v));
/** Texto com **negrito**. */
export const rico = s => s.split(/(\*\*[^*]+\*\*)/).map(x => x.startsWith('**') ? el('b', {}, x.slice(2, -2)) : x);
export const par = s => el('p', {}, rico(s));
/** Janela que fecha no X, tocando fora ou com Esc. */
export function janela(titulo, ...f) {
  const d = $('#dlg'); poe(d, el('div', { class: 'dtopo' }, el('h2', {}, titulo), el('button', { class: 'x', 'aria-label': 'Fechar', onclick: () => d.close() }, '✕')), el('div', { class: 'dcorpo' }, f));
  if (!d.open) d.showModal(); d.querySelector('.dcorpo').scrollTop = 0; return d;
}
