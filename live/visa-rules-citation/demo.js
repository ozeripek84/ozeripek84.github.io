// "Change one digit": the citation check of Visa-Rules-Citation-RAG, live; the model's answers are recordings.
import { ground, index, passages, sentences, values } from './logic.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), all = passages(data), find = index(all), { question, answer } = form.elements, id = (i) => data.asked.find((a) => a.id === i), box = $('.law'), warn = $('.try__warn');
const TRY = [['A right answer', 'q01'], ['One digit changed', 'q01', '£47,700'], ['The Dutch way to write it', 'q34', '€4,357'], ['The model garbled a number', 'q40'], ['Not on these pages', 'q69'], ['What the check cannot see', 'q62']];
chips(TRY.map(([label, ...rest]) => [label, rest]), ([i, text]) => set(id(i), text));

function set(a, text = a.draft) { question.value = a.q; answer.value = text; draw(); }
function draw() {
  const known = data.asked.find((a) => a.q === question.value.trim()), hits = (known ? known.hits : find(question.value)).map((i) => all[i]), text = answer.value.trim();
  $('.whose').textContent = !known ? 'Your answer' : text === known.draft && text ? `Recorded answer of the small model` : text ? 'Answer, changed by you' : 'Answer';
  $('.found').textContent = known ? 'Paragraphs the project’s search found' : 'Paragraphs with the same words';
  // a draft may hold several sentences; each needs its own paragraph
  const parts = sentences(text).map((t) => ground(t, question.value, hits)), good = parts.filter((p) => p.best), seen = parts[0]?.seen ?? [], best = good[0]?.best;
  warn.textContent = ''; box.replaceChildren(); box.hidden = !best;
  if (!text) says.textContent = known?.reason === 'low_relevance' ? 'Not found in the documents. The search found nothing close, so the model was never asked.' : known ? 'Not found in the documents.' : 'No model runs on this page. Write an answer yourself and the check will judge it.';
  else if (/^not enough information/i.test(text)) says.textContent = 'Not found in the documents. The model said so itself.';
  else if (!best) { const gone = [...new Set(seen.flatMap((s) => s.missing))]; says.textContent = 'Stopped. The reader gets “Not found in the documents.”'; warn.textContent = gone.length ? `No single paragraph contains ${gone.join(' and ')}.` : 'No paragraph says this in similar words.'; }
  else { says.textContent = 'Let through, with its source.'; if (known && !known.right && text === known.draft) warn.textContent = known.covered ? 'Still wrong: the paragraph is real, but it answers another question.' : 'Still wrong: the paragraph is real, but these pages do not answer the question at all.'; }
  if (best) {
    const [title, url, day] = data.docs[best.passage.doc], cite = el('cite', '', el('a', '', title), `, saved on ${new Date(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`); cite.firstChild.href = url; box.append(cite);
    let rest = best.passage.text; const from = rest.indexOf(best.quotes[0]), start = from > 160 ? rest.lastIndexOf('\n', from - 1) + 1 : 0; rest = (start ? '… ' : '') + rest.slice(start);
    for (const q of best.quotes) { const i = rest.indexOf(q); if (i < 0) continue; box.append(rest.slice(0, i), el('mark', '', q)); rest = rest.slice(i + q.length); }
    box.append(rest.length > 160 ? `${rest.slice(0, rest.lastIndexOf(' ', 150))} …` : rest);
  }
  const numbers = [...values(text)];
  $('.given').replaceChildren(...hits.map((p, i) => {
    const s = seen[i], state = !text || !s ? '' : p === best?.passage ? 'the source' : s.missing.length ? `without ${s.missing.join(', ')}` : numbers.length ? 'has the number' : '';
    return el('li', p === best?.passage ? 'is-source' : '', el('b', '', p.heading.split(' > ').at(-1) || p.title), el('small', '', Object.assign(el('a', '', p.title), { href: data.docs[p.doc][1] })), state ? el('span', 'tag', state) : null);
  }), ...(hits.length ? [] : [el('li', '', 'Nothing. These pages use none of your words.')]));
}
form.addEventListener('input', (e) => { if (e.target === question) { const known = data.asked.find((a) => a.q === question.value.trim()); answer.value = known ? known.draft : ''; } draw(); });
set(id('q01'));
// the right answer, then the same one with a wrong digit, then what else can happen
ready(() => steps(TRY.map(([, i, text]) => [() => set(id(i), text), 3000])));
