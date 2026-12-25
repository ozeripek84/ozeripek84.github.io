// "Would the team look at this one?": the browser model of Fraud-Delayed-Labels-ML. The application is invented, the model is the project's own.
import { outside, predict } from './model.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';
import { fraud } from '../../js/shared.js';

const model = await load(import.meta.url, 'model.json'), { stopped } = await load(import.meta.url), f = form.elements, TILES = 200;
const FLAG = { has_other_cards: ['No other cards', 'Has other cards'], phone_home_valid: ['Home phone does not work', 'Home phone works'], email_is_free: ['No free e-mail', 'Free e-mail address'], keep_alive_session: ['Does not stay logged in', 'Stays logged in'] };
const NAMES = { customer_age: (v) => `Age ${v}`, income: (v) => `Income group ${Math.round(v * 10)}`, proposed_credit_limit: (v) => `Credit limit ${v}`, credit_risk_score: (v) => `Risk score ${v}`, current_address_months_count: (v) => `${v} months at the address`, name_email_similarity: (v) => `Name and e-mail match ${Math.round(v * 100)}%`, device_os: () => `${f.device_os.selectedOptions[0].text} device`, housing_status: (v) => `Housing ${v}`, ...Object.fromEntries(Object.entries(FLAG).map(([k, words]) => [k, (v) => words[v]])) };
const quiet = { budget: 200, income: 0.4, name_email_similarity: 0.8, customer_age: 30, credit_risk_score: 90, proposed_credit_limit: 200, current_address_months_count: 24, has_other_cards: 1, phone_home_valid: 1, email_is_free: 0, keep_alive_session: 1, housing_status: 'BC', device_os: 'linux' };
const risky = { ...quiet, income: 0.9, name_email_similarity: 0.1, customer_age: 50, credit_risk_score: 220, proposed_credit_limit: 1500, current_address_months_count: 100, has_other_cards: 0, phone_home_valid: 0, email_is_free: 1, keep_alive_session: 0, housing_status: 'BA', device_os: 'windows' };
const close = { ...quiet, income: 0.8, name_email_similarity: 0.4, customer_age: 40, credit_risk_score: 160, current_address_months_count: 100, has_other_cards: 0, phone_home_valid: 0, email_is_free: 1, device_os: 'windows' };
const TRY = [['A quiet one', quiet], ['A risky one', risky], ['Just missed', close], ['Same one, bigger team', { ...close, budget: 400 }], ['Same one, 20 years older', { ...close, customer_age: 60 }]];
chips(TRY, (x) => set(x));

const tiles = Array.from({ length: TILES }, () => el('i')); $('.queue').append(...tiles);
const show = { budget: (v) => v, customer_age: (v) => v, income: (v) => Math.round(v * 10), name_email_similarity: (v) => `${Math.round(v * 100)}%` };
function set(x) { for (const [k, v] of Object.entries(x)) f[k].type === 'checkbox' ? (f[k].checked = !!v) : (f[k].value = v); draw(); }
const read = () => Object.fromEntries(Object.keys(NAMES).map((k) => [k, f[k].type === 'checkbox' ? Number(f[k].checked) : k in model.choices ? f[k].value : +f[k].value]));
// a middle answer: the middle value of a number, the word with the middle risk for a choice, the other answer for yes or no
function middle(x, k) {
  if (k in model.choices) return model.choices[k].map((w) => [predict(model, { ...x, [k]: w }).probability, w]).sort((a, b) => a[0] - b[0])[Math.floor(model.choices[k].length / 2)][1];
  return f[k].type === 'checkbox' ? 1 - x[k] : model.limits[k][1];
}
function draw() {
  for (const i of form.querySelectorAll('input[type=range]')) i.parentElement.querySelector('output').textContent = (show[i.name] ?? String)(+i.value).toString().replace('-', '−');
  const x = read(), day = +f.budget.value, { probability, top_share, review } = predict(model, x, day), at = Math.min(TILES - 1, Math.max(0, Math.round(top_share * TILES) - 1)), open = tiles.filter((_, i) => (i + 1) / TILES <= (day * 30) / model.applications_a_month).length;
  tiles.forEach((t, i) => { t.className = (i < open ? 'on' : '') + (i === at ? ' you' : ''); });
  const share = (v) => `${v < 0.1 ? (100 * v).toFixed(1).replace('.0', '') : Math.round(100 * v)}%`;
  says.textContent = review ? `Reviewed. It is among the riskiest ${share(top_share)} of the month.` : top_share > 0.5 ? `Not looked at. ${top_share > 0.98 ? 'Nearly the whole month' : share(top_share)} is riskier.` : `Not looked at. It is among the riskiest ${share(top_share)}, and the day ends before that.`;
  Object.assign(fraud, { place: top_share, budget: day });
  const push = Object.keys(NAMES).map((k) => ({ k, times: probability / predict(model, { ...x, [k]: middle(x, k) }).probability })).filter((p) => Math.abs(Math.log(p.times)) > 0.05).sort((a, b) => Math.abs(Math.log(b.times)) - Math.abs(Math.log(a.times))).slice(0, 4);
  $('.pushes').replaceChildren(...push.map(({ k, times }) => { const bar = el('span', 'bar'); bar.style.setProperty('--v', Math.min(1, Math.abs(Math.log(times)) / Math.log(6))); return el('li', times > 1 ? 'bad' : 'good', el('span', '', NAMES[k](x[k])), el('span', 'value', times > 1 ? `${times.toFixed(1)} times the risk` : `risk down to ${Math.round(100 * times)}%`), bar); }));
  const odd = outside(model, x);
  $('.try__warn').textContent = odd.length ? 'The model has never seen such an application. Do not trust this answer.' : x.customer_age >= 50 ? `Unfair with one cut for all ages: it stops ${(100 * stopped.older).toFixed(1)}% of honest applicants of 50 and older, but ${(100 * stopped.younger).toFixed(1)}% of younger ones.` : '';
}
form.addEventListener('input', draw);
set(quiet);
ready(() => steps(TRY.map(([, x]) => [() => set(x), 3000])));
