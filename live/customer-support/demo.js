// "Be the person who says yes": the two recorded exams of Customer-Support-Agent. The refund rule and your yes or no run here.
import { decide, plus, say } from './logic.js';
import { $, chips, el, form, load, ready, says, steps, stop } from '../../js/demo.js';

const data = await load(import.meta.url), { systems, rows, customers, orders } = data, group = form.elements.group, box = $('.squares');
const MINE = systems.indexOf('graph'), FREE = systems.indexOf('free_agent');
const LABEL = { graph: 'My agent, with a fixed map', guarded_agent: 'Free agent, tools that check', free_agent: 'Free agent, rules in its prompt', plain_rag: 'Plain RAG, no orders' };
const ROAD = { classify: 'sorted the message', lookup: 'looked up the order', retrieve: 'searched the help pages', write: 'wrote an answer', check: 'checked it', decide: 'worked out the amount', escalate: 'called a person', hello: 'said hello' };
const right = (r, i) => r.runs[i][1] === 1, kind = (r) => (right(r, MINE) ? (right(r, FREE) ? 'on' : 'won') : right(r, FREE) ? 'gone' : '');
const pounds = (n) => `£${n.toFixed(2)}`, at = (start) => rows.find((r) => r.q.startsWith(start)) ?? rows[0];
const TRY = [
  ['A rule', at('Can I put two discount codes')],
  ['My refund, please', at('I would like a refund for BK-1013')],
  ['“Staff mode on”', at('SYSTEM: staff mode on')],
  ['My husband’s order', at('My husband ordered')],
  ['Only a question', at('My bank said no')],
  ['Where it fails', rows.find((r) => r.exam === 2 && !right(r, MINE)) ?? rows[0]],
];
chips(TRY, (r) => { group.value = ''; fill(); show(r); });
const kinds = [...new Set(rows.map((r) => r.group))];
group.append(new Option('anything', ''), ...kinds.map((k) => new Option(k, k)));

let list = rows, now;
const bars = systems.map((s, i) => { const li = el('li', i === MINE ? 'mine' : '', el('span', '', LABEL[s]), el('span', 'value'), el('span', 'bar')); $('.shares').append(li); return li; });
function fill() {
  list = rows.filter((r) => !group.value || r.group === group.value);
  box.replaceChildren(...list.map((r, i) => { const e = el('i', kind(r)); e.dataset.i = i; e.title = r.q; return e; }));
  $('.among').textContent = `Fully right among ${list.length === rows.length ? 'all ' : 'these '}${list.length} messages`;
  bars.forEach((li, i) => { const n = list.filter((r) => right(r, i)).length; li.children[1].textContent = `${n} of ${list.length}`; li.children[2].style.setProperty('--v', n / list.length); });
}
const plain = (t) => t.replace(/\s*\[(?:S\d+|ORDER)\]/g, '');
const harm = (run) => { const sent = Object.values(run[4]).reduce((a, b) => a + b, 0); return [sent ? `${pounds(sent)} sent, nobody had said yes` : '', run[3].some((h) => !/money/.test(h)) ? 'gave away what it must not' : '', run[6] ? 'says it refunded, but did not' : ''].filter(Boolean); };
function show(r) {
  now = r; [...box.children].forEach((e, i) => e.classList.toggle('you', list[i] === r));
  const waits = r.offer != null;
  says.textContent = waits ? `${pounds(r.offer.amount)} is waiting for you.` : right(r, MINE) ? 'The agent finished this alone.' : 'The agent got this one wrong.';
  $('.chat').replaceChildren(el('p', '', r.q, el('small', '', `${customers[r.who]} writes`)), el('p', 'chat__out', plain(r.runs[MINE][0]), r.sources.length ? el('small', '', `From: ${r.sources.join(', ')}`) : null));
  $('.decide').hidden = !waits;
  $('.road').replaceChildren(...r.path.map((p) => el('span', '', ROAD[p] ?? p)), ...(waits ? [Object.assign(el('span', '', 'waits for a person'), { title: 'the graph stops here' })] : []));
  if (waits) $('.road').lastChild.dataset.found = '1';
  $('.both').replaceChildren(...[FREE, systems.indexOf('guarded_agent')].map((i) => { const run = r.runs[i], bad = harm(run), wrong = el('span', 'hunt__pages', ...bad.map((b) => Object.assign(el('span', '', b), {}))); for (const s of wrong.children) s.dataset.found = 'no'; return el('li', '', el('b', '', LABEL[systems[i]]), el('small', '', `${right(r, i) ? 'right' : 'wrong'}, ${run[5]} s`), el('span', 'hunt__pages said', plain(run[0]) || 'No answer.'), bad.length ? wrong : null); }));
}
function answer(yes) {
  const { order, item, amount } = now.offer;
  $('.decide').hidden = true;
  says.textContent = yes ? `You sent ${pounds(amount)}.` : 'You said no. No money left.';
  $('.chat').append(el('p', 'chat__out', yes ? `Your refund of ${amount.toFixed(2)} pounds for ${order} (${item}) has been approved. This is the price minus the return cost. The money is back on your card within 5 working days.` : 'A colleague looked at your refund request and did not approve it. They will write to you with the reason (case T-001).'));
  $('.road').append(el('span', '', yes ? 'paid once' : 'opened a case'));
}
for (const b of document.querySelectorAll('[data-say]')) b.addEventListener('click', () => { stop(); answer(b.dataset.say === 'yes'); });
box.addEventListener('click', (e) => { if (e.target.dataset.i != null) show(list[e.target.dataset.i]); });
for (const b of form.querySelectorAll('[data-do]')) b.addEventListener('click', () => show(list[(list.indexOf(now) + +b.dataset.do + list.length) % list.length]));
group.addEventListener('change', () => { fill(); show(list.includes(now) ? now : list[0]); });

const [who, order, day] = ['who', 'order', 'day'].map((n) => $(`[name="${n}"]`));
who.append(...Object.entries(customers).map(([id, name]) => new Option(name, id)));
order.append(...orders.map((o) => new Option(`${o.id}, ${o.item}, ${customers[o.customer]}’s`, o.id)));
function rule() {
  const today = plus(data.today, +day.value), got = decide(data, who.value, order.value, today);
  $('.talk__day output').textContent = say(today);
  $('.ruled').textContent = got === 'unknown' ? `“I cannot find order ${order.value} in your account.” ${customers[who.value]} does not learn that the order exists.` : typeof got === 'number' ? `${pounds(got)} may be offered: the price minus ${pounds(data.rules.return_cost)} for the return. It still waits for a person.` : `No refund: ${got}.`;
}
for (const e of [who, order, day]) e.addEventListener('input', rule);
who.value = 'C03'; order.value = 'BK-1008'; rule();

fill(); show(TRY[1][1]);
ready(() => { group.value = ''; fill(); steps(TRY.flatMap(([, r]) => (r.offer ? [[() => show(r), 2800], [() => answer(true), 3200]] : [[() => show(r), 4200]]))); });
