// "Does the source really say that?": 170 recorded sentences of Company-Risk-Brief-RAG, with its number check running here.
import { missing } from './logic.js';
import { $, el, form, load, many, chips, ready, says, steps } from '../../js/demo.js';

const { links, rows } = await load(import.meta.url), { on, which, text } = form.elements, box = $('.squares'), card = $('.notes li');
const at = (company, words) => rows.findIndex((r) => r.company === company && r.text.includes(words)), PART = { changes: 'What changed in the risks', risks: 'Main risks', growth: 'Signs of growth', questions: 'Questions to ask' };
const gates = ['Its numbers are in the passage', 'The passage says it', 'The label'].map((t) => { const li = el('li', '', el('b', '', t), el('span')); $('.gates').append(li); return li; });
const light = (i, state, say) => { gates[i].dataset.state = state; gates[i].lastChild.textContent = say; };
const TRY = [['Backlog told as sales', at('nVent', 'Enclosures segment sales')], ['Got through', at('U.S. Steel', 'lower than in the fourth')], ['A good one thrown out', at('Linde', 'EBITDA increased to $12,585')], ['Change a number', at('Costco', '27 new'), (t) => t.replace('27', '29')]];
chips(TRY.map(([label, i, change]) => [label, [i, change]]), ([i, change]) => { on.checked = true; pick(i, change); });
for (const company of Object.keys(links)) { const g = el('optgroup'); g.label = company; rows.forEach((r, i) => r.company === company && g.append(new Option(`${r.good ? '' : 'Unsupported: '}${r.text.length > 90 ? `${r.text.slice(0, 88)}…` : r.text}`, i))); which.append(g); }
box.append(...rows.map((r, i) => { const e = el('i'); e.dataset.i = i; e.title = `${r.company}: ${r.text}${r.good ? '' : ` (unsupported: ${r.why})`}`; return e; }));

const stopped = (r) => on.checked && r.problem;
function count() {
  const n = { on: 0, gone: 0, won: 0, '': 0 };
  rows.forEach((r, i) => { const kind = stopped(r) ? (r.good ? '' : 'won') : r.good ? 'on' : 'gone'; n[kind]++; box.children[i].className = `${kind}${i === +which.value ? ' you' : ''}`; });
  for (const [k, sel] of [['on', '.queue__on'], ['won', '.squares__won'], ['', '.queue__off'], ['gone', '.squares__gone']]) $(`${sel} b`).textContent = n[k];
  return n;
}
function all(checked) { on.checked = checked; sentence(); const n = count(); says.textContent = checked ? `The check stops ${n.won} of ${n.won + n.gone} unsupported sentences, and ${n['']} good ones with them.` : `No check: ${n.gone} of ${rows.length} sentences reach the reader without support.`; }
function pick(i, change) { which.value = i; text.value = change ? change(rows[i].text) : rows[i].text; count(); says.textContent = sentence(); }
function sentence() {
  const r = rows[which.value], own = text.value.trim() !== r.text, lost = missing(text.value, r), byModel = r.problem && !r.problem.startsWith('number'), out = on.checked && (lost.length > 0 || (!own && !!r.problem)), all = lost.join(', '), are = lost.length === 1 ? 'is' : 'are';
  card.className = out ? 'is-gone' : '';
  card.replaceChildren(...[el('b', '', text.value), el('small', '', `${r.company}, under “${PART[r.part]}”${r.kind ? `, told as ${r.kind}` : ''}`), el('small', '', 'Cites ', ...[...new Set(r.sources.map(String))].flatMap((s, i) => { const [y, section] = s.split(','), a = el('a', '', `${section}, report of ${y}`); a.href = links[r.company][y]; return i ? [' and ', a] : [a]; })), el('span', 'tag', out ? 'left out of the brief' : 'in the brief'), r.good ? null : el('span', 'tag tag--bad', `${own ? 'unsupported as it was written' : 'unsupported'}: ${r.why}`)].filter(Boolean));
  $('.kind').textContent = r.good ? 'Change a number in it' : 'An unsupported sentence. Change a number in it';
  light(0, lost.length ? 'no' : 'yes', lost.length ? `${all} ${are} not there` : /\d/.test(text.value) ? 'checked here, just now' : 'it has none');
  if (own) light(1, 'idle', 'the small model has not read your version'); else if (lost.length) light(1, 'idle', 'not asked, the numbers already failed'); else light(1, byModel ? 'no' : 'yes', byModel ? 'the small checker model says no' : 'the small checker model says yes');
  if (own) light(2, 'idle', 'only for the sentence as it was written'); else light(2, r.good ? 'yes' : 'no', r.good ? `supported${r.heading ? '' : `, but “${r.kind}” is the wrong heading for it`}` : `not supported: ${r.why}`);
  if (!on.checked) return own || r.good ? 'No check: the sentence goes out as it is.' : `No check, and it goes out: ${r.why}.`;
  if (own) return lost.length ? `Stopped: ${all} ${are} not in the passage it cites.` : 'All numbers are in the passage. That alone does not make it true.';
  return out ? (r.good ? 'Thrown out, though its passage does say it.' : `Stopped, and rightly: ${r.why}.`) : r.good ? 'Kept: the passage says it.' : `Got through: ${r.why}.`;
}
box.addEventListener('click', (e) => { if (e.target.dataset.i != null) pick(+e.target.dataset.i); });
on.addEventListener('change', () => all(on.checked)); which.addEventListener('change', () => pick(+which.value)); text.addEventListener('input', () => { says.textContent = sentence(); });
form.querySelector('[data-do=undo]').addEventListener('click', () => pick(+which.value));
which.value = TRY[0][1]; text.value = rows[TRY[0][1]].text; all(true);
// no check, the check, what it caught, what it missed, what it cost, and a number changed by hand
ready(() => steps([[() => all(false), 3200], [() => all(true), 3400], ...TRY.slice(0, 3).map(([, i]) => [() => pick(i), 3600]), [() => pick(TRY[3][1]), 1600], [() => pick(TRY[3][1], TRY[3][2]), 3000]]));
