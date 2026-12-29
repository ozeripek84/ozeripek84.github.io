// "Cut the text yourself": the splitters of Then-and-Now-RAG run here; the scores and the two bots' answers are recordings.
import { $, chips, el, form, load, many, radios, ready, says, steps } from '../../js/demo.js';
import { broken, byHeading, fixed, recursive } from './logic.js';

const { texts, sizes, methods, asked, chat } = await load(import.meta.url), { size, text } = form.elements, box = $('.cuts');
const WAYS = { fixed: ['Old: count letters', 'Cuts after every so many letters', fixed], recursive: ['New: wait for an end', 'Section, paragraph, line, sentence, then word', recursive], heading: ['New: stay inside a section', 'Joins whole sentences, never across a heading', byHeading] };
radios('way', Object.entries(WAYS).map(([k, [title, line]]) => [k, title, line]), $('fieldset'), 'fixed');
chips(texts.map((t) => [t.name, t]), (t) => { text.value = t.text; draw(); });

const bars = sizes.map((s) => { const li = el('li', '', el('span', '', `${s.size.toLocaleString('en')} letters`), el('span', 'value', `${s.found} of ${asked}`), el('span', 'bar')); li.lastChild.style.setProperty('--v', s.found / asked); $('.shares').append(li); return li; });
function draw() {
  const way = form.elements.way.value, n = sizes[size.value].size, body = text.value, spans = WAYS[way][2](body, n).filter(([a, b]) => body.slice(a, b).trim());
  form.querySelector('output').textContent = `${n.toLocaleString('en')} letters`;
  let bad = 0;
  box.replaceChildren(...spans.map(([a, b]) => { const e = el('span', 'cut', body.slice(a, b).trim()); if (broken(body, b)) { bad++; e.classList.add('cut--bad'); e.append(el('span', 'sr', ' (cut in the middle of a sentence)')); } return e; }));
  says.textContent = spans.length ? `${many(spans.length, 'piece')}, ${bad ? `${bad} cut in the middle of a sentence` : 'none cut in the middle of a sentence'}` : 'Write or paste a text to cut.';
  $('.among').textContent = way === 'fixed' ? `Counting letters was scored at 600 letters only: ${methods.fixed} of ${asked}. Waiting for an end, with bge-m3:` : way === 'heading' ? `Staying inside a section was scored at 600 letters only: ${methods.heading} of ${asked}. Waiting for an end, with bge-m3:` : `Questions whose answer the search found, with bge-m3`;
  bars.forEach((li, i) => li.classList.toggle('mine', i === +size.value));
}
const set = (way, i) => { form.elements.way.value = way; size.value = i; draw(); };
form.addEventListener('input', draw);

const talk = chat.map((c) => [c.chip, c]);
const picks = chips(talk, (c) => tell(c), $('.talk__pick'));
function tell(c) {
  picks.forEach((b, i) => b.setAttribute('aria-pressed', chat[i] === c));
  $('.talk__q').textContent = c.en;
  $('.talk__a').replaceChildren(...[['Old bot', c.old], ['New bot', c.new]].map(([who, r]) => el('li', r.ok ? 'is-right' : r.silent ? 'is-silent' : '', el('b', '', who), el('span', 'tag', r.ok ? 'right' : r.silent ? 'did not know' : 'wrong'), el('span', 'talk__line', r.en), el('small', '', r.tr))));
}
text.value = texts[0].text; size.value = 1; draw(); tell(chat[1]);
ready(() => { text.value = texts[0].text; steps([[() => set('fixed', 0), 2600], [() => set('fixed', 1), 2600], [() => set('recursive', 1), 3400], [() => set('recursive', 2), 2600], [() => set('heading', 2), 3000]]); });
