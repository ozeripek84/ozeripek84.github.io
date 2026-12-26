// "How sure can a scout be?": the browser model of Football-Scouting-Score-ML. Every player is invented. Not for commercial use.
import { predict } from './model.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';
import { scout } from '../../js/shared.js';

const model = await load(import.meta.url, 'model.json'), f = form.elements;
const PLACE = { CB: ['Centre-back', 'centre-backs'], FB: ['Full-back', 'full-backs'], CM: ['Midfielder', 'midfielders'], AM: ['Winger or attacking midfielder', 'wingers and attacking midfielders'], CF: ['Centre-forward', 'centre-forwards'] };
const NAME = { goals: 'Goals', assists: 'Assists', shots: 'Shots', key_passes: 'Passes that led to a shot', passes_done: 'Completed passes', forward: 'Of these, 10 m forward, into the other half', crosses: 'Crosses, with corners', take_ons_done: 'Opponents dribbled past', tackles: 'Tackles won', interceptions: 'Interceptions', clearances: 'Clearances', losses: 'Balls lost by a bad touch' };
const KEYS = Object.keys(NAME), TRUST = ['passes_done', 'take_ons_done', 'tackles', 'shots', 'goals'];
f.place.append(...Object.entries(PLACE).map(([k, [one]]) => { const o = el('option', '', one); o.value = k; return o; }));
$('.try__numbers').append(...KEYS.map((k) => { const i = el('input'); Object.assign(i, { type: 'number', name: k, min: 0, max: model.limits[k][1], step: 1, inputMode: 'numeric' }); return el('label', '', NAME[k], i); }));

// season totals of invented players
const middle = { place: 'CM', age: 25, minutes: 2700, goals: 3, assists: 4, shots: 35, key_passes: 30, passes_done: 1600, forward: 260, crosses: 30, take_ons_done: 35, tackles: 45, interceptions: 75, clearances: 50, losses: 20 };
const winger = { place: 'AM', age: 21, minutes: 2700, goals: 11, assists: 7, shots: 70, key_passes: 58, passes_done: 800, forward: 70, crosses: 60, take_ons_done: 75, tackles: 25, interceptions: 35, clearances: 15, losses: 50 };
const striker = { place: 'CF', age: 24, minutes: 2700, goals: 20, assists: 4, shots: 95, key_passes: 30, passes_done: 420, forward: 20, crosses: 12, take_ons_done: 30, tackles: 12, interceptions: 12, clearances: 20, losses: 60 };
const TRY = [['A midfielder, a whole season', middle], ['A winger of 21', winger], ['Same one, seen for five matches', winger, 450], ['A striker with 20 goals', striker]];
chips(TRY.map(([label, x, minutes]) => [label, [x, minutes]]), ([x, minutes]) => set(x, minutes));

// what he does in 90 minutes; the slider for the minutes keeps it and changes the totals
let form90 = {};
const fill = () => { for (const k of KEYS) f[k].value = Math.round((form90[k] * f.minutes.value) / 90); };
function set(x, minutes = x.minutes) { for (const k of KEYS) form90[k] = (x[k] / x.minutes) * 90; f.place.value = x.place; f.age.value = x.age; f.minutes.value = minutes; fill(); draw(); }
const read = () => ({ place: f.place.value, age: +f.age.value, minutes: +f.minutes.value, ...Object.fromEntries(KEYS.map((k) => [k, Math.max(0, +f[k].value || 0)])) });
const share = (v) => `${Math.round(100 * v)}%`;

function draw() {
  const x = read(), p = predict(model, x), them = PLACE[x.place][1], lost = p.rank_high - p.rank_low > 0.8;
  for (const k of ['minutes', 'age']) f[k].parentElement.querySelector('output').textContent = x[k].toLocaleString('en-US');
  says.textContent = lost ? `Ahead of ${share(p.rank)} of the ${them}, but he could be almost anywhere.` : `Ahead of ${share(p.rank)} of the ${them}, give or take.`;
  $('.spread__title').textContent = `His place among the ${them}: between ${share(p.rank_low)} and ${share(p.rank_high)}`;
  const strip = $('.spread'); strip.setAttribute('aria-label', `Ahead of ${share(p.rank)}, range ${share(p.rank_low)} to ${share(p.rank_high)}`); strip.classList.toggle('spread--lost', lost);
  for (const [k, v] of [['--low', p.rank_low], ['--high', p.rank_high], ['--at', p.rank]]) strip.style.setProperty(k, v);
  const goals = (v) => v.toFixed(2).replace('-', '−');
  $('.worth').textContent = `Goals added per 90 minutes: ${goals(p.value)}, between ${goals(p.low)} and ${goals(p.high)}.`;
  $('.both').querySelectorAll('li').forEach((li, i) => { const v = [p.chance_without_score, p.chance][i]; li.querySelector('.value').textContent = share(v); li.querySelector('.bar').style.setProperty('--v', v); });
  $('.trust').replaceChildren(...TRUST.map((k) => { const bar = el('span', 'bar'); bar.style.setProperty('--v', p.trust[k]); return el('li', '', el('span', '', NAME[k]), el('span', 'value', share(p.trust[k])), bar); }));
  $('.try__far').textContent = x.goals > x.shots ? 'More goals than shots: please check the numbers.' : x.forward > x.passes_done ? 'More forward passes than passes: please check the numbers.' : p.outside.length ? 'The model has never seen such a player. Do not trust this answer.' : x.minutes < 900 ? 'Under 900 minutes no score was shown to hold for two years.' : x.age < 23 ? 'Under 23 the full score was not shown to hold for two years.' : '';
  Object.assign(scout, { at: p.rank, low: p.rank_low, high: p.rank_high, set: true });
}
form.addEventListener('input', (e) => { const k = e.target.name; if (k === 'minutes') fill(); else if (k in NAME) form90[k] = (Math.max(0, +e.target.value || 0) / f.minutes.value) * 90; draw(); });
set(middle);
ready(() => steps(TRY.map(([, x, minutes]) => [() => set(x, minutes), 3800])));
