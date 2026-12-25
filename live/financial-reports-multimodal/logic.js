// The calculator of Financial-Reports-Multimodal-RAG written again for the browser: printed amounts, and formulas of + - * / ** only.
export const SCALES = { ones: 1, thousands: 1e3, millions: 1e6, billions: 1e9 };
const UNITS = { percent: 0.01, ratio: 1, days: 1, USD: 1, 'USD thousands': 1e3, 'USD millions': 1e6, 'USD billions': 1e9 };

// "(1,577)" is minus 1577; a dash stands for zero; null if there is no number
export function amount(printed) {
  const text = printed.trim(); if (/^\$?\s*[—–-]+\s*$/.test(text)) return 0;
  const m = text.match(/\(?-?\$?\s?\(?\d[\d,]*(?:\.\d+)?|\(?-?\$?\s?\(?\.\d+/); if (!m) return null;
  const v = Number(m[0].replace(/[^\d.]/g, '')); return /^\$?\s*(?:\(|-|−)/.test(text) ? -v : v;
}
// brackets mean "minus" in a statement; for a cost or a payment they only repeat what its name says
export const signed = (item, v) => (/income|earning|profit|loss|margin|change|increase|decrease|cash (?:flow|provided|from|used)/i.test(item) ? v : Math.abs(v));

// Reads the formula piece by piece. Anything that is not a number, a known name or + - * / ** ( ) is refused.
export function calculate(formula, values) {
  const text = formula.replace(/[{}]/g, '').trim(), parts = text.match(/\*\*|\d+(?:_\d+)*(?:\.\d*)?(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|[A-Za-z_]\w*|\S/gi) ?? []; let i = 0;
  const no = (why) => { throw new Error(why); }, is = (p) => parts[i] === p && ++i;
  const power = (a, b) => { if (Math.abs(b) > 10) no('exponent too large'); if (a === 0 && b < 0) no('division by zero'); const r = a ** b; if (!Number.isFinite(r)) no('no finite result'); return r; };
  function atom() {
    const p = parts[i++]; if (p === undefined) no('the formula ends too early');
    if (p === '(') { const v = sum(); if (!is(')')) no('a bracket is missing'); return v; }
    if (/^(\d|\.\d)/.test(p)) { if (/^0\d*[1-9]/.test(p) && !/[.e]/i.test(p)) no('not a number'); return Number(p.replaceAll('_', '')); }
    if (p === 'pow' && parts[i] === '(') { i++; const a = sum(); if (!is(',')) no('pow needs two numbers'); const b = sum(); is(','); if (!is(')')) no('a bracket is missing'); return power(a, b); }
    if (Object.hasOwn(values, p)) return values[p];
    return no(`not allowed in a formula: ${p}`);
  }
  const raised = () => { const a = atom(); return is('**') ? power(a, signs()) : a; }, signs = () => (is('-') ? -signs() : raised());
  function product() { let v = signs(); for (;;) { if (is('*')) v *= signs(); else if (is('/')) { const d = signs(); if (d === 0) no('division by zero'); v /= d; } else return v; } }
  function sum() { let v = product(); for (;;) { if (is('+')) v += product(); else if (is('-')) v -= product(); else return v; } }
  const v = sum(); if (i < parts.length) no(`not allowed in a formula: ${parts[i]}`); if (!Number.isFinite(v)) no('no finite result'); return v;
}
// percent is a unit here; a model that also multiplies by 100 would do it twice
export const withoutHundred = (formula) => formula.replace(/\s*\*\s*100(?:\.0)?\b(?!\d)|\b100(?:\.0)?\s*\*\s*/g, '');
export function show(value, unit, decimals) {
  const x = value / UNITS[unit]; let n = x.toFixed(decimals);
  // exactly in the middle: Python rounds to the even digit
  if (/^50*$/.test(Math.abs(x).toFixed(60).split('.')[1].slice(decimals))) { const [near, far] = [x - 1 / 10 ** (decimals + 2), x + 1 / 10 ** (decimals + 2)].map((v) => v.toFixed(decimals)); n = Number(near.at(-1)) % 2 ? far : near; }
  if (/^-0(\.0*)?$/.test(n) === false) n = n.replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, ',');
  if (unit === 'percent') return `${n}%`;
  if (unit.startsWith('USD')) return `$${n}${unit.slice(3).trimEnd()}`.replace('$-', '-$');
  return unit === 'days' ? `${n} days` : n;
}
export function result({ formula, unit, decimals }, values) { const v = calculate(unit === 'percent' ? withoutHundred(formula) : formula, values); return { value: v, text: show(v, unit, Math.min(Math.max(decimals, 0), 4)) }; }
