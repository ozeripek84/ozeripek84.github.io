// "Two insurers, one driver": the browser models of Insurance-Pricing-Fairness-ML, France. The driver is invented. Not an offer.
import { outside, price } from './model.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';
import { insure } from '../../js/shared.js';

const model = (await load(import.meta.url, 'model.json')).france, f = form.elements;
const option = (value, text) => { const o = el('option', '', text); o.value = value; return o; };
f.Region.append(...model.names.Region.map((r) => option(r, r.replace('Franche-Comte', 'Franche-Comté').replace('Midi-Pyrenees', 'Midi-Pyrénées').replace("Alpes-Cotes-D'Azur", 'Alpes-Côte d’Azur').replace('Rhone', 'Rhône').replaceAll('-', ' '))));
f.VehBrand.append(...[...model.names.VehBrand].sort((a, b) => a.slice(1) - b.slice(1)).map((b) => option(b, `Group ${b.slice(1)}`)));

// the slider for the neighbours moves in equal steps of percent
const [few, , many] = model.limits.Density, dense = (v) => { const d = few * (many / few) ** (v / 100), ten = 10 ** Math.max(0, Math.floor(Math.log10(d)) - 1); return Math.round(d / ten) * ten; }, slide = (d) => Math.round((100 * Math.log(d / few)) / Math.log(many / few));
const usual = { DrivAge: 44, BonusMalus: 50, VehAge: 6, VehPower: 6, Density: 390, VehBrand: 'B1', VehGas: 'Regular', Region: 'Centre' };
const young = { ...usual, DrivAge: 19, BonusMalus: 100, VehAge: 10, VehPower: 5, Density: 9000, Region: 'Ile-de-France' };
const TRY = [['A careful driver of 44', usual], ['First car at 19, near Paris', young], ['Same one, in the country', { ...young, Density: 60, Region: 'Auvergne' }], ['Same one, after three claims', { ...young, Density: 60, Region: 'Auvergne', BonusMalus: 195 }]];
const SAY = { DrivAge: (v) => `${v} years old`, BonusMalus: (v) => `Claims score ${v}`, VehAge: (v) => (v ? `Car ${v} ${v === 1 ? 'year' : 'years'} old` : 'New car'), VehPower: (v) => `Engine class ${v}`, Density: (v) => `${v.toLocaleString('en-US')} neighbours per km²`, VehBrand: (v) => `Car of group ${v.slice(1)}`, VehGas: (v) => (v === 'Diesel' ? 'Diesel' : 'Petrol'), Region: () => f.Region.selectedOptions[0].text };
chips(TRY, (x) => set(x));

function set(x) { for (const [k, v] of Object.entries(x)) f[k].value = k === 'Density' ? slide(v) : v; draw(); }
const read = () => Object.fromEntries(model.inputs.map((k) => [k, k === 'Density' ? dense(+f[k].value) : k in model.names ? f[k].value : +f[k].value]));
const euro = (v) => `€${Math.round(v).toLocaleString('en-US')}`, base = price(model, usual);

function draw() {
  const x = read(), p = price(model, x), table = Math.round(p.glm), trees = Math.round(p.boosting), gap = Math.abs(table - trees);
  for (const k of ['DrivAge', 'BonusMalus', 'VehAge', 'VehPower', 'Density']) f[k].parentElement.querySelector('output').textContent = x[k].toLocaleString('en-US');
  says.textContent = gap ? `The driver goes to the ${table < trees ? 'table' : 'trees'} and saves ${euro(gap)} a year.` : 'Both ask the same.';
  const top = Math.max(200, table, trees);
  $('.both').querySelectorAll('li').forEach((li, i) => { const v = [table, trees][i]; li.className = gap && v === Math.min(table, trees) ? 'good' : ''; li.querySelector('.value').textContent = euro(v); li.querySelector('.bar').style.setProperty('--v', v / top); });
  $('.ladder__title').textContent = `The table: ${euro(base.glm)} for a careful driver of 44, then`;
  const push = model.inputs.map((k) => ({ k, by: p.factors[k] / base.factors[k] })).filter((q) => Math.abs(q.by - 1) >= 0.005).sort((a, b) => Math.abs(Math.log(b.by)) - Math.abs(Math.log(a.by))), far = Math.max(Math.log(1.5), ...push.map((q) => Math.abs(Math.log(q.by))));
  $('.pushes').replaceChildren(...(push.length ? push.map(({ k, by }) => { const bar = el('span', 'bar'); bar.style.setProperty('--v', Math.abs(Math.log(by)) / far); return el('li', by > 1 ? 'bad' : 'good', el('span', '', SAY[k](x[k])), el('span', 'value', `× ${by.toFixed(2)}`), bar); }) : [el('li', '', el('span', '', 'Nothing changes the price of this driver.'))]));
  const years = Math.log(x.BonusMalus / 100) / Math.log(0.95);
  $('.try__far').textContent = outside(model, x).length ? 'The models have never seen such a driver. Do not trust these prices.' : x.DrivAge - 18 < years * 0.8 ? 'So good a score takes many years without a claim. A driver this young can hardly have it.' : '';
  Object.assign(insure, { table, trees, set: true });
}
form.addEventListener('input', draw);
set(usual);
ready(() => steps(TRY.map(([, x]) => [() => set(x), 3600])));
