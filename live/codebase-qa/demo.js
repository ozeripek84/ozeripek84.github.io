// "Ask who calls a function": the index of Codebase-QA-RAG over Scrapy, searched in the browser. No model writes here.
import { open } from './logic.js';
import { $, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), code = open(data), { question } = form.elements, warn = $('.try__warn'), last = (n) => n.split('.').at(-1), MOST = 6;
const TRY = [['Who calls it?', 'Who calls _redirect_url?'], ['Where is it used?', 'Where is format_live_refs called?'], ['What does it do?', 'What does ScrapyPriorityQueue.peek return?'], ['A name that does not exist', 'What does RedisDupeFilter store?'], ['Asked in other words', 'Where is the password for the remote console checked?'], ['What it gets wrong', 'Where are small preview versions of downloaded pictures made?']];
chips(TRY, (q) => set(q));

const link = (p) => { const a = el('a', '', `${p.path}, lines ${p.start} to ${p.end}`); a.href = `${data.url}${p.path}#L${p.start}-L${p.end}`; return a; };
const right = (known, p) => known?.answers.includes(`${p.path}::${p.symbol}`);
function set(q) { question.value = q; draw(); }
function names(box, list, ask, none) {
  const shown = list.slice(0, MOST).map((n) => { const b = el('button', 'chip', n); b.type = 'button'; b.addEventListener('click', () => set(ask(n))); return el('li', '', b); });
  box.replaceChildren(...(shown.length ? shown : [el('li', '', none)]), ...(list.length > MOST ? [el('li', '', `and ${list.length - MOST} more`)] : []));
}
function draw() {
  const q = question.value.trim(), known = data.asked.find((a) => a.q === q), r = code.ask(q), top = r.hits[0], name = r.name ?? top?.symbol;
  warn.textContent = ''; $('.web').hidden = !name || !!r.unknown.length;
  if (!q) says.textContent = 'Ask something about the code.';
  else if (r.unknown.length) says.textContent = `Not found: ${r.unknown.join(', ')} does not occur anywhere in the code.`;
  else if (r.kind === 'callers') says.textContent = r.hits.length ? `${r.name} is called from ${many(r.hits.length, 'place')}${r.hits.length === 10 ? ' or more' : ''}.` : `Nothing in the code calls ${r.name}.`;
  else if (!top) says.textContent = 'Not found. The code uses none of these words.';
  else if (r.name && code.named(r.name).length) says.textContent = `${r.name} is in ${top.path}.`;
  else says.textContent = 'No function named, so this is a search by words. Best guess first.';
  if (known && r.hits.length && known.kind !== 'callers') { if (!known.answers.length) warn.textContent = 'All wrong: Scrapy has no such code. A made-up name can be caught, a made-up description cannot.'; else if (!r.hits.some((p) => right(known, p))) warn.textContent = 'All wrong. The right function uses other words than the question.'; }
  if (name) {
    $('.web__name').textContent = last(name);
    const own = code.named(name)[0] ?? top;
    names($('.web__in'), [...new Set(code.callers(name).map((p) => p.symbol))], (n) => (n === '<module>' ? q : `What does ${n} do?`), 'nothing in this code');
    names($('.web__out'), own ? code.callsOf(own).filter((n) => n !== last(name)) : [], (n) => `Who calls ${n}()?`, 'nothing of its own');
  }
  $('.found').textContent = !r.hits.length ? '' : r.kind === 'callers' ? 'The calling code' : 'Where to look';
  $('.given').replaceChildren(...r.hits.map((p) => el('li', right(known, p) ? 'is-source' : '', el('b', '', p.symbol || 'Top of the file'), link(p), right(known, p) ? el('span', 'tag', 'right answer') : null)));
}
form.addEventListener('input', draw);
set(TRY[0][1]);
ready(() => steps(TRY.map(([, q]) => [() => set(q), 3200])));
