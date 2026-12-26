// Thirty invented days of one bearing. The model says how warm it should be; the page draws the day the alarm rings.
import { invent, outside, watch } from './model.js';
import { $, chips, fit, form, glide, load, many, ready, says, shape as make } from '../../js/demo.js';
import { turbine } from '../../js/shared.js';

const DAYS = 30, svg = $('.chart'), warn = $('.try__far'), tip = $('.try__tip'), model = await load(import.meta.url, 'model.json');
const size = fit(svg, (w) => Math.max(250, Math.min(380, w * 0.55)), () => draw());
const L = 46, R = 10, T = 14, B = 30, x = (day) => L + (day * (size.w - L - R)) / DAYS;
const units = { drift: (v) => (v ? `${v} °C a day` : 'none'), from: (v) => `day ${v}`, wind: (v) => `${v} m/s`, outside: (v) => `${v} °C` };
let set, line, alarm, odd, shown = DAYS, y;

// the mean of the last 24 hours, for every hour
const daily = (list) => { let sum = 0; return list.map((v, i) => { sum += v - (i >= model.window ? list[i - model.window] : 0); return sum / Math.min(i + 1, model.window); }); };

function run() {
  set = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, +v]));
  for (const k in units) form.elements[k].parentElement.querySelector('output').textContent = units[k](set[k]);
  const hours = invent(model, { days: DAYS, ...set }), seen = watch(model, hours);
  const real = daily(hours.map((h) => h.measured)), should = daily(seen.hours.map((h) => h.expected)), reach = model.limit * model.size;
  line = real.map((v, i) => ({ real: v, should: should[i], low: should[i] + model.middle - reach, high: should[i] + model.middle + reach }));
  alarm = seen.alarm; odd = hours.findIndex((h) => outside(model, h).includes('measured'));
}

function draw() {
  const { w: W, h: H } = size, end = Math.max(model.window, Math.round(shown * 24)), rang = alarm !== null && alarm <= end, now = line[end - 1];
  const low = Math.floor(Math.min(...line.map((p) => p.low)) / 20) * 20, high = Math.ceil(Math.max(...line.map((p) => Math.max(p.high, p.real))) / 20) * 20;
  y = (v) => T + ((high - v) * (H - T - B)) / (high - low);
  const path = (k, to = line.length) => { const out = []; for (let i = model.window - 1; i < to; i += 3) out.push(`${x((i + 1) / 24).toFixed(1)},${y(line[i][k]).toFixed(1)}`); return out; };
  svg.replaceChildren(); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  for (let v = low; v <= high; v += high - low > 120 ? 40 : 20) svg.append(make('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'rule' }), make('text', { x: L - 8, y: y(v) + 5, 'text-anchor': 'end' }, String(v).replace('-', '−')));
  for (const d of [1, 10, 20, 30]) svg.append(make('text', { x: x(d), y: H - 8, 'text-anchor': d === 30 ? 'end' : d > 1 ? 'middle' : 'start' }, `Day ${d}`));
  svg.append(make('path', { d: `M${path('high').join('L')}L${path('low').reverse().join('L')}Z`, class: 'band' }), make('path', { d: `M${path('should').join('L')}`, class: 'dash' }), make('path', { d: `M${path('real', end).join('L')}`, class: 'line' }));
  if (rang) {
    const at = x(alarm / 24), left = at > W * 0.6;
    svg.append(make('line', { x1: at, x2: at, y1: T, y2: H - B, class: 'ring' }), make('circle', { cx: at, cy: y(line[alarm - 1].real), r: 8, class: 'ball--wrong' }), make('text', { x: at + (left ? -10 : 10), y: H - B - 10, 'text-anchor': left ? 'end' : 'start', class: 'step__value' }, 'Alarm'));
  }
  svg.append(make('line', { class: 'cursor', y1: T, y2: H - B, visibility: 'hidden' }));
  Object.assign(turbine, { wind: set.wind, heat: Math.max(0, Math.min(1, (now.real - now.should) / 30)), alarm: rang, set: true });
  const day = Math.ceil(alarm / 24), late = Math.max(1, Math.round(alarm / 24 - set.from));
  says.textContent = rang ? (!set.drift || alarm / 24 < set.from ? `False alarm on day ${day}.` : `Alarm on day ${day}, ${many(late, 'day')} after the fault began.`)
    : shown < DAYS ? `Day ${Math.max(1, Math.floor(shown))}. No alarm.`
      : set.drift ? 'No alarm in 30 days. The bearing is getting hotter, and the model has not noticed.' : 'No alarm in 30 days, and nothing is wrong.';
  warn.textContent = odd >= 0 && odd < end ? 'The bearing gets hotter here than any the model has learned from.' : '';
}
const show = (days = DAYS) => { shown = days; draw(); };
const fill = (v) => { for (const k in v) form.elements[k].value = v[k]; run(); };

function point(e) {
  const box = svg.getBoundingClientRect(), day = Math.max(1, Math.min(DAYS, Math.round((((e.clientX - box.left) / box.width) * size.w - L) / ((size.w - L - R) / DAYS)))), p = line[day * 24 - 1], mark = svg.querySelector('.cursor');
  if (day > shown) return;
  mark.setAttribute('x1', x(day)); mark.setAttribute('x2', x(day)); mark.setAttribute('visibility', 'visible');
  tip.hidden = false; tip.textContent = `Day ${day}: ${Math.round(p.real)} °C, expected ${Math.round(p.should)} °C`;
  tip.style.setProperty('--x', `${(x(day) / size.w) * 100}%`); tip.dataset.side = day > 15 ? 'left' : 'right';
}

chips([['A fault that grows fast', { drift: 3, from: 8 }], ['A fault too slow to see', { drift: 0.6, from: 5 }], ['A healthy bearing', { drift: 0 }], ['Hot day, strong wind', { drift: 2, from: 8, wind: 12, outside: 32 }]], (v) => { fill(v); show(); });
form.addEventListener('input', () => { run(); show(); });
svg.addEventListener('pointermove', point); svg.addEventListener('pointerdown', point);
svg.addEventListener('pointerleave', () => { tip.hidden = true; svg.querySelector('.cursor').setAttribute('visibility', 'hidden'); });

// Thirty days pass in eight seconds: the bearing warms up, leaves the pale range, and the alarm rings.
const play = () => { fill({ drift: 2, from: 8, wind: 7, outside: 12 }); glide(8, (t) => show(1 + ((DAYS - 1) * t) / 8)); };
run(); show();
ready(play);
