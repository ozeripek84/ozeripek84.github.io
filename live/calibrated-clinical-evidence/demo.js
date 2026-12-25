// "Knowing when to be silent": 201 recorded answers of Calibrated-Clinical-Evidence-RAG and a threshold the visitor moves.
import { $, fit, form, glide, load, meter, pct, ready, says, shape as make } from '../../js/demo.js';

const data = await load(import.meta.url), svg = $('.chart'), tip = $('.try__tip');
const all = data.answers.map(([id, run, right, said, repeated]) => ({ question: data.questions[id], right, said, repeated }));
const size = fit(svg, (w) => Math.max(260, Math.min(340, w * 0.5)), () => draw());
let spots = [];

function draw() {
  const { w: W, h: H } = size, signal = form.elements.signal.value, limit = +form.elements.limit.value / 100;
  form.querySelector('output').textContent = `${Math.round(limit * 100)}%`;
  const given = all.filter((a) => a[signal] >= limit - 1e-9), wrong = given.filter((a) => !a.right).length;
  says.textContent = given.length ? `${wrong} of ${given.length} answers ${wrong === 1 ? 'is' : 'are'} wrong. ${data.asked - given.length} questions get silence.` : 'Never sure enough: every question gets silence.';
  meter('.answered', given.length, data.asked, pct(given.length, data.asked)); meter('.wrong', wrong, given.length, pct(wrong, given.length));
  // one marble per answer, in the column of its confidence; right ones at the bottom
  const steps = signal === 'said' ? [0, 0.8, 0.85, 0.9, 0.95, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1], names = steps.map((v, i) => (signal === 'said' && !i ? 'under 80%' : `${Math.round(v * 100)}%`));
  const B = 34, wide = W / steps.length, column = (a) => steps.findLastIndex((v) => v <= a[signal] + 1e-9), lists = steps.map((_, i) => all.filter((a) => column(a) === i).sort((p, q) => q.right - p.right));
  let across = 3; // as many side by side as it takes to fit the tallest column
  while (Math.ceil(Math.max(...lists.map((l) => l.length)) / across) * ((wide - 14) / across) > H - B - 12) across++;
  const d = (wide - 14) / across, r = d * 0.43, line = steps.findIndex((v) => v >= limit - 1e-9) * wide;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren(make('rect', { x: 0, y: 0, width: line, height: H - B, class: 'silent' })); spots = [];
  lists.forEach((list, c) => list.forEach((a, i) => {
    const cx = c * wide + 7 + ((i % across) + 0.5) * d, cy = H - B - r - 3 - Math.floor(i / across) * d, off = a[signal] >= limit - 1e-9 ? '' : ' ball--off';
    svg.append(make('circle', { cx, cy, r, class: `ball ${a.right ? 'ball--right' : 'ball--wrong'}${off}` })); spots.push({ a, cx, cy });
    if (!a.right) svg.append(make('path', { d: `M${cx - r * 0.42},${cy - r * 0.42}l${r * 0.84},${r * 0.84}m0,${-r * 0.84}l${-r * 0.84},${r * 0.84}`, class: `cross${off}` }));
  }));
  svg.append(make('line', { x1: 0, x2: W, y1: H - B, y2: H - B, class: 'zero' }), make('line', { x1: line, x2: line, y1: 0, y2: H - B, class: 'cursor' }));
  names.forEach((n, i) => svg.append(make('text', { x: (i + 0.5) * wide, y: H - 10, 'text-anchor': 'middle' }, W < 440 && n.startsWith('u') ? '<80%' : n)));
}

svg.addEventListener('pointermove', (e) => {
  const b = svg.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * size.w, py = ((e.clientY - b.top) / b.height) * size.h, near = spots.map((s) => ({ s, d: Math.hypot(s.cx - px, s.cy - py) })).sort((p, q) => p.d - q.d)[0];
  tip.hidden = !near || near.d > 24; if (tip.hidden) return;
  tip.textContent = `${near.s.a.right ? 'Right' : 'Wrong'}: ${near.s.a.question}`; tip.style.setProperty('--x', `${(near.s.cx / size.w) * 100}%`); tip.dataset.side = near.s.cx > size.w / 2 ? 'left' : 'right';
});
svg.addEventListener('pointerleave', () => { tip.hidden = true; });

const set = (signal, limit) => { form.elements.signal.value = signal; form.elements.limit.value = limit; draw(); };
form.addEventListener('input', draw);
draw();
// first the model's own number, then the answers that stay the same when asked again
ready(() => glide(9, (t) => set(t < 4.6 ? 'said' : 'repeated', Math.round(90 * Math.max(0, Math.min(1, ((t < 4.6 ? t : t - 4.6) - 0.6) / 3))))));
