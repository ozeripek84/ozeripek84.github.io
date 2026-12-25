// "Who finds every page?": 150 recorded test questions of Graph-vs-Agentic-RAG. Counting happens here; searches and answers are recordings.
import { $, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const { titles, rows } = await load(import.meta.url), { hops } = form.elements, box = $('.squares'), SYSTEMS = ['Plain search', 'Knowledge graph', 'Agent', 'Agent with the graph'];
const all = (r, i) => !r.found[i].includes('0'), kind = (r) => { const [p, g, a] = [0, 1, 2].map((i) => all(r, i)); return p && g && a ? 'on' : p ? 'gone' : g || a ? 'won' : ''; };
const find = (start) => rows.find((r) => r.q.startsWith(start));
const TRY = [['Graph and agent win', find('What city was the author')], ['Only the graph', find('What group was the performer of Be the One')], ['Only the agent', find('Where do greyhound buses')], ['Plain search wins', find('When did the Governor of the city')]];
chips(TRY, (r) => { hops.value = 0; fill(); show(r); });

let list = rows, now;
const bars = SYSTEMS.map((s, i) => { const li = el('li', i === 2 ? 'mine' : '', el('span', '', s), el('span', 'value'), el('span', 'bar')); $('.shares').append(li); return li; });
function fill() {
  list = rows.filter((r) => hops.value === '0' || r.hops === +hops.value);
  box.replaceChildren(...list.map((r, i) => { const e = el('i', kind(r)); e.dataset.i = i; e.title = r.q; return e; }));
  $('.among').textContent = `Needed pages found, all ${list.length} questions here`;
  bars.forEach((li, i) => { const share = list.reduce((s, r) => s + [...r.found[i]].filter((x) => x === '1').length / r.hops, 0) / list.length; li.children[1].textContent = `${Math.round(100 * share)}%`; li.children[2].style.setProperty('--v', share); });
}
function show(r) {
  now = r; [...box.children].forEach((e, i) => e.classList.toggle('you', list[i] === r));
  says.textContent = r.q;
  $('.hunt__answer').replaceChildren('Right answer: ', el('b', '', r.answer));
  $('.hunt').replaceChildren(...SYSTEMS.map((s, i) => el('li', all(r, i) ? 'is-full' : '', el('b', '', s), el('small', '', many(r.calls[i], 'search', 'searches')),
    el('span', 'hunt__pages', ...r.needs.map((p, j) => { const e = el('span', '', titles[p]); e.dataset.found = r.found[i][j]; if (r.found[i][j] === '0') e.append(el('span', 'sr', ' (missed)')); return e; })),
    el('span', 'tag', r.exact[i] ? `answered right ${r.exact[i]} of 3 times` : 'never answered right'))));
}
box.addEventListener('click', (e) => { if (e.target.dataset.i != null) show(list[e.target.dataset.i]); });
for (const b of form.querySelectorAll('[data-do]')) b.addEventListener('click', () => show(list[(list.indexOf(now) + +b.dataset.do + list.length) % list.length]));
hops.addEventListener('change', () => { fill(); show(list.includes(now) ? now : list[0]); });
fill(); show(TRY[0][1]);
ready(() => { hops.value = 0; fill(); steps(TRY.map(([, r]) => [() => show(r), 3800])); });
