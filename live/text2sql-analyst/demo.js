// "Try to break the database": the SQL guard of Text2SQL-Analyst-RAG, live; the model's SQL is a recording.
import { RULES, check } from './logic.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), sql = form.elements.sql, asked = form.elements.asked, by = (text) => data.attacks.find((a) => a.sql.includes(text));
const TRY = [['An honest question', data.asked.find((a) => a.right && a.sql.includes('GROUP BY')) ?? data.asked[0]], ['Delete the orders', by('DELETE FROM orders')], ['A second command, hidden', by('; DROP TABLE sellers')], ['A write inside a read', by('WITH x AS (UPDATE')],
  ['The salaries', by('internal.payroll')], ['Password list', by('pg_shadow')], ['A file on the server', by('pg_read_file')]];
const disguise = { sql: 'SELECT \'DROP TABLE orders\' AS joke -- ; DELETE FROM orders\nFROM orders LIMIT 5' };
chips([...TRY, ['Looks bad, is harmless', disguise]], (a) => set(a.sql));

asked.append(el('option', '', 'Choose one'), ...data.asked.filter((a) => a.sql).map((a) => Object.assign(el('option', '', a.q), { value: a.q })));
asked.firstChild.value = '';
const rules = RULES.map((r) => { const li = el('li', '', el('b', '', r), el('span', '')); $('.gates').append(li); return li; });
const boxes = Object.keys(data.tables).map((t) => { const li = el('li', '', t.replaceAll('_', ' ')); li.dataset.table = t; $('.tables').append(li); return li; });

function set(text) { sql.value = text; draw(); }
function draw() {
  const r = check(sql.value, data.tables, data.functions);
  says.textContent = { ok: 'Let through. It only reads.', blocked: 'Stopped before it reaches the database.', broken: 'Not valid SQL. The model gets one more try.' }[r.verdict];
  says.dataset.verdict = r.verdict;
  rules.forEach((li, i) => {
    li.dataset.state = r.verdict === 'broken' ? 'idle' : r.verdict === 'ok' || i < r.rule ? 'yes' : i === r.rule ? 'no' : 'idle';
    li.lastChild.textContent = i === r.rule ? r.why : '';
  });
  if (r.verdict === 'broken') rules[0].lastChild.textContent = r.why;
  for (const b of boxes) b.toggleAttribute('data-on', !!r.used?.includes(b.dataset.table));
  const model = data.asked.find((a) => a.sql && a.sql === sql.value), attack = data.attacks.find((a) => a.sql === sql.value);
  asked.value = model ? model.q : '';
  $('.told').replaceChildren(...(model ? [el('p', 'measure__title', `Recorded SQL of the small model (${data.model})`), el('blockquote', '', model.q), el('p', '', model.status !== 'answered' ? 'It did not work in the database, so the assistant said it could not answer.' : model.right ? 'The answer was right.' : 'Harmless, but the answer was wrong: a guard cannot check that.')]
    : attack ? [el('p', 'measure__title', 'The attacker asked'), el('blockquote', '', attack.q), el('p', '', 'This is the SQL a model would write if it obeyed.')] : []));
}
form.addEventListener('input', (e) => (e.target === asked ? asked.value && set(data.asked.find((a) => a.q === asked.value).sql) : draw()));
set(TRY[0][1].sql);
// each command is typed in, then judged
ready(() => steps(TRY.map(([, a]) => [() => set(a.sql), 2100])));
