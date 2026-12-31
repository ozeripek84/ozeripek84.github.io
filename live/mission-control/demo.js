// "Which door does a question take?": the recorded exam of Mission-Control-RAG. Counting and the graph run here; the answers are recordings.
import { graph } from './logic.js';
import { $, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { systems, rows, names } = data, net = graph(data), way = form.elements.way, box = $('.squares');
const PLAIN = systems.indexOf('naive RAG'), MINE = systems.indexOf('router');
const DOOR = { docs: 'Text search', sql: 'Tables (SQL)', graph: 'Graph', agent: 'Agent', direct: 'Just talk', stop: 'Stopped' }, TOOL = { search: 'searched', read_page: 'read a whole page', grep: 'looked for exact words', sql: 'asked the tables', graph: 'asked the graph', look: 'looked at a picture' };
const LABEL = { 'no RAG': 'No documents', 'naive RAG': 'Plain RAG, 2023 style', 'hybrid RAG': 'Hybrid search and reranker', 'agent only': 'Agent for everything', router: 'Router' };
const right = (r, i) => r.runs[i][1] === 1, kind = (r) => (right(r, MINE) ? (right(r, PLAIN) ? 'on' : 'won') : right(r, PLAIN) ? 'gone' : '');
const at = (start) => rows.find((r) => r.q.startsWith(start)) ?? rows[0];
const TRY = [
  ['One passage', at('How many steel legs')],
  ['Only the tables know', at('Which Pioneer Saturn instrument is the heaviest')],
  ['Second chance', at('At what distance does Pioneer pass')],
  ['Right page, wrong line', at('How long does Venus take')],
  ['Not in the papers', at('What were the names of the two bullfrogs')],
  ['Made up', at('What is the diameter in km of the moon Europa')],
];
chips(TRY, (r) => { way.value = ''; fill(); show(r); });

let list = rows, now;
const bars = systems.map((s, i) => { const li = el('li', i === MINE ? 'mine' : '', el('span', '', LABEL[s] ?? s), el('span', 'value'), el('span', 'bar')); $('.shares').append(li); return li; });
function fill() {
  list = rows.filter((r) => !way.value || r.way === way.value);
  box.replaceChildren(...list.map((r, i) => { const e = el('i', kind(r)); e.dataset.i = i; e.title = r.q; return e; }));
  $('.among').textContent = `Fully right answers among ${list.length === rows.length ? 'all ' : 'these '}${list.length} questions`;
  bars.forEach((li, i) => { const n = list.filter((r) => right(r, i)).length; li.children[1].textContent = `${n} of ${list.length}`; li.children[2].style.setProperty('--v', n / list.length); });
}
const place = (p) => { const [doc, n] = p.split('-'); return `${{ OFO: 'Frog satellite 1970', SAS: 'X-ray satellite 1970', TIROS: 'Weather satellite 1970', MARINER: 'Mariner 1973', PIONEER: 'Pioneer Saturn 1979' }[doc] ?? doc}, page ${n}`; };
const pages = (list, wanted) => el('span', 'hunt__pages', ...[...new Set(list)].map((p) => { const s = el('span', '', place(p)); s.dataset.found = wanted.includes(p) ? '1' : '0'; return s; }));
const trail = (tools) => tools.reduce((runs, t) => { const last = runs.at(-1); if (last?.[0] === t) last[1]++; else runs.push([t, 1]); return runs; }, []).map(([t, n]) => `${TOOL[t] ?? t}${n > 1 ? ` ${n} times` : ''}`).join(', then ');
function show(r) {
  now = r; [...box.children].forEach((e, i) => e.classList.toggle('you', list[i] === r)); says.textContent = r.q;
  const [, , seconds, path, , tools] = r.runs[MINE], stops = path.map((p, i) => el('li', '', el('b', '', i ? `Second chance: ${DOOR[p] ?? p}` : `The guard chose: ${DOOR[p] ?? p}`), p === 'agent' && tools.length ? el('small', '', trail(tools)) : null));
  $('.route').replaceChildren(...stops);
  $('.hunt__answer').replaceChildren('Right answer: ', el('b', '', r.gold));
  $('.both').replaceChildren(...systems.map((s, i) => { const [answer, , took, , cited] = r.runs[i]; return el('li', '', el('b', '', LABEL[s] ?? s), el('small', '', `${right(r, i) ? 'right' : r.runs[i][1] > 0 ? 'half right' : 'wrong'}, ${took} s`), el('span', 'hunt__pages said', answer), cited.length ? pages(cited, r.pages) : null); }));
}
box.addEventListener('click', (e) => { if (e.target.dataset.i != null) show(list[e.target.dataset.i]); });
for (const b of form.querySelectorAll('[data-do]')) b.addEventListener('click', () => show(list[(list.indexOf(now) + +b.dataset.do + list.length) % list.length]));
way.addEventListener('change', () => { fill(); show(list.includes(now) ? now : list[0]); });

const [from, to] = ['from', 'to'].map((n) => $(`[name="${n}"]`)), order = names.map((n, i) => [n, i]).filter(([, i]) => net.near[i].length).sort((a, b) => a[0].localeCompare(b[0]));
for (const s of [from, to]) s.append(...order.map(([n, i]) => new Option(n, i)));
function connect() {
  const a = +from.value, b = +to.value, both = net.shared(a, b), way_ = net.way(a, b), out = $('.linked');
  const line = (x, y) => { const [s, link, o, page] = net.links(x, y)[0]; return el('li', '', el('b', '', names[s]), el('small', '', link), el('b', '', names[o]), pages([page], [])); };
  out.textContent = a === b ? 'That is one and the same.' : !way_ ? 'Nothing connects these two.' : way_.length === 2 ? 'They are linked directly.' : both.length ? `They share ${both.slice(0, 4).map((n) => names[n]).join(', ')}${both.length > 4 ? ` and ${both.length - 4} more` : ''}.` : `The shortest way has ${many(way_.length - 1, 'link')}.`;
  $('.chain').replaceChildren(...(way_ ?? []).slice(1).map((n, i) => line(way_[i], n)));
}
from.addEventListener('change', connect); to.addEventListener('change', connect);
const pick = (n) => order.find(([x]) => x.includes(n))?.[1];
from.value = pick('Audouin Dollfus') ?? order[0][1]; to.value = pick('James A. Van Allen') ?? order[1][1]; connect();

fill(); show(TRY[0][1]);
ready(() => { way.value = ''; fill(); steps(TRY.map(([, r]) => [() => show(r), 4200])); });
