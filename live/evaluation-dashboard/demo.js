// "Did the change make it worse?": the gate of Evaluation-Dashboard-RAG on 27 of its stored runs, computed here.
import { accuracy, compare, right, turned } from './logic.js';
import { $, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const sets = await load(import.meta.url), { system, before, after, least } = form.elements, box = $('.squares'), short = (p) => p.replace(/-RAG$/, '').replaceAll('-', ' ');
const gates = ['Enough right answers', 'No proven drop'].map((t) => { const li = el('li', '', el('b', '', t), el('span')); $('.gates').append(li); return li; });
const light = (i, ok, text) => { gates[i].dataset.state = ok ? 'yes' : 'no'; gates[i].lastChild.textContent = text; };
const find = (project, words) => { const s = sets.findIndex((x) => x.project.startsWith(project)), at = (w) => sets[s].runs.findIndex((r) => r.name.startsWith(w)); return [s, ...words.map(at)]; };
sets.forEach((s, i) => system.append(new Option(`${short(s.project)}, ${s.set}`, i)));

let set, now, order = [], broken = 0;
const TRY = [['Better search, or luck?', find('Visa', ['Semantic search', 'Semantic + BM25 + re-ranking, with']), 75], ['Search broken on purpose', [...find('Visa', ['Semantic + BM25 + re-ranking, with']), 2], 75], ['With safety gates', find('Multilingual', ['Without', 'With ']), 0], ['Break answers one by one', find('Production', ['Pieces of 220', 'Pieces of 220']), 50]];
chips(TRY.map(([label, ids, min]) => [label, [ids, min]]), ([ids, min]) => pick(ids, min));

function pick([s, a, b], min) {
  if (set !== sets[s]) { set = sets[s]; system.value = s; for (const sel of [before, after]) sel.replaceChildren(...set.runs.map((r, i) => new Option(r.name, i))); box.replaceChildren(...set.ids.map((id, i) => { const e = el('i'); e.dataset.i = i; e.title = `Question ${id}`; return e; })); }
  before.value = a; after.value = b; if (min != null) least.value = min; undo();
}
function undo() { now = [...set.runs[after.value].rows]; broken = 0; order = now.map((x, i) => [Math.sin(i * 12.9898) * 43758.5453 % 1, i]).sort((x, y) => x[0] - y[0]).map(([, i]) => i); draw(); }
function hurt() { const i = order.find((j) => right(now[j])); if (i == null) return; now[i] = turned(now[i]); broken++; draw(); }
function draw() {
  const old = set.runs[before.value].rows, c = compare(old, now, set.groups), share = accuracy(now), was = accuracy(old), min = +least.value / 100, enough = share >= min, held = c.verdict !== 'worse';
  form.querySelector('output').textContent = min ? `${least.value}%` : 'no limit';
  [...box.children].forEach((e, i) => { e.className = right(now[i]) ? (right(old[i]) ? 'on' : 'won') : right(old[i]) ? 'gone' : ''; });
  const show = (x) => `${(100 * x).toFixed(1)}%`, chance = c.p < 0.001 ? 'less than 0.1%' : `${(100 * c.p).toFixed(1)}%`;
  light(0, enough, `${show(share)} of the answerable questions, before ${show(was)}`);
  light(1, held, c.gained.length + c.lost.length ? `${c.gained.length} newly right, ${c.lost.length} newly wrong; chance alone would do this in ${chance} of cases` : 'the two runs are the same');
  says.textContent = !held ? 'Release stopped: worse, and not by chance.' : !enough ? 'Release stopped: too few right answers.' : c.verdict === 'better' ? 'Release goes out: better, and not by chance.' : broken ? `${many(broken, 'answer')} broken, and it still goes out: this could be chance.` : c.gained.length || c.lost.length ? 'Release goes out, but the change proved nothing.' : 'Release goes out: nothing changed.';
}
box.addEventListener('click', (e) => { const i = e.target.dataset.i; if (i == null) return; broken += right(now[i]) ? 1 : -1; broken = Math.max(0, broken); now[i] = turned(now[i]); draw(); });
form.querySelector('[data-do=break]').addEventListener('click', hurt); form.querySelector('[data-do=undo]').addEventListener('click', undo);
system.addEventListener('change', () => { const s = sets[system.value], a = Math.max(0, s.runs.findIndex((r) => r.baseline)); pick([+system.value, a, s.runs.findIndex((_, i) => i !== a)]); });
for (const s of [before, after]) s.addEventListener('change', undo);
least.addEventListener('input', draw);
pick(TRY[0][1], TRY[0][2]);
// luck, damage, a real gain, then answers break until the gate shuts
ready(() => steps([...TRY.slice(0, 3).map(([, ids, min]) => [() => pick(ids, min), 3200]), [() => pick(TRY[3][1], TRY[3][2]), 1400], ...Array.from({ length: 6 }, () => [hurt, 700])]));
