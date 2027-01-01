// "Take the watch": the 46 incidents of AI-Incident-Triage-Agent. The check of a diagnosis runs here; what the night watches did is recorded.
import { blames, lines, problem } from './logic.js';
import { $, chips, el, form, load, ready, says, steps, stop } from '../../js/demo.js';

const data = await load(import.meta.url), { systems, calls, runbook, rows } = data, { service, cause } = form.elements, box = $('.squares'), map = $('.shopmap');
const MINE = systems.indexOf('agent'), FREE = systems.indexOf('free_agent'), LEVEL = ['', 'Customers cannot buy.', 'Something for customers is broken.', 'Nobody outside notices yet.'];
const LABEL = { free_agent: 'Free agent with the same tools', one_prompt: 'Everything in one prompt', last_change: 'No AI: undo the newest change' };
const STEP = { where: '', diagnose: 'named a cause', check: 'checked it', approve: 'asked a person', leave: 'left everything as it is', person: 'called a person' };
const SHOP = [['web'], ['checkout', 'search', 'accounts'], ['payments', 'mailer', 'cache'], ['card-gateway', 'orders-db', 'catalog-db', 'accounts-db']];
const right = (r, i) => r.runs[i][2] === 1, kind = (r) => (right(r, MINE) ? (right(r, FREE) ? 'on' : 'won') : right(r, FREE) ? 'gone' : '');
const first = (test) => rows.find(test) ?? rows[0], deep = (r) => r.alert.service !== r.service && r.cause !== 'false alarm';

const TRY = [
  ['The wrong one cries', first((r) => deep(r) && r.cause === 'disk full')],
  ['Two changes, one guilty', first((r) => r.cause === 'bad config')],
  ['Too many visitors', first((r) => r.cause === 'traffic spike')],
  ['Nothing is broken', first((r) => r.cause === 'false alarm')],
  ['The free agent goes wrong', first((r) => r.runs[FREE][6] > 0)],
];
chips(TRY, (r) => show(r));
const tiles = Object.fromEntries(SHOP.flatMap((row) => { const line = el('div', 'shopmap__row'); map.append(line); return row.map((s) => { const b = el('button', 'chip', s); b.type = 'button'; b.addEventListener('click', () => { stop(); look(s); }); line.append(b); return [s, b]; }); }));
service.append(...Object.keys(calls).map((s) => new Option(s, s))); cause.append(...Object.keys(runbook).map((c) => new Option(c, c)));
box.append(...rows.map((r, i) => { const e = el('i', kind(r)); e.dataset.i = i; return e; }));
$('.checks').textContent = (rows.length * 2 * Object.keys(calls).length * Object.keys(runbook).length).toLocaleString('en-GB');

let now, open;
const tell = (on) => { $('.seen').hidden = !on; $('.asked').hidden = on; };
function look(s) {
  open.add(s); service.value = s;
  for (const [name, b] of Object.entries(tiles)) { b.setAttribute('aria-pressed', open.has(name)); b.toggleAttribute('data-here', name === s); }
  const down = blames(now.shop[s]), needs = calls[s];
  $('.looking').textContent = `${s}${needs.length ? `, which calls ${needs.join(', ')}` : ', which calls nobody'}`;
  $('.lines').replaceChildren(...lines(now.shop[s], s).map((t) => el('li', /ERROR|WARN (?!slow client|deprecated)/.test(t) ? 'is-bad' : '', t)));
  $('.verdict').textContent = down ? `Its log blames ${down}. Look there.` : '';
}
function show(r) {
  now = r; open = new Set(); tell(false); [...box.children].forEach((e, i) => e.classList.toggle('you', rows[i] === r));
  says.textContent = `Alarm ${r.alert.began} minutes ago. ${r.alert.text}. ${LEVEL[r.severity]}`;
  look(r.alert.service); cause.value = 'bad deploy'; $('.verdict').textContent = 'Open the services below, or read this one first.';
  const [s, c, , status, , path] = r.runs[MINE];
  $('.road').replaceChildren(...path.map((p) => STEP[p] ?? (p.startsWith('look ') ? `opened ${p.slice(5)}` : `did: ${p}`)).filter(Boolean).map((t) => el('span', '', t)));
  const end = el('span', '', `${right(r, MINE) ? 'right' : 'wrong'}: ${c ? `${c} in ${s}` : status}`); end.dataset.found = right(r, MINE) ? '1' : 'no'; $('.road').append(end);
  $('.both').replaceChildren(...systems.map((name, i) => [name, r.runs[i], i]).filter(([, , i]) => i !== MINE).map(([name, [at, why, , ended, acts, , wrong, sec]]) => { const said = why ? `${why} in ${at || 'no service'}` : ended, bad = wrong ? el('span', 'hunt__pages', ...acts.filter(([a, x]) => r.cause === 'false alarm' || a !== runbook[r.cause][0] || x !== r.service).map(([a, x]) => { const e = el('span', '', `did ${a} on ${x} for nothing`); e.dataset.found = 'no'; return e; })) : null; return el('li', '', el('b', '', LABEL[name]), el('small', '', `${right(r, systems.indexOf(name)) ? 'right' : 'wrong'}${sec ? `, ${sec} s` : ''}`), el('span', 'hunt__pages said', said), bad); }));
}
function judge() {
  tell(true);
  const s = service.value, c = cause.value, why = problem(now.shop, [...open], s, c), [act, what] = runbook[c];
  const good = c === now.cause && (c === 'false alarm' || s === now.service);
  $('.verdict').textContent = why ? `The check says no: ${why}.` : good ? (c === 'false alarm' ? 'Right. Nothing is broken, go back to sleep.' : `Right. “${act}” on ${s} (${what}), and the shop is well again.`) : `The check lets this pass, but “${act}” on ${s} does not help. It was ${now.cause}${now.cause === 'false alarm' ? '' : ` in ${now.service}`}.`;
}
$('[data-do="tell"]').addEventListener('click', () => { stop(); tell(true); });
form.addEventListener('click', (e) => { const d = e.target.dataset.do; if (d === 'judge') judge(); if (d === 'next') show(rows[(rows.indexOf(now) + 1) % rows.length]); if (e.target.dataset.i != null) show(rows[e.target.dataset.i]); });

// the demo plays the agent: it opens what the agent opened and gives the agent's diagnosis
function play() {
  const r = now, [s, c, , , , path] = r.runs[MINE], walk = path.filter((p) => p.startsWith('look ')).map((p) => p.slice(5));
  steps([[() => show(r), 2200], ...walk.map((w) => [() => look(w), 2600]), [() => { if (!c) return; if (s in calls) service.value = s; cause.value = c; judge(); }, 3000]]);
}
show(TRY[0][1]);
ready(play);
