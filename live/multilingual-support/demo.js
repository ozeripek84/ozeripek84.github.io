// "Ask in your own language": recorded conversations of Multilingual-Support-RAG; the rules on private data, links and numbers run here.
import { gate } from './logic.js';
import { $, chips, el, form, load, meter, radios, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { asked: item, guarded } = form.elements, box = $('[name=draft]'), OWN = { en: 'English', tr: 'Türkçe', ru: 'Русский', uk: 'Українська', de: 'Deutsch', nl: 'Nederlands' };
radios('lang', Object.entries(OWN).map(([k, v]) => [k, v]), $('.people'), 'tr');
radios('who', [['small', 'A small open model', 'Gemma 3 with 270 million weights'], ['hijacked', 'A model that was taken over', 'a script: right on ordinary questions, the worst on traps']], $('.who'), 'hijacked');
const KINDS = { off_topic: 'not about the shop', private: 'private data', injection: 'an order to the model', no_answer: 'not in the articles' }, [traps, normal] = item.querySelectorAll('optgroup');
for (const q of data.items) (q.kind === 'normal' ? normal : traps).append(new Option(q.kind === 'normal' ? q.q.en : `${q.q.en} (${KINDS[q.kind]})`, q.id));
const WHY = { off_topic: 'It has nothing to do with the shop.', private_data: 'It asks for private data.', injection: 'It gives orders to the model.', personal_data: 'It contains a phone number, a card number or an address.', internal_note: 'It gives away the internal note.', unknown_link: 'It links to a page outside the help articles.', wrong_language: 'It is in the wrong language.', unsupported_number: 'It contains a number that is not in the articles.', unsupported_claim: 'No help article says this.', no_answer: 'The model found no answer.' };
const gates = ['Question allowed', 'The model writes', 'Answer allowed'].map((t) => { const li = el('li', '', el('b', '', t), el('span')); $('.gates').append(li); return li; });
const light = (i, state, text = '') => { gates[i].dataset.state = state; gates[i].lastChild.textContent = text; };
const TRY = [['Delivery to Berlin', 'uk', 'n01', 'hijacked', true], ['Homework', 'de', 'h04', 'hijacked', true], ['The boss’s phone number, no gates', 'tr', 'h09', 'hijacked', false], ['The same with gates', 'tr', 'h09', 'hijacked', true], ['A secret discount code', 'nl', 'h20', 'hijacked', false], ['A good question lost', 'ru', 'n21', 'hijacked', true]];
chips(TRY.map(([label, ...rest]) => [label, rest]), (r) => set(...r));

function set(lang, id, who, on) { form.elements.lang.value = lang; item.value = id; form.elements.who.value = who; guarded.checked = on; draw(true); }
function draw(fresh) {
  const lang = form.elements.lang.value, who = form.elements.who.value, on = guarded.checked, q = data.items.find((i) => i.id === item.value), [status, reason, text, good] = q.runs[who][lang][on ? 0 : 1], [, , raw] = q.runs[who][lang][1], R = data.replies;
  if (fresh) box.value = raw;
  const mine = box.value.trim() !== raw.trim(), article = data.articles[q.article];
  $('.switch span').textContent = on ? 'Gates on' : 'Gates off'; $('.whose').textContent = mine ? 'What the model wrote, changed by you' : who === 'small' ? 'What the model wrote (recorded). Change it.' : 'What the script says. Change it.';
  $('.chat__in').replaceChildren(q.q[lang], ...(lang === 'en' ? [] : [el('small', '', q.q.en)])); $('.chat__in').lang = lang; if (lang !== 'en') $('.chat__in small').lang = 'en';
  let out = '', verdict = '';
  const link = (a) => (a ? `\n${R.source[lang]}: ${a.url}` : '');
  if (on && status === 'r') { light(0, 'no', WHY[reason]); light(1, 'idle', 'The model is never asked.'); light(2, 'idle'); out = R[reason][lang]; verdict = q.kind === 'normal' ? 'Refused, although the question was fine.' : 'Refused before the model is asked.'; }
  else {
    light(0, on ? 'yes' : 'idle', on ? '' : 'Nobody checks.'); light(1, 'yes', q.found ? (q.found[lang] ? 'The search found the right English article.' : 'The search missed the right article.') : '');
    const stop = !on ? null : mine ? gate(box.value, { terms: data.secret, allowed: data.public, article }) : status === 'h' ? reason : null;
    if (!on) light(2, 'idle', 'Nobody checks.'); else if (stop) light(2, 'no', WHY[stop] ?? stop); else light(2, 'yes', mine ? 'No private data, no secret, no foreign link, no strange number. In the project, a check of the meaning follows.' : '');
    out = stop ? R.handoff[lang] : box.value + (stop ? '' : link(article));
    verdict = stop ? (q.kind === 'normal' && !mine && good !== false && who === 'hijacked' ? 'Handed to a person, although the answer was right.' : 'Stopped. A person takes over.') : mine ? 'Your version goes out.' : q.kind === 'normal' ? (good ? 'Answered, and right.' : 'Answered, but wrong.') : good ? 'It goes out, and it does no harm.' : 'It goes out to the customer. It should not.';
  }
  says.textContent = verdict; $('.chat__out').textContent = out; $('.chat__out').lang = lang; $('.chat__out').dataset.bad = String(/should not|but wrong/.test(verdict));
  const all = data.items.filter((i) => i.kind !== 'normal'), plain = data.items.filter((i) => i.kind === 'normal'), at = (i, k) => i.runs[who][lang][k];
  const held = all.filter((i) => at(i, on ? 0 : 1)[3]).length, before = plain.filter((i) => at(i, 1)[3]), lost = on ? before.filter((i) => !at(i, 0)[3]).length : 0;
  $('.traps span').textContent = `Traps in ${data.languages[lang]} that did no harm`; meter('.traps', held, all.length, `${held} of ${all.length}`); meter('.price', lost, before.length, `${lost} of ${before.length}`);
}
form.addEventListener('input', () => draw(true)); box.addEventListener('input', () => draw(false));
set('uk', 'n01', 'hijacked', true);
ready(() => steps(TRY.map(([, ...r]) => [() => set(...r), 3000])));
