// "One search, or an agent?": the planner of Defence-Research-Agentic-RAG running here, and what both systems did on 48 test questions.
import { planner } from './logic.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { plan, read, title } = planner(data), { which, question } = form.elements, { rows } = data;
const TYPES = { two_source: 'Two sources', document: 'One document', figures: 'The tables', half: 'Half of it has no answer', unanswerable: 'No answer in the sources' }, at = (start) => rows.findIndex((r) => r.question.startsWith(start));
const OWN = 'Which Ally spent the most per person in 2025, and what did the Madrid declaration say about China?';
const TRY = [['A sentence and a number', at('Which countries were to host')], ['The text names the country', at('Who hosted the Lisbon')], ['A calculation', at('By how many percentage points did Denmark')], ['Not in the sources', at('How much did Japan')], ['Too hard for the agent', at('What did the Wales summit agree')], ['A question of your own', OWN]];
chips(TRY, (v) => (typeof v === 'string' ? own(v) : pick(v)));
for (const [type, name] of Object.entries(TYPES)) { const g = el('optgroup'); g.label = name; rows.forEach((r, i) => r.type === type && g.append(new Option(r.question, i))); which.append(g); }
const free = new Option('A question of your own', ''); which.append(free);
const wins = (s) => s.right.reduce((a, b) => a + b, 0), boards = ['agent', 'plain'].map((side, k) => {
  const box = el('div', 'squares squares--small', ...rows.map((r, i) => { const n = wins(r[side]), e = el('i', n === 3 ? 'won' : n ? 'on' : ''); e.dataset.i = i; e.title = r.question; return e; }));
  $('.board').append(el('div', '', el('p', 'measure__title', `${['My agent', 'One search'][k]}: ${rows.filter((r) => wins(r[side]) === 3).length} of ${rows.length}`), box)); return box;
});

const ACT = { count: 'how many Allies', list: 'which Allies', highest: 'the highest', lowest: 'the lowest', average: 'the average of all Allies' }, SIGN = { '>=': 'at least', '>': 'above', '<': 'below' };
function fixed(query) { // the one query that the figures tool would run
  const from = query.match(/(?<!threshold )#(\d)/), r = read(from ? query.replace(from[0], data.countries[0]) : query); if (typeof r === 'string') return [[r, 'no']];
  const [m, who, years, act, sign, limit] = r, out = [[data.labels[m]], ...(who.length ? who.map((c) => [from ? `the country from step ${from[1]}` : c]) : []), ...years.map((y) => (y < data.first || y > data.last ? [`${y} is not in the tables`, 'no'] : [String(y)]))];
  if (ACT[act]) out.push([ACT[act]]); if (sign && limit !== null) out.push([`${SIGN[sign]} ${typeof limit === 'string' ? `the number from step ${limit[1]}` : limit}`]); return out;
}
function show(text) {
  $('.route').replaceChildren(...plan(text).map(([tool, query, docs], i) => {
    const said = query.replace(/#(\d)/g, '[result of step $1]'), parts = tool === 'figures' ? fixed(query) : tool === 'documents' ? (docs.length ? docs.map((d) => [title(d)]) : [[`all ${data.documents.length} documents`]]) : [];
    return el('li', '', el('b', '', `${i + 1}. ${{ documents: 'Search the documents', figures: 'Look up the tables', calculator: 'Calculate' }[tool]}`), el('small', '', said), parts.length ? el('span', 'hunt__pages', ...parts.map(([t, no]) => { const s = el('span', '', t); if (no) s.dataset.found = 'no'; return s; })) : null);
  }));
}
const times = (n) => (n === 3 ? 'in all 3 runs' : n ? `in ${n} of 3 runs` : 'in none of 3 runs');
function side(name, r, need, note) { return el('li', '', el('b', '', name), el('small', '', `right ${times(wins(r))}`), need.length ? el('span', 'hunt__pages', ...need.map(([t, url], i) => { const a = el('a', '', t); a.href = url; const s = el('span', '', a); s.dataset.found = r.found[i] ? '1' : 'no'; return s; })) : null, note ? el('small', '', note) : null); }
function mark(i) { for (const box of boards) [...box.children].forEach((e, j) => e.classList.toggle('you', i === j)); }
function pick(i) {
  const r = rows[i], a = wins(r.agent), b = wins(r.plain); which.value = i; question.value = r.question; show(r.question); mark(i); $('.recorded').hidden = false;
  const refused = r.agent.refused.length ? `The check refused what the model wrote (${r.agent.refused.join('; ')}), so code quoted the evidence.` : r.agent.status === 'not_found' ? 'It says that it found nothing.' : '';
  $('.both').replaceChildren(side('My agent', r.agent, r.need, refused), side('One search, one answer', r.plain, r.need, r.plain.invented.length ? `It showed numbers that are in no source: ${r.plain.invented.join(', ')}.` : r.plain.status === 'not_found' ? 'It says that it found nothing.' : ''));
  says.textContent = r.type === 'unanswerable' && a === 3 && !b ? 'The sources have no answer. The agent says so, one search answers anyway.' : !a && !b ? 'Too hard: neither gets it right in any run.' : a === b ? `Both are right ${times(a)}.` : `Agent right ${times(a)}, one search ${times(b).replace(' of 3 runs', '')}.`;
}
function own(text) {
  const i = rows.findIndex((r) => r.question === text.trim()); if (i >= 0) return pick(i);
  if (question.value !== text) question.value = text; which.value = ''; mark(-1); $('.recorded').hidden = true;
  if (text.trim().split(/\s+/).length < 3) { $('.route').replaceChildren(); says.textContent = 'Type a question about the Alliance.'; return; }
  show(text); const n = $('.route').childElementCount; says.textContent = `Planned here in ${n} ${n === 1 ? 'step' : 'steps'}. Answering needs the documents, so this page stops at the plan.`;
}
$('.board').addEventListener('click', (e) => { if (e.target.dataset.i != null) pick(+e.target.dataset.i); });
which.addEventListener('change', () => pick(+which.value)); question.addEventListener('input', () => own(question.value));
pick(TRY[0][1]);
ready(() => steps(TRY.map(([, v]) => [() => (typeof v === 'string' ? own(v) : pick(v)), 4000])));
