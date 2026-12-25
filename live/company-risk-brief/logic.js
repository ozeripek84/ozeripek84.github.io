// The number check of Company-Risk-Brief-RAG (src/riskbrief/check.py): does every number of a sentence stand in the passage it cites?
const SCALE = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 }, WORDS = 'two three four five six seven eight nine ten eleven twelve'.split(' ');
const NUMBER = /(?<![\p{L}\p{N}_.,-])[($€£]*(\d[\d,]*(?:\.\d+)?)(?:\s*[-–]?\s*(thousand|million|billion|trillion|%|percent\b|per cent\b))?/giu;

// value as written, its decimals and its unit: "$1.25 billion" is [1.25, 2, "billion"]
export function numbers(text) {
  const plain = text.replace(new RegExp(`\\b(${WORDS.join('|')})\\b`, 'gi'), (w) => WORDS.indexOf(w.toLowerCase()) + 2);
  return [...plain.matchAll(NUMBER)].map(([, digits, unit = '']) => { const d = digits.replaceAll(',', ''); return [+d, (d.split('.')[1] ?? '').length, unit.toLowerCase().replace(/per ?cent/, '%')]; });
}
// like Python: a tie goes to the even digit
function rounded(x, decimals) {
  const up = +x.toFixed(decimals), ten = 10 ** decimals, scaled = x * ten;
  return scaled % 1 === 0.5 && scaled / ten === x ? 2 * Math.round(scaled / 2) / ten : up;
}
// in the same or a finer precision; tables leave out the unit, sentences do not
function stated([value, decimals, unit], source) {
  return source.some(([other, its]) => {
    if (unit === '%' || its === '%') return ['%', ''].includes(unit) && ['%', ''].includes(its) && rounded(other, decimals) === value;
    return (its ? [SCALE[its] ?? 1] : [1, 1e3, 1e6]).some((s) => rounded(other * s / (SCALE[unit] ?? 1), decimals) === value);
  });
}
// the numbers of a sentence that no source has; the years of the reports themselves are known
export function missing(text, { numbers: source, sources }) {
  const years = sources.flatMap(([y]) => [y, y - 1]);
  return numbers(text).filter(([v, d, u]) => !(!u && years.includes(v)) && !stated([v, d, u], source)).map(([v, d, u]) => `${v.toFixed(d)} ${u}`.trim());
}
