// "Try a model": sliders on the left, the model's answer on the right. The model runs here, on the visitor's device.
import { predict, outside } from '../demos/power/model.js';
import { power } from './live.js';

const $ = (sel) => root.querySelector(sel), root = document.querySelector('#model-power'), NS = 'http://www.w3.org/2000/svg';
const form = $('form'), svg = $('.chart'), says = $('.try__says'), warn = $('.try__warn'), tip = $('.try__tip');
const model = await (await fetch('demos/power/model.json')).json();
const L = 46, R = 8, T = 12, B = 30, x = (h) => L + (h * (W - L - R)) / 23;
let W = 720, H = 380, rows = [], y;

const make = (name, attrs, text) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
const euro = (v) => `${Math.round(v)} €`.replace('-', '−'), clock = (h) => `${String(h).padStart(2, '0')}:00`;

function read() {
  const v = Object.fromEntries(new FormData(form)), kind = v.day;
  return { wind: +v.wind, solar: +v.solar, load: +v.load, price_yesterday: +v.price, price_week: +v.price, weekday: kind === 'sunday' ? 6 : kind === 'saturday' ? 5 : 2, holiday: 0, month: +v.month };
}

function draw() {
  const day = read();
  for (const i of form.querySelectorAll('input[type=range]')) i.parentElement.querySelector('output').textContent = `${i.value} ${i.dataset.unit}`;
  rows = predict(model, day);
  const all = rows.flat(), step = 50, low = Math.min(0, Math.floor(Math.min(...all) / step) * step), high = Math.max(150, Math.ceil(Math.max(...all) / step) * step);
  y = (p) => T + ((high - p) * (H - T - B)) / (high - low);
  const path = (k) => rows.map((r, h) => `${x(h).toFixed(1)},${y(r[k]).toFixed(1)}`);
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  for (let p = low; p <= high; p += high - low > 300 ? 100 : step) {
    svg.append(make('line', { x1: L, x2: W - R, y1: y(p), y2: y(p), class: p === 0 ? 'zero' : 'rule' }), make('text', { x: L - 8, y: y(p) + 5, 'text-anchor': 'end' }, String(p).replace('-', '−')));
  }
  for (const h of W < 440 ? [0, 12, 23] : [0, 6, 12, 18, 23]) svg.append(make('text', { x: x(h), y: H - 8, 'text-anchor': h === 23 ? 'end' : h ? 'middle' : 'start' }, clock(h)));
  svg.append(make('path', { d: `M${path(2).join('L')}L${path(0).reverse().join('L')}Z`, class: 'band' }), make('path', { d: `M${path(1).join('L')}`, class: 'line' }), make('line', { class: 'cursor', y1: T, y2: H - B, visibility: 'hidden' }));
  const mid = rows.map((r) => r[1]);
  Object.assign(power, { wind: day.wind, solar: day.solar, prices: power.prices.map((_, i) => (mid[3 * i] + mid[3 * i + 1] + mid[3 * i + 2]) / 3) });
  const min = mid.indexOf(Math.min(...mid)), max = mid.indexOf(Math.max(...mid));
  says.textContent = `Cheapest at ${clock(min)}, about ${euro(mid[min])}. Dearest at ${clock(max)}, about ${euro(mid[max])}.`;
  const odd = outside(model, day);
  warn.textContent = odd.length ? 'The model has never seen a day like this. Do not trust this answer.' : '';
}

function point(e) {
  const box = svg.getBoundingClientRect(), h = Math.max(0, Math.min(23, Math.round((((e.clientX - box.left) / box.width) * W - L) / ((W - L - R) / 23)))), [a, b, c] = rows[h], line = svg.querySelector('.cursor');
  line.setAttribute('x1', x(h)); line.setAttribute('x2', x(h)); line.setAttribute('visibility', 'visible');
  tip.hidden = false; tip.textContent = `${clock(h)}: ${euro(b)}, likely ${euro(a)} to ${euro(c)}`;
  tip.style.setProperty('--x', `${(x(h) / W) * 100}%`); tip.dataset.side = h > 11 ? 'left' : 'right';
}

for (const [name, [min, mid, max]] of Object.entries({ wind: model.limits.wind, solar: model.limits.solar, load: model.limits.load, price: model.limits.price_week })) {
  Object.assign(form.elements[name], { min: Math.floor(min), max: Math.ceil(max), value: Math.round(mid) });
}
form.addEventListener('input', () => { stop(); draw(); });

// "Start the model": the weather of a dark January day turns into a windy Sunday in May, and the price follows.
const from = { wind: 3, solar: 1, load: 63, price: 110 }, to = { wind: 35, solar: 14, load: 44, price: 70 }, button = $('.try__start');
let run = 0;
function stop() { cancelAnimationFrame(run); run = 0; button.textContent = 'Start the model'; }
export function play(toggle) {
  if (run) return toggle && stop();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { for (const k in to) form.elements[k].value = to[k]; form.elements.day.value = 'sunday'; form.elements.month.value = 5; return draw(); }
  const began = performance.now(), wait = 900, long = 5200;
  form.elements.day.value = 'weekday'; form.elements.month.value = 1; button.textContent = 'Stop';
  const step = (now) => {
    const u = Math.max(0, Math.min(1, (now - began - wait) / long)), k = u * u * (3 - 2 * u);
    for (const n in to) form.elements[n].value = from[n] + (to[n] - from[n]) * k;
    if (u > 0.5) { form.elements.day.value = 'sunday'; form.elements.month.value = 5; }
    draw();
    if (u < 1) run = requestAnimationFrame(step); else stop();
  };
  run = requestAnimationFrame(step);
}
form.addEventListener('submit', (e) => e.preventDefault());
for (const b of form.querySelectorAll('[data-set]')) b.addEventListener('click', () => { for (const [k, v] of Object.entries(JSON.parse(b.dataset.set))) form.elements[k].value = v; stop(); draw(); });
svg.addEventListener('pointermove', point); svg.addEventListener('pointerdown', point);
svg.addEventListener('pointerleave', () => { tip.hidden = true; svg.querySelector('.cursor').setAttribute('visibility', 'hidden'); });
// one unit is one pixel, so the labels stay readable on a phone
new ResizeObserver(() => { const w = Math.round(svg.parentElement.clientWidth); if (w && w !== W) { W = w; H = Math.round(Math.max(230, Math.min(380, w * 0.55))); draw(); } }).observe(svg.parentElement);
draw();
root.classList.add('is-ready');
