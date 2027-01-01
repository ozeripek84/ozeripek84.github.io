// "Find the bug before the agent": the recorded exam of PR-Review-Agent. Your guess and all counting are checked here.
import { $, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const { rows, systems } = await load(import.meta.url), pick = form.elements.pr, code = $('.lines'), after = $('.after');
const LABEL = { proof: 'Agent that has to prove it', no_proof: 'Same suspicions, no proof', one_prompt: 'One prompt with the whole diff' };
// which twin comes first is fixed by chance, so that the list gives nothing away
const FIRST = rows.map((_, i) => ((i * 7919 + 13) % 17) % 2);
const at = (title) => rows.findIndex((r) => r.title.startsWith(title));
chips([['Remember who took it', at('Remember')], ['Leap year', at('Is it a leap')], ['Urgent stops', at('Put urgent')], ['Discount codes', at('Discount')], ['Grams or kilograms', at('Weights')]], (i) => show(i, FIRST[i]));
pick.append(...rows.map((r, i) => new Option(r.title, i)));

const score = new Map();
// a method starts four spaces in, and a phone has no room for that
const left = (text) => { const n = Math.min(...text.split('\n').filter((l) => l.trim()).map((l) => l.search(/\S/))); return text.split('\n').map((l) => l.slice(n)).join('\n'); };
let now = 0, twin = 0, open = false;
const tell = () => { const n = [...score.values()].filter(Boolean).length; $('.score').replaceChildren('You: ', el('b', '', `${n} of ${score.size}`), score.size ? ' right so far' : ', press a line to begin'); };
function show(i, t) {
  now = i; twin = t; open = false; pick.value = i;
  const r = rows[i], { parts } = r.twins[t];
  says.textContent = r.title; $('.promise').textContent = r.body; $('.told').textContent = 'Lines with a + are new. Where is the bug?'; after.hidden = true;
  code.replaceChildren(...parts.flatMap(([file, first, text, fresh, before, callers]) => [
    el('p', 'lines__file', file),
    ...left(text).split('\n').map((row, k) => { const b = el('button', '', el('i', '', `${first + k}`), el('i', '', fresh.includes(first + k) ? '+' : ' '), row || ' '); b.type = 'button'; b.dataset.at = `${file}:${first + k}`; return b; }),
    ...(before ? [el('p', 'lines__file', 'before this change'), el('pre', '', left(before))] : []),
    ...callers.flatMap((c) => { const [name, ...rest] = c.split('\n'); return [el('p', 'lines__file', `${name.slice(2)} calls it`), el('pre', '', rest.join('\n'))]; }),
  ]));
}
const isBug = (bug, place) => { const [file, line] = place.split(':'); return !!bug && file === bug[0] && +line >= bug[1] && +line <= bug[2]; };
const note = ([line, problem, fact]) => el('li', '', el('b', '', fact || problem), el('small', '', `line ${line}`), ...(fact ? [el('span', 'report', problem)] : []));
const silent = (bug) => el('li', '', el('b', '', 'No comment'), el('small', '', bug ? 'it missed the bug' : 'and that is right'));
function answer(guess) {
  const r = rows[now], { bug, runs } = r.twins[twin], lines = [...code.querySelectorAll('[data-at]')], key = `${now}/${twin}`;
  const right = guess === 'fine' ? !bug : guess ? isBug(bug, guess) : null;
  if (!open && right !== null && !score.has(key)) score.set(key, right);
  open = true; tell();
  for (const b of lines) { b.classList.toggle('is-bug', isBug(bug, b.dataset.at)); b.classList.toggle('is-guess', b.dataset.at === guess && !isBug(bug, guess)); }
  const where = bug ? `The bug is in ${bug[2] > bug[1] ? `lines ${bug[1]} to ${bug[2]}` : `line ${bug[1]}`}.` : 'There is no bug in this version.';
  $('.told').textContent = `${right === null ? '' : right ? 'Right. ' : 'No. '}${where}`;
  after.hidden = false; $('.fix').hidden = !bug; $('.fix pre').textContent = r.right.trim() && left(r.right);
  const [, notes, dropped] = runs[0];
  $('.mine').replaceChildren(...(notes.length ? notes.map(note) : [silent(bug)]), ...dropped.map(([line, problem, why, look, got]) => el('li', 'is-off', el('b', '', `Not posted: ${why}`), el('small', '', `line ${line}`), el('span', 'report', problem), ...(look ? [el('span', 'hunt__pages', el('span', '', `tried ${look}, the program gave ${got}`))] : []))));
  $('.both').replaceChildren(...systems.slice(1).flatMap((s, i) => { const list = runs[i + 1][1]; return [el('li', '', el('b', '', LABEL[s]), el('small', '', list.length ? many(list.length, 'comment') : 'no comment'), ...list.map(([line, problem]) => el('span', 'report', `Line ${line}: ${problem}`)))]; }));
}
code.addEventListener('click', (e) => { const b = e.target.closest('[data-at]'); if (b) answer(b.dataset.at); });
const ACT = { fine: () => answer('fine'), show: () => answer(''), twin: () => { const was = open; show(now, 1 - twin); if (was) answer(''); }, next: () => show((now + 1) % rows.length, FIRST[(now + 1) % rows.length]) };
for (const b of form.querySelectorAll('[data-do]')) b.addEventListener('click', ACT[b.dataset.do]);
pick.addEventListener('change', () => show(+pick.value, FIRST[pick.value]));

// counted from the recorded comments: bugs found, and right versions left in peace
const all = rows.length;
$('.shares').append(...systems.map((s, i) => {
  const found = rows.filter((r) => r.twins[1].runs[i][0]).length, quiet = rows.filter((r) => !r.twins[0].runs[i][1].length).length;
  const bar = (v) => { const b = el('span', 'bar'); b.style.setProperty('--v', v / all); return b; };
  return el('li', i ? '' : 'mine', el('span', '', `${LABEL[s]}: silent on the right version`), el('span', 'value', `${quiet} of ${all}`), bar(quiet), el('span', '', 'found the bug'), el('span', 'value', `${found} of ${all}`), bar(found));
}));
tell(); show(at('Remember'), 1);
ready(() => { const i = at('Is it a leap'); steps([[() => show(i, 1), 3200], [() => answer(''), 4600], [() => show(i, 0), 2400], [() => answer(''), 4200]]); });
