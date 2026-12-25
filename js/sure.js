// "Knowing when to be silent": 201 recorded answers of Calibrated-Clinical-Evidence-RAG and a threshold the visitor moves.
const root = document.querySelector('#rag-sure'), $ = (sel) => root.querySelector(sel), form = $('form'), button = $('.try__start'), svg = $('.chart'), tip = $('.try__tip'), NS = 'http://www.w3.org/2000/svg';
const data = await (await fetch('demos/sure/data.json')).json();
const make = (name, attrs, text) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; };
const all = data.answers.map(([id, run, right, said, repeated]) => ({ question: data.questions[id], right, said, repeated }));
let W = 720, H = 330, spots = [];

function draw() {
  const signal = form.elements.signal.value, limit = +form.elements.limit.value / 100;
  form.querySelector('output').textContent = `${Math.round(limit * 100)}%`;
  const given = all.filter((a) => a[signal] >= limit - 1e-9), wrong = given.filter((a) => !a.right).length;
  $('.try__says').textContent = given.length ? `${wrong} of ${given.length} answers ${wrong === 1 ? 'is' : 'are'} wrong. ${data.asked - given.length} questions get silence.` : 'Never sure enough: every question gets silence.';
  $('.meter--answered').style.setProperty('--v', given.length / data.asked); $('.meter--wrong').style.setProperty('--v', given.length ? wrong / given.length : 0);
  $('.answered').textContent = `${Math.round((100 * given.length) / data.asked)}%`; $('.wrong').textContent = given.length ? `${Math.round((100 * wrong) / given.length)}%` : 'none';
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
  const b = svg.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * W, py = ((e.clientY - b.top) / b.height) * H, near = spots.map((s) => ({ s, d: Math.hypot(s.cx - px, s.cy - py) })).sort((p, q) => p.d - q.d)[0];
  tip.hidden = !near || near.d > 24; if (tip.hidden) return;
  tip.textContent = `${near.s.a.right ? 'Right' : 'Wrong'}: ${near.s.a.question}`; tip.style.setProperty('--x', `${(near.s.cx / W) * 100}%`); tip.dataset.side = near.s.cx > W / 2 ? 'left' : 'right';
});
svg.addEventListener('pointerleave', () => { tip.hidden = true; });

let run = 0;
function stop() { cancelAnimationFrame(run); run = 0; button.textContent = 'Start the demo'; }
const set = (signal, limit) => { form.elements.signal.value = signal; form.elements.limit.value = limit; draw(); };
export function play(toggle) {
  if (run) return toggle && stop();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set('repeated', 90);
  const began = performance.now(); button.textContent = 'Stop';
  // first the model's own number, then the answers that stay the same when asked again
  const step = (now) => { const t = (now - began) / 1000, half = t < 4.6 ? 'said' : 'repeated', u = Math.max(0, Math.min(1, ((t < 4.6 ? t : t - 4.6) - 0.6) / 3)); set(half, Math.round(90 * u)); if (t < 9) run = requestAnimationFrame(step); else stop(); };
  run = requestAnimationFrame(step);
}
form.addEventListener('input', () => { stop(); draw(); });
form.addEventListener('submit', (e) => e.preventDefault());
new ResizeObserver(() => { const w = Math.round(svg.parentElement.clientWidth); if (w && w !== W) { W = w; H = Math.round(Math.max(260, Math.min(340, w * 0.5))); draw(); } }).observe(svg.parentElement);
draw();
root.classList.add('is-ready');
