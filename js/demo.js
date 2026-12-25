// What every live demo shares: finding its parts, small element makers, chips, and a player for "Start the demo".
export const root = document.querySelector('.try'), $ = (sel) => root.querySelector(sel), form = $('form'), says = $('.try__says');
export const load = async (base, file = 'data.json') => (await fetch(new URL(file, base))).json();
export const el = (tag, cls, ...inside) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...inside.filter((x) => x != null)); return e; };
export const shape = (tag, attrs, text) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
export const pct = (part, whole) => (whole ? `${Math.round((100 * part) / whole)}%` : 'none');

export function chips(list, pick, box = $('.try__days')) {
  const all = list.map(([label, value]) => { const b = el('button', 'chip', label); b.type = 'button'; b.addEventListener('click', () => { stop(); pick(value); }); return b; });
  box.append(...all); return all;
}
export function radios(name, list, box, checked) {
  for (const [value, title, text] of list) { const i = el('input'); Object.assign(i, { type: 'radio', name, value, checked: value === checked }); box.append(el('label', '', i, el('b', '', title), text ? el('span', '', text) : null)); }
}
export const meter = (sel, part, whole, show) => { const li = $(sel); li.querySelector('.bar').style.setProperty('--v', whole ? part / whole : 0); li.querySelector('.value').textContent = show; };

// The player. A demo hands over its story; the visitor starts it, and any touch of the controls stops it.
const button = $('.try__start');
let running = 0, story = () => {};
export function stop() { running = 0; button.textContent = 'Start the demo'; root.removeAttribute('aria-busy'); }
const begin = () => { running = performance.now(); button.textContent = 'Stop'; root.setAttribute('aria-busy', 'true'); return running; };
// one thing after another: [[what to do, how long to stay], ...]
export function steps(list) { if (calm) return list.at(-1)[0](); const id = begin(); (async () => { for (const [act, stay] of list) { if (running !== id) return; act(); await new Promise((r) => setTimeout(r, stay)); } if (running === id) stop(); })(); }
// one movement: `act` gets the seconds since the start
export function glide(seconds, act) { if (calm) return act(seconds); const id = begin(), tick = (now) => { if (running !== id) return; const t = Math.max(0, now - id) / 1000; act(Math.min(t, seconds)); if (t < seconds) requestAnimationFrame(tick); else stop(); }; requestAnimationFrame(tick); }
// ready: the demo shows its first picture, and plays once by itself when most of it is on screen
export function ready(play) {
  story = play; root.classList.add('is-ready');
  button.addEventListener('click', () => (running ? stop() : story()));
  form.addEventListener('submit', (e) => e.preventDefault());
  for (const kind of ['input', 'pointerdown', 'keydown']) root.addEventListener(kind, (e) => { if (running && !button.contains(e.target)) stop(); }, true);
  if (calm) return;
  const seen = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { seen.disconnect(); setTimeout(() => running || story(), 700); } }, { rootMargin: '-35% 0px -35% 0px' });
  seen.observe(form); seen.observe($('figure'));
}
// a chart whose unit is one pixel, so its labels stay readable on a phone
export function fit(svg, height, redraw) {
  const size = { w: 720, h: height(720) };
  new ResizeObserver(() => { const w = Math.round(svg.parentElement.clientWidth); if (w && w !== size.w) { size.w = w; size.h = Math.round(height(w)); redraw(); } }).observe(svg.parentElement);
  return size;
}
