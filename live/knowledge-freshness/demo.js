// "The law on any day": the date reader and the date filter of Knowledge-Freshness-RAG, live.
import { VALID, day, search } from './logic.js';
import { $, chips, el, fit, form, glide, load, ready, says, shape as make } from '../../js/demo.js';
import { law } from '../../js/shared.js';

const data = await load(import.meta.url), svg = $('.chart');
const DAY = 864e5, zero = Date.parse(data.first), num = (iso) => Math.round((Date.parse(iso) - zero) / DAY), iso = (n) => new Date(zero + n * DAY).toISOString().slice(0, 10), LAST = num(data.today);
const long = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const amount = (p) => +p.fact.replace(/[£,]/g, ''), slider = form.elements.day;
const TRY = ['What was the national living wage in 2016?', 'How much was statutory sick pay per week when the pandemic began in spring 2020?', 'What was the maximum week’s pay for a redundancy payment before April 2024?', 'At which turnover does a business have to register for VAT today?'];
const LABELS = ['Minimum wage in 2016', 'Sick pay in spring 2020', 'Redundancy before April 2024', 'VAT threshold today'];
const size = fit(svg, (w) => Math.max(200, Math.min(270, w * 0.4)), () => draw());
slider.min = 0; slider.max = LAST;

chips(LABELS.map((l, i) => [l, TRY[i]]), ask);

function ask(question) { form.elements.question.value = question; form.elements.dated.checked = true; read(); draw(); }
const read = () => { slider.value = num(day(form.elements.question.value, data.today) ?? data.today); };

function draw() {
  const { w: W, h: H } = size, when = iso(+slider.value), question = form.elements.question.value, dated = form.elements.dated.checked;
  form.querySelector('output').textContent = long(when); law.year = +when.slice(0, 4) + (Date.parse(when) - Date.parse(`${when.slice(0, 4)}-01-01`)) / DAY / 365.25;
  const p = search(data, question, dated ? when : null)[0], box = $('.law');
  svg.replaceChildren(); box.replaceChildren(); $('.try__warn').textContent = '';
  if (!p) { says.textContent = 'No rule fits this question. Eight are loaded here: minimum wage, sick, maternity and paternity pay, redundancy, accommodation and VAT.'; return; }
  const [topic, unit] = data.topics[p.chain], all = data.passages.filter((q) => q.chain === p.chain && q.fact), right = all.find((q) => VALID(q, when));
  says.textContent = p.fact ? `${topic}: ${p.fact} ${unit}` : topic;
  if (p !== right && right) $('.try__warn').textContent = `Wrong for ${long(when)}. That was ${right.fact}. Without the day, every version looks alike to the search.`;
  // the quote, with the number marked
  const from = p.at > 150 ? p.text.lastIndexOf(' ', p.at - 90) + 1 : p.text.indexOf(')') + 2, to = Math.min(p.text.length, (p.at ?? 0) + 150), end = to < p.text.length ? p.text.lastIndexOf(' ', to) : to;
  box.append(el('cite', '', `${p.title.replace(/[:.\s]+$/, '')}. In force from ${long(p.start)}${p.end ? ` until ${long(p.end)}` : ''}.`));
  if (p.fact) box.append(`${from > 10 ? '… ' : ''}${p.text.slice(from, p.at)}`, el('mark', '', p.fact), p.text.slice(p.at + p.fact.length, end) + (end < p.text.length ? ' …' : ''));
  else box.append(p.text.slice(0, 240));
  // the value of this rule over the years, as steps
  const top = Math.max(...all.map(amount)) * 1.15, L = 8, R = 8, T = 30, B = 30, x = (n) => L + (n * (W - L - R)) / LAST, y = (v) => H - B - (v * (H - T - B)) / top;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.append(make('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'zero' }));
  for (let yr = 2015; yr <= 2026; yr += W < 520 ? 3 : 1) svg.append(make('text', { x: x(num(`${yr}-01-01`)), y: H - 8, 'text-anchor': yr === 2015 ? 'start' : 'middle' }, yr));
  for (const q of all) {
    const a = x(Math.max(0, num(q.start))), b = x(q.end ? num(q.end) : LAST);
    svg.append(make('rect', { x: a + 1, width: Math.max(1, b - a - 2), y: y(amount(q)), height: H - B - y(amount(q)), rx: 3, class: q === p ? 'step step--on' : 'step' }));
  }
  const px = x(+slider.value), mid = x(Math.max(0, num(p.start))) / 2 + x(p.end ? num(p.end) : LAST) / 2;
  if (p.fact) svg.append(make('text', { x: Math.max(30, Math.min(W - 34, mid)), y: y(amount(p)) - 8, 'text-anchor': 'middle', class: 'step__value' }, p.fact));
  svg.append(make('line', { x1: px, x2: px, y1: T - 12, y2: H - B, class: 'cursor' }));
}

function play() {
  form.elements.question.value = 'How high is the national minimum wage per hour?'; form.elements.dated.checked = true;
  const a = num('2015-04-10'); glide(7, (t) => { slider.value = a + (LAST - a) * Math.max(0, Math.min(1, (t - 0.5) / 6.5)); draw(); });
}
form.elements.question.addEventListener('input', () => { read(); draw(); });
for (const i of [slider, form.elements.dated]) i.addEventListener('input', draw);
ask(TRY[0]);
ready(play);
