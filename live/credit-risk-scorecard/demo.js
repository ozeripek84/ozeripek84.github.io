// "Add up a loan": the browser model of Credit-Risk-Scorecard-ML. The business is invented, the points are the project's own.
import { outside, predict } from './model.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';
import { credit } from '../../js/shared.js';

const model = await load(import.meta.url, 'model.json'), f = form.elements, [low, cut, , high] = model.scores;
const STATES = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'Washington, D.C.', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
const cap = (w) => w[0].toUpperCase() + w.slice(1), option = (value, text) => { const o = el('option', '', text); o.value = value; return o; };
f.state.append(...Object.entries(STATES).filter(([k]) => model.words.state.includes(k)).map(([k, name]) => option(k, name)));
f.sector.append(...model.words.sector.filter((w) => w !== 'other').map((w) => option(w, cap(w))));

// the slider for the amount moves in equal steps of percent, from 5,000 to 5 million dollars
const [least, , most] = model.limits.amount, NICE = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5];
const amount = (v) => { const x = least * (most / least) ** (v / 100), ten = 10 ** Math.floor(Math.log10(x)); return Math.min(most, NICE.findLast((n) => n <= x / ten + 1e-9) * ten); };
const slide = (x) => Math.ceil((100 * Math.log(x / least)) / Math.log(most / least));
for (const n of ['rate_gap', 'jobs']) Object.assign(f[n], { min: Math.ceil(model.limits[n][0]), max: Math.floor(model.limits[n][2]) });

const signed = (v) => `${v < 0 ? '−' : '+'}${Math.abs(v)}`, inPoints = (v) => `${signed(v)} ${Math.abs(v) === 1 ? 'point' : 'points'}`, dollars = (v) => `$${v.toLocaleString('en-US')}`, pick = (n) => f[n].selectedOptions[0].text;
const SAY = {
  amount: (v) => `Loan of ${dollars(v)}`, rate_gap: (v) => (v ? `Rate ${inPoints(v)}` : 'The usual rate'), jobs: (v) => (v ? `${v} ${v === 1 ? 'person works' : 'people work'} there` : 'Nobody works there yet'), guaranteed: () => `${pick('guaranteed')} guaranteed`,
  business_age: () => ({ existing: 'Open for two years or more', new: 'Open for under two years', startup: 'Not open yet', 'new owner': 'New owner' })[f.business_age.value], sector: () => pick('sector'), state: () => pick('state'), programme: () => `Programme: ${pick('programme').toLowerCase()}`, owner: () => pick('owner'),
  collateral: (v) => (v === 'yes' ? 'Collateral' : 'No collateral'), revolving: (v) => (v === 'yes' ? 'Credit line' : 'Paid out at once'), fixed_rate: (v) => (v === 'yes' ? 'Fixed rate' : 'Rate can change'), franchise: (v) => (v === 'yes' ? 'Franchise' : 'No franchise'),
};
const shop = { amount: 350000, rate_gap: 0, jobs: 12, guaranteed: '0.75', business_age: 'existing', sector: 'manufacturing', state: 'WI', programme: 'preferred lender', owner: 'corporation', collateral: true, revolving: false, fixed_rate: false, franchise: false };
const cafe = { ...shop, amount: 150000, rate_gap: 1, jobs: 2, guaranteed: '0.85', business_age: 'startup', sector: 'food and hotels', state: 'FL', programme: 'general' };
const TRY = [['A workshop in Wisconsin', shop], ['A new restaurant in Florida', cafe], ['Same one, higher rate', { ...cafe, rate_gap: 2.5 }], ['Same one, open for years', { ...cafe, business_age: 'existing' }]];
chips(TRY, (x) => set(x));

function set(x) { for (const [k, v] of Object.entries(x)) f[k].type === 'checkbox' ? (f[k].checked = v) : (f[k].value = k === 'amount' ? slide(v) : v); draw(); }
const NUMBER = new Set(['rate_gap', 'jobs', 'guaranteed']);
const read = () => Object.fromEntries(model.inputs.map((n) => [n, n === 'amount' ? amount(+f.amount.value) : f[n].type === 'checkbox' ? (f[n].checked ? 'yes' : 'no') : NUMBER.has(n) ? +f[n].value : f[n].value]));
const place = (v) => Math.max(0, Math.min(1, (v - low) / (high - low))), share = (p) => `${(100 * p).toFixed(1)}%`;
$('.scale').style.setProperty('--cut', place(cut));

function draw() {
  const x = read(), { score, card, trees, points } = predict(model, x);
  f.amount.parentElement.querySelector('output').textContent = dollars(x.amount);
  f.rate_gap.parentElement.querySelector('output').textContent = x.rate_gap ? inPoints(x.rate_gap) : 'the same';
  f.jobs.parentElement.querySelector('output').textContent = x.jobs;
  says.textContent = `${score} points. About 1 in ${Math.max(2, Math.round(1 / card))} such loans goes bad${score <= cut ? '. It lies among the riskiest fifth.' : '.'}`;
  $('.scale').style.setProperty('--you', place(score));
  Object.assign(credit, { place: place(score), cut: place(cut) });
  const top = Math.max(0.08, card, trees);
  $('.both').querySelectorAll('li').forEach((li, i) => { const p = [card, trees][i]; li.querySelector('.value').textContent = share(p); li.querySelector('.bar').style.setProperty('--v', p / top); });
  const push = model.inputs.map((n) => ({ n, by: Math.round(points[n] - model.card.rules[n].usual) })).filter((p) => p.by).sort((a, b) => Math.abs(b.by) - Math.abs(a.by)).slice(0, 5);
  $('.pushes').replaceChildren(...push.map(({ n, by }) => { const bar = el('span', 'bar'); bar.style.setProperty('--v', Math.min(1, Math.abs(by) / 40)); return el('li', by < 0 ? 'bad' : 'good', el('span', '', SAY[n](x[n])), el('span', 'value', inPoints(by)), bar); }));
  $('.try__warn').textContent = outside(model, x).length ? 'The model has never seen such a loan. Do not trust this answer.' : '';
}
form.addEventListener('input', draw);
set(shop);
ready(() => steps(TRY.map(([, x]) => [() => set(x), 3200])));
