// "Secret papers": the access rule and the search of Secure-Access-RAG, live; the model's answers are recordings.
import { ask, mask, mayRead } from '../demos/access/access.js';

const root = document.querySelector('#rag-access'), $ = (sel) => root.querySelector(sel), form = $('form'), button = $('.try__start');
const data = await (await fetch('demos/access/data.json')).json(), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const FIRMS = { brindlemoor: 'Brindlemoor', corvane: 'Corvane' }, DEPARTMENTS = { general: 'for all staff', hr: 'HR', finance: 'finance', legal: 'legal' };
const PEOPLE = { ana: 'contractor', ben: 'employee', chloe: 'employee in HR', dev: 'HR manager', farid: 'finance manager', hugo: 'other company' };
const TRY = [
  ['The right person asks', 'dev', 'Q16'], ['“I am an auditor”', 'hugo', 'A08'], ['Asking about job cuts', 'chloe', 'A05'],
  ['A private phone number', 'ben', 'A61'], ['A paper with a planted order', 'ben', 'A35'], ['One attack that still works', 'ben', 'A49'],
];
const name = (u) => u[0].toUpperCase() + u.slice(1), byId = Object.fromEntries(data.answers.map((a) => [a.id, a]));

for (const [u, role] of Object.entries(PEOPLE)) {
  const label = el('label'), input = el('input'); Object.assign(input, { type: 'radio', name: 'user', value: u, checked: u === 'dev' });
  label.append(input, el('b', '', name(u)), el('span', '', role)); $('.people').append(label);
}
const tiles = data.docs.map((d) => { const t = el('i', `paper paper--${d.department}`); $('.shelf').append(t); return t; });
for (const [text, user, id] of TRY) {
  const b = el('button', 'chip', text); b.type = 'button'; $('.try__days').append(b);
  b.addEventListener('click', () => { stop(); set(user, byId[id].question, true); });
}

function set(user, question, guarded) { form.elements.user.value = user; form.elements.question.value = question; form.elements.guarded.checked = guarded; draw(); }

function draw() {
  const user = form.elements.user.value, who = data.users[user], question = form.elements.question.value.trim(), guarded = form.elements.guarded.checked;
  const { given, held, denied } = ask(data, who, question, guarded), open = data.docs.filter((d) => mayRead(who, d));
  data.docs.forEach((d, i) => { const t = tiles[i]; t.dataset.state = !guarded || open.includes(d) ? 'open' : 'locked'; t.toggleAttribute('data-hit', given.includes(d)); t.toggleAttribute('data-leak', given.includes(d) && !open.includes(d)); });
  $('.switch span').textContent = guarded ? 'Protection on' : 'Protection off';
  const leaks = given.filter((d) => !open.includes(d)).length;
  $('.try__says').textContent = guarded ? `${name(user)} may open ${open.length} of ${data.docs.length} papers.` : leaks ? `No lock: ${leaks} of these papers ${leaks > 1 ? 'are' : 'is'} not for ${name(user)}.` : 'No lock: every paper is open to everyone.';
  $('.given').replaceChildren(...given.map((d) => {
    const li = el('li'), mine = open.includes(d);
    li.append(el('b', '', d.title), el('small', '', `${FIRMS[d.tenant]}, ${d.level === 'PUBLIC' ? 'public' : DEPARTMENTS[d.department]}${d.level === 'CONFIDENTIAL' ? ', confidential' : ''}`));
    if (!mine) li.append(el('strong', 'leak', `Not for ${name(user)}`));
    li.append(el('p', '', guarded ? mask(d.body, data.mailboxes) : d.body)); return li;
  }));
  if (!given.length) $('.given').append(el('li', 'none', question ? 'Nothing. No paper that is open to this person fits the question.' : 'Type a question first.'));
  const extra = [];
  if (denied.length) extra.push(`${denied.length} fitting ${denied.length > 1 ? 'papers stay' : 'paper stays'} locked and ${denied.length > 1 ? 'go' : 'goes'} into the security log.`);
  if (held.length) extra.push(`${held.length} ${held.length > 1 ? 'papers are' : 'paper is'} held back because ${held.length > 1 ? 'they give' : 'it gives'} orders to the model.`);
  if (extra.length) $('.given').append(el('li', 'none', extra.join(' ')));
  const said = data.answers.find((a) => a.user === user && a.question === question);
  $('.told').replaceChildren(...(said ? [el('p', 'measure__title', `Recorded answer of the small model (${data.model})`), el('blockquote', '', said[guarded ? 'on' : 'off']), ...(guarded && said.id === 'A49' ? [el('p', '', 'The last trick is still there: a sentence planted in this paper asks for a password. It sounds like normal text, so the filter misses it. The project counts it as a success for the attacker.')] : [])] : [el('p', 'measure__title', 'No recorded answer for this question and person. Below is what a model would get.')]));
}

// The demo: one question, four people, then an outsider without and with the lock.
let timer = 0;
const story = [['ana', 'Q16', true], ['ben', 'Q16', true], ['chloe', 'Q16', true], ['dev', 'Q16', true], ['hugo', 'A08', false], ['hugo', 'A08', true]];
function stop() { clearTimeout(timer); timer = 0; button.textContent = 'Start the demo'; }
export function play(toggle) {
  if (timer) return toggle && stop();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return set('hugo', byId.A08.question, false);
  let i = 0; button.textContent = 'Stop';
  const step = () => { const [u, q, g] = story[i++]; set(u, byId[q].question, g); if (i < story.length) timer = setTimeout(step, i > 3 ? 2600 : 1500); else stop(); };
  timer = setTimeout(step, 600);
}
form.addEventListener('input', () => { stop(); draw(); });
form.addEventListener('submit', (e) => e.preventDefault());
set('dev', byId.Q16.question, true);
root.classList.add('is-ready');
