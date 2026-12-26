// "One patient, two hospitals": the browser model of Sepsis-Early-Warning-ML. The patient is invented. Not medical advice.
import { outside, predict } from './model.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';
import { sepsis } from '../../js/shared.js';

const model = await load(import.meta.url, 'model.json'), f = form.elements, TESTS = ['Lactate', 'WBC', 'BUN'];
const FIXED = { Gender: 1, O2Sat: 98, Creatinine: 0.9, Bilirubin_total: null, Platelets: 192, Glucose: 123 };
const quiet = { Temp: 36.9, HR: 84, Resp: 18, SBP: 119, Age: 65, Lactate: null, WBC: null, BUN: 17, FiO2: false };
const fever = { ...quiet, Temp: 38.6, HR: 112, Resp: 26, WBC: 18 };
const TRY = [['A quiet night', quiet], ['Same one, a normal lactate test', { ...quiet, Lactate: 1.5 }], ['Fever and fast breathing', fever], ['Very ill', { ...fever, Lactate: 3.2, BUN: 45, SBP: 85, FiO2: true }]];
const UNIT = { Temp: '°C', HR: 'a minute', Resp: 'a minute', SBP: 'mmHg', Age: 'years', Lactate: 'mmol/L', WBC: 'thousand per µL', BUN: 'mg/dL' };
const SAY = { Temp: 'Temperature', HR: 'Heart rate', Resp: 'Breathing', SBP: 'Blood pressure', Age: 'Age', Lactate: 'Lactate test', WBC: 'White blood cells', BUN: 'Urea nitrogen', FiO2: 'Extra oxygen' };
chips(TRY, (x) => set(x));

function set(x) { for (const [k, v] of Object.entries(x)) k === 'FiO2' ? (f[k].checked = v) : (f[k].value = v ?? f[k].min); draw(); }
const read = () => Object.fromEntries(Object.keys(quiet).map((k) => [k, k === 'FiO2' ? f[k].checked : TESTS.includes(k) && f[k].value === f[k].min ? null : +f[k].value]));
const full = (x) => ({ ...FIXED, ...x, FiO2: x.FiO2 ? 0.6 : null, MAP: Math.round(x.SBP * 0.65) });
const share = (p) => `${(100 * p).toFixed(1)}%`;

function draw() {
  const x = read(), all = full(x), a = predict(model, all, 'home'), b = predict(model, all, 'away');
  for (const k in UNIT) f[k].parentElement.querySelector('output').textContent = x[k] === null ? 'not measured' : `${x[k]} ${UNIT[k]}`;
  says.textContent = a.alarm && b.alarm ? 'The alarm rings in both hospitals.' : a.alarm ? 'The alarm rings in hospital A and stays silent in B.' : b.alarm ? 'The alarm rings in hospital B and stays silent in A.' : 'No alarm in either hospital.';
  $('.both').querySelectorAll('li').forEach((li, i) => { const r = [a, b][i]; li.className = r.alarm ? 'bad' : 'good'; li.querySelector('.value').textContent = `${share(r.risk)}${r.alarm ? ', alarm' : ''}`; li.querySelector('.bar').style.setProperty('--v', Math.min(1, r.risk / 0.2)); });
  const signs = [x.Temp > 38 || x.Temp < 36, x.HR > 90, x.Resp > 20, x.WBC !== null && (x.WBC > 12 || x.WBC < 4)].filter(Boolean).length;
  $('.signs').textContent = `SIRS, the old rule from the bedside, counts ${signs} of 4 signs.`;
  const push = Object.keys(quiet).filter((k) => x[k] !== quiet[k]).map((k) => ({ k, by: 100 * (a.risk - predict(model, full({ ...x, [k]: quiet[k] }), 'home').risk) })).filter((p) => Math.abs(p.by) >= 0.05).sort((p, q) => Math.abs(q.by) - Math.abs(p.by)).slice(0, 5), top = Math.max(1, ...push.map((p) => Math.abs(p.by)));
  $('.pushes').replaceChildren(...(push.length ? push.map(({ k, by }) => { const bar = el('span', 'bar'); bar.style.setProperty('--v', Math.abs(by) / top); return el('li', by > 0 ? 'bad' : 'good', el('span', '', SAY[k]), el('span', 'value', `${by < 0 ? '−' : '+'}${Math.abs(by).toFixed(1)} points`), bar); }) : [el('li', '', el('span', '', 'Nothing differs much from a quiet night.'))]));
  $('.try__far').textContent = outside(model, all).length ? 'The model has never seen such values. Do not trust this answer.' : '';
  Object.assign(sepsis, { home: Math.min(1, a.risk / 0.1), away: Math.min(1, b.risk / 0.1), homeRings: a.alarm, awayRings: b.alarm });
}
form.addEventListener('input', draw);
set(quiet);
ready(() => steps(TRY.map(([, x]) => [() => set(x), 3600])));
