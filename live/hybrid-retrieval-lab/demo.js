// "Is the better search really better?": recorded scores of 1,331 test questions, and a bootstrap that runs here.
import { dice, mean, range, redraw } from './logic.js';
import { $, calm, chips, fit, form, load, meter, radios, ready, says, shape, steps } from '../../js/demo.js';

const data = await load(import.meta.url), svg = $('.chart'), ROUNDS = 2000;
const NAMES = { bm25: 'Words only', minilm: 'Meaning, small model', bge: 'Meaning, better model', hybrid: 'Words and meaning, fused', hybrid_tuned: 'The same, meaning counts more', hybrid_rerank: 'Fused, then a re-ranker' };
const SETS = { fiqa: ['Money', 'FiQA'], nfcorpus: ['Food and health', 'NFCorpus'], scifact: ['Science claims', 'SciFact'], codes: ['Exact codes', 'such as ' + data.sets.codes.example] };
for (const s of ['a', 'b']) for (const [k, v] of Object.entries(NAMES)) form.elements[s].append(new Option(v, k));
radios('set', Object.entries(SETS).map(([k, [t, x]]) => [k, t, x]), $('.people'), 'fiqa');
const TRY = [['Fused against words only', 'hybrid', 'bm25', 'fiqa'], ['Does the re-ranker pay?', 'hybrid_rerank', 'hybrid', 'fiqa'], ['A better model', 'bge', 'minilm', 'fiqa'], ['The same, only 30 questions', 'bge', 'minilm', 'fiqa', 30], ['Looking up an exact code', 'bge', 'bm25', 'codes']];
chips(TRY.map(([label, ...rest]) => [label, rest]), (r) => set(...r));
const size = fit(svg, (w) => Math.max(200, Math.min(290, w * 0.4)), () => paint());
let job = 0, state;

function set(a, b, name, n) { form.elements.a.value = a; form.elements.b.value = b; form.elements.set.value = name; form.elements.n.max = data.sets[name].scores.bm25.length; form.elements.n.value = n ?? 1e4; draw(); }
function draw() {
  const { a, b, n } = form.elements, name = form.elements.set.value, S = data.sets[name], total = S.scores.bm25.length;
  n.max = total; form.querySelector('output').textContent = `${n.value} of ${total}`;
  // a fixed shuffle, so that fewer questions are always the same few
  const roll = dice(7), order = [...Array(total).keys()]; for (let i = total - 1; i; i--) { const j = (roll() * (i + 1)) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  const take = order.slice(0, +n.value), A = take.map((i) => S.scores[a.value][i]), B = take.map((i) => S.scores[b.value][i]), gains = A.map((v, i) => v - B[i]), gain = mean(gains), spread = Math.sqrt(mean(gains.map((g) => (g - gain) ** 2)) / gains.length);
  state = { gain, means: [], reach: Math.min(1, Math.max(Math.abs(gain) + 3.6 * spread, 0.01)), codes: name === 'codes', same: a.value === b.value, a: a.value, b: b.value };
  const show = (v) => (state.codes ? `${Math.round(v * total)} of ${total}` : v.toFixed(3));
  for (const [sel, key, v] of [['.qa', a.value, mean(A)], ['.qb', b.value, mean(B)]]) { $(`${sel} span`).textContent = NAMES[key]; meter(sel, v, 1, state.codes && +n.value < total ? `${Math.round(v * 100)}%` : show(v)); }
  const ms = S.ms, t = (k) => (ms[k] < 1 ? ms[k].toFixed(1) : Math.round(ms[k]).toLocaleString('en-GB')) + ' ms';
  $('.time').textContent = ms ? `Time per question: ${t(a.value)} for A, ${t(b.value)} for B.` : 'Here only one thing counts: is the document with the code among the first ten?';
  $('figcaption').textContent = state.codes ? 'The codes are trial numbers, tax forms and product numbers taken from the three benchmarks.' : `Score: nDCG at 10, where 1 means that all right documents stand on top. Benchmark ${SETS[name][1]}, ${S.documents.toLocaleString('en-GB')} documents. Times were measured on ${data.machine}.`;
  const id = ++job, again = dice(1);
  const more = () => { if (id !== job) return; for (let k = 0; k < (calm ? ROUNDS : 25 + state.means.length / 12) && state.means.length < ROUNDS; k++) state.means.push(redraw(gains, again)); paint(); if (state.means.length < ROUNDS) requestAnimationFrame(more); };
  more();
}
function paint() {
  if (!state) return;
  const { w: W, h: H } = size, { means, reach, gain, same } = state, B = 30, bins = 2 * Math.round(Math.min(W, 800) / 28) + 1, x = (v) => W / 2 + (v / reach) * (W / 2 - 4), count = new Array(bins).fill(0), wide = (W - 8) / bins;
  for (const m of means) { const i = Math.floor((x(m) - 4) / wide); if (i >= 0 && i < bins) count[i]++; }
  const top = Math.max(...count, 1), full = Math.max(top, 6), [low, high] = means.length > 40 ? range(means) : [gain, gain], sign = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(state.codes ? 2 : 3)}`;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.replaceChildren();
  svg.append(shape('rect', { x: x(low), width: Math.max(0, x(high) - x(low)), y: 26, height: H - B - 26, class: 'silent' }));
  count.forEach((c, i) => { const h = (c / full) * (H - B - 40), mid = ((4 + (i + 0.5) * wide - W / 2) / (W / 2 - 4)) * reach; if (c) svg.append(shape('rect', { x: 4 + i * wide + 1, width: wide - 2, y: H - B - h, height: h, rx: 3, class: mid > 0 ? 'win' : 'loss' })); });
  svg.append(shape('line', { x1: 0, x2: W, y1: H - B, y2: H - B, class: 'zero' }), shape('line', { x1: W / 2, x2: W / 2, y1: 22, y2: H - B, class: 'cursor' }), shape('text', { x: W / 2, y: H - 9, 'text-anchor': 'middle' }, 'no difference'), shape('text', { x: 4, y: H - 9 }, sign(-reach)), shape('text', { x: W - 4, y: H - 9, 'text-anchor': 'end' }, sign(reach)));
  if (means.length > 40 && !same) svg.append(shape('text', { x: Math.max(118, Math.min(W - 118, (x(low) + x(high)) / 2)), y: 18, 'text-anchor': 'middle' }, `95% between ${sign(low)} and ${sign(high)}`));
  says.textContent = same ? 'Twice the same search. Pick two different ones.' : means.length < ROUNDS ? `Drawing the questions again: ${means.length.toLocaleString('en-GB')} times.` : low > 0 ? 'A is really better. The gain holds in at least 95% of the redraws.' : high < 0 ? 'B is really better. The gain holds in at least 95% of the redraws.' : 'Not proven. The difference may be luck.';
}
form.addEventListener('input', draw);
set('hybrid', 'bm25', 'fiqa');
ready(() => steps(TRY.map(([, ...r]) => [() => set(...r), 4200])));
