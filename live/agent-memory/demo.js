// "Tell it that something changed": the change rules and the date reader of Agent-Memory-RAG, live; the model's answers are recordings.
import { day, period, replaces } from './logic.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { old, now } = form.elements, SAID = [day('2026-09-01'), day('2026-12-25')], asked = $('[name=asked]');
const TRY = [['More followers', 'I just reached 500 followers last week!', 'I’m now at 600 followers.'], ['Two sales', 'I sold 20 plants at the market.', 'I sold 12 bunches of herbs at the market.'], ['A new home', 'My friend Rachel moved to Chicago.', 'My friend Rachel moved back to the suburbs again.'], ['Yoga more often', 'I’ve been doing yoga twice a week.', 'Since early December I do yoga three times a week.'], ['What it misses', 'I love Sweet Baby Ray’s on my ribs.', 'Kansas City Masterpiece is my favourite sauce.']];
chips(TRY.map(([label, a, b]) => [label, [a, b]]), (pair) => set(...pair));

const show = (d) => new Date(d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), plain = (t) => t.replaceAll('’', "'");
// "3" and "a week" read as "3 times a week", "2" and "hour a day" as "2 hours a day"
function amount(n, unit) {
  if (unit === '$') return `$${n}`;
  if (unit === '' || unit === 'clock' || unit === 'score') return n;
  if (unit.startsWith('a ')) return `${n} times ${unit}`;
  const [thing, ...rest] = unit.split(' ');
  return [n, n === '1' ? thing : `${thing}s`, ...rest].join(' ');
}
function set(a, b) { old.value = a; now.value = b; draw(); }
function draw() {
  const texts = [plain(old.value), plain(now.value)], { replaced, pairs, names } = replaces(texts[1], texts[0]), both = texts.every((t) => t.trim());
  $('.notes').replaceChildren(...[old, now].map((box, i) => {
    const about = period(texts[i], SAID[i]), gone = !i && both && replaced;
    const when = about ? `Talks about ${show(about[0])}${about[0] === about[1] ? '' : ` to ${show(about[1])}`}` : `Said on ${show(SAID[i])}`;
    return el('li', gone ? 'is-gone' : '', el('b', '', box.value || 'Nothing yet'), el('small', '', when), el('span', 'tag', gone ? 'no longer true' : 'true'));
  }));
  says.textContent = !both ? 'Write both notes.' : replaced ? 'The old note is struck out.' : 'Both notes stay.';
  let why = '';
  if (both && pairs.length) why = replaced ? `Same thing, other number: ${amount(pairs[0][0], pairs[0][2])} became ${amount(pairs[0][1], pairs[0][2])}.` : 'The same number still holds.';
  else if (both) why = replaced ? 'A word of change, and the names are no longer the same.' : 'No count of the same thing and no word of change, so nothing is replaced.';
  $('.notes__why').textContent = why;
}
form.addEventListener('input', draw);

data.forEach((r, i) => asked.append(new Option(r.q, i)));
const WAYS = ['Search in all old messages', 'Memory of facts', 'Memory of facts, dates count'], WORD = { right: 'right', wrong: 'wrong', 'not known': 'says it does not know', invented: 'invented' }, MARK = { right: '1', wrong: 'no' };
function answers() {
  const r = data[asked.value], said = ([verdict, text]) => { const e = el('span', '', text || 'I do not know', el('span', 'sr', ` (${WORD[verdict]})`)); e.dataset.found = MARK[verdict] ?? '0'; return e; };
  $('.hunt').replaceChildren(el('li', '', el('b', '', 'Right answer'), r.expected), ...WAYS.map((w, i) => el('li', '', el('b', '', w), el('span', 'hunt__pages', ...r.ways[i].map(said)))));
}
asked.addEventListener('change', answers);
answers();
set(TRY[0][1], TRY[0][2]);
ready(() => steps(TRY.map(([, a, b]) => [() => set(a, b), 3400])));
