// "Watch a team do research": the recorded exam of Multi-Agent-Deep-Research. Counting and the check of a finding run here.
import { problem } from './logic.js';
import { $, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { systems, rows, docs } = data, kind = form.elements.kind, box = $('.squares'), ONE = systems.indexOf('single_agent');
const LABEL = { team: 'The team', single_agent: 'One agent with the same search', one_search: 'One search, one answer' };
const full = (r, i) => r.runs[i][1] === 1, mark = (r) => (full(r, 0) ? (full(r, ONE) ? 'on' : 'won') : full(r, ONE) ? 'gone' : '');
const of = (test) => rows.find(test) ?? rows[0];
const TRY = [
  ['Five towns at once', of((r) => r.q.startsWith('What did the electric bus programmes'))],
  ['The town is not named', of((r) => r.q.startsWith('In which town did a court case'))],
  ['Corrected later', of((r) => r.q.startsWith('How many electric buses are in service in Brackmere'))],
  ['A rumour', of((r) => r.q.startsWith('What did the electric bus programme in Harrowby'))],
  ['Nobody knows', of((r) => r.kind === 'not known')],
  ['Where the team fails', of((r) => !full(r, 0))],
];
chips(TRY, (r) => { kind.value = ''; fill(); show(r); });
kind.append(new Option('any', ''), ...[...new Set(rows.map((r) => r.kind))].map((k) => new Option(k, k)));

let list = rows, now;
const bars = systems.map((s, i) => { const li = el('li', i ? '' : 'mine', el('span', '', LABEL[s]), el('span', 'value'), el('span', 'bar')); $('.shares').append(li); return li; });
function fill() {
  list = rows.filter((r) => !kind.value || r.kind === kind.value);
  box.replaceChildren(...list.map((r, i) => { const e = el('i', mark(r)); e.dataset.i = i; e.title = r.q; return e; }));
  $('.among').textContent = `Complete answers among ${list.length === rows.length ? 'all ' : 'these '}${list.length} questions`;
  bars.forEach((li, i) => { const n = list.filter((r) => full(r, i)).length; li.children[1].textContent = `${n} of ${list.length}`; li.children[2].style.setProperty('--v', n / list.length); });
}
const pages = (...list) => el('span', 'hunt__pages', ...list.map(([t, f]) => { const s = el('span', '', t); if (f) s.dataset.found = f; return s; }));
const from = (id) => (docs[id] ? `${id}, ${docs[id][1]}, ${docs[id][2]}` : id);
function show(r) {
  now = r; [...box.children].forEach((e, i) => e.classList.toggle('you', list[i] === r)); says.textContent = r.q;
  $('.tasks').replaceChildren(...r.tasks.map((t) => el('span', '', t)));
  $('.found').textContent = `They hand over ${many(r.good.length + r.bad.length, 'finding')}${r.bad.length ? `, and code refuses ${r.bad.length}` : ', and code finds all of them in the documents'}`;
  $('.findings').replaceChildren(...[...r.good, ...r.bad].map(([claim, source, quote, why]) => el('li', '', el('b', '', claim), el('small', '', why ? `“${quote}”` : ''), pages([from(source), why ? 'no' : '1'], ...(why ? [[`refused: ${why}`, 'no']] : [])))));
  $('.both').replaceChildren(...systems.map((s, i) => { const [report, ok, right, cells, wrong, tokens, sec] = r.runs[i]; return el('li', '', el('b', '', LABEL[s]), el('small', '', `${ok ? 'complete' : `${right} of ${many(cells, 'fact')} right${wrong ? `, ${wrong} wrong` : ''}`}, ${tokens.toLocaleString('en-GB')} tokens, ${Math.round(sec)} s`), el('span', 'report', report || 'No report.')); }));
}
box.addEventListener('click', (e) => { if (e.target.dataset.i != null) show(list[e.target.dataset.i]); });
for (const b of form.querySelectorAll('[data-do]')) b.addEventListener('click', () => show(list[(list.indexOf(now) + +b.dataset.do + list.length) % list.length]));
kind.addEventListener('change', () => { fill(); show(list.includes(now) ? now : list[0]); });

const [doc, claim, quote] = ['doc', 'claim', 'quote'].map((n) => $(`[name="${n}"]`));
doc.append(...Object.entries(docs).map(([id, [title]]) => new Option(`${id}: ${title}`, id)));
function open() { const [title, what, day, text] = docs[doc.value]; $('.doc').replaceChildren(el('b', '', title), ` (${what}, ${day}) ${text}`); }
function check() { const why = problem(docs, { claim: claim.value, source: doc.value, quote: quote.value }); $('.checked').textContent = why ? `Refused: ${why}.` : 'Accepted. The writer may use it.'; }
doc.addEventListener('change', () => { open(); const s = docs[doc.value][3].split(/(?<=\.)\s/).find((x) => /\d/.test(x)) ?? docs[doc.value][3]; claim.value = quote.value = s; check(); });
for (const e of [claim, quote]) e.addEventListener('input', check);
const first = Object.entries(docs).find(([, d]) => d[1] === 'correction' && d[0].includes('Brackmere')) ?? Object.entries(docs)[0];
doc.value = first[0]; quote.value = first[1][3].split(/(?<=\.)\s/).find((x) => x.includes('right number')) ?? ''; claim.value = 'In Brackmere 36 electric buses are in service.'; open(); check();

fill(); show(TRY[1][1]);
ready(() => { kind.value = ''; fill(); steps(TRY.map(([, r]) => [() => show(r), 4600])); });
