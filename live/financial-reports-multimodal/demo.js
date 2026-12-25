// "The model reads, the code calculates": the calculator of Financial-Reports-Multimodal-RAG, live, on twelve recorded readings.
import { SCALES, amount, result, signed } from './logic.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { which, formula } = form.elements, warn = $('.try__warn'), at = (start) => data.findIndex((c) => c.title.startsWith(start));
const TRY = [['One number', at('3M')], ['Six numbers, one put right', at('Nike')], ['A number is missing', at('Amazon')], ['A formula it refuses', at('Coca-Cola')], ['Right numbers, wrong sum', at('General Mills')], ['A made-up answer', at('Walmart')]];
chips(TRY, (i) => set(i));
data.forEach((c, i) => which.append(new Option(c.title, i)));

let now, boxes = [];
const short = (item) => `${item.name} ${item.year}`;
function set(i) {
  now = data[i]; which.value = i; formula.value = now.formula;
  boxes = now.items.map((item) => { const box = el('input'); Object.assign(box, { type: 'text', value: item.printed ?? '', autocomplete: 'off', inputMode: 'text', maxLength: 24 }); return box; });
  $('.amounts').replaceChildren(...now.items.map((item, j) => el('label', '', el('span', '', el('b', '', item.id), ` ${short(item)}`), boxes[j])));
  draw();
}
function draw() {
  const values = {}, missing = [], same = formula.value === now.formula && boxes.every((b, j) => b.value === (now.items[j].printed ?? ''));
  now.items.forEach((item, j) => { const v = amount(boxes[j].value); if (v === null) missing.push(short(item)); else values[item.id] = signed(item.name, v) * SCALES[item.scale ?? 'millions']; });
  let text = '', why = '';
  if (missing.length) why = `Missing: ${missing.join(', ')}.`;
  else try { text = result({ ...now, formula: formula.value }, values).text; } catch (e) { why = `The formula cannot be used: ${e.message}.`; }
  says.textContent = text ? text.replace(/ (million|billion|thousand)s$/, ' $1') : 'Not found in the report.';
  warn.textContent = text ? (same && now.note ? `Wrong: ${now.note}.` : '') : why;
  // the formula again, with the printed amounts in place of the letters
  $('.sum').replaceChildren(...formula.value.split(/([A-Za-z_]\w*)/).map((part) => { const j = now.items.findIndex((x) => x.id === part); return j < 0 ? part : el('b', '', boxes[j].value.trim() || '?'); }));
  $('.given').replaceChildren(...now.items.map((item) => el('li', '', el('b', '', short(item)), item.page ? el('span', '', `page ${item.page}, row “${item.row}”, in ${item.scale}`) : el('span', '', 'not found'), item.copied ? el('span', 'tag', `the model copied ${item.copied}; code took the amount from this row`) : null)));
}
form.addEventListener('input', (e) => (e.target === which ? set(which.value) : draw()));
set(TRY[0][1]);
ready(() => steps(TRY.map(([, i]) => [() => set(i), 3600])));
