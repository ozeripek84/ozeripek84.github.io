// Two rule files of Agent-Memory-RAG written again for the browser: does a new sentence replace an old one, and which days does a sentence talk about?
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], NUMBERS = { ...Object.fromEntries(WORDS.map((w, n) => [w, n])), a: 1, an: 1, 'couple of': 2, few: 3 };
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'], DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const number = (w) => (/^\d+$/.test(w) ? +w : NUMBERS[w]), title = (w) => w[0].toUpperCase() + w.slice(1);

/* what a sentence counts */
const COUNT = `(\\d+(?:\\.\\d+)?|(?<!new )(?<!the )(?<!old )(?<!this )(?<!that )one|${WORDS.slice(2).join('|')})`, EVERY = '(?:a|an|per|every|each)', TIME = '(day|night|week|month|year)s?';
const DATE = new RegExp(`\\b(?:${MONTHS.join('|')}) \\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b(?:19|20)\\d\\d\\b|\\b\\d+/\\d+\\b|\\b${COUNT} ${TIME} ago\\b|\\b(?:last|past|next) ${COUNT} ${TIME}`, 'g');
const VAGUE = new Set('so far different ones of them already now in and total times time or more at for that to'.split(' ')), NOT_NAMES = new Set([...MONTHS, ...DAYS].map(title));
const CHANGED = /\b(?:now|no longer|anymore|instead|again|switched|changed|moved|updated|not \w+ any more)\b/i;
export const names = (text) => new Set((text.match(/(?<=[a-z,] )(?!I'|I\b)[A-Z][\p{L}\p{N}_&\-]+/gu) ?? []).filter((n) => !NOT_NAMES.has(n)));
export function amounts(text) {
  text = text.toLowerCase().replace(/(?<=\d),(?=\d{3})/g, '').replace(DATE, ' ');
  const found = new Map(), add = (n, unit) => found.set(`${n}|${unit}`, [n, unit]), count = (w) => (/\d/.test(w[0]) ? w : String(number(w)));
  const take = (pattern, amount) => { const re = new RegExp(pattern, 'g'); for (const m of text.matchAll(re)) add(...amount(m)); text = text.replace(re, ' '); };
  take('\\$(\\d+(?:\\.\\d+)?)', (m) => [m[1], '$']);
  take('\\b(\\d+:\\d\\d)\\b', (m) => [m[1], 'clock']);
  take('\\b(\\d+-\\d+)\\b(?! ?(?:min|hour|day|week|month|year))', (m) => [m[1], 'score']);
  take(`\\b(?:about )?${COUNT} (hour|minute|mile|page)s? ${EVERY} ${TIME}`, (m) => [count(m[1]), `${m[2]} a ${m[3]}`]);
  take(`\\ban hour ${EVERY} ${TIME}`, (m) => ['1', `hour a ${m[1]}`]);
  take(`\\b${COUNT} times ${EVERY} ${TIME}`, (m) => [count(m[1]), `a ${m[2]}`]);
  take(`\\b(once|twice) ${EVERY} ${TIME}`, (m) => [m[1] === 'once' ? '1' : '2', `a ${m[2]}`]);
  take(`\\bevery (?:${COUNT}|(other)) ${TIME}`, (m) => [`1/${m[1] ? count(m[1]) : 2}`, `a ${m[3]}`]);
  take(`\\b(?:every|each) ${TIME}`, (m) => ['1', `a ${m[1]}`]);
  take('\\b(dai|week|month|year)ly\\b', (m) => ['1', `a ${m[1].replace('dai', 'day')}`]);
  for (const m of text.matchAll(new RegExp(`\\b${COUNT}[ -]+([a-z]+)?`, 'g'))) { const unit = m[2] ?? ''; add(count(m[1]), VAGUE.has(unit) ? '' : unit.replace(/s$/, '')); }
  return [...found.values()];
}
// "I have tried four so far" can be about any things, but not about money or a time
const comparable = (a, b) => a === b || ((!a || !b) && ![a, b].some((u) => ['$', 'clock', 'score'].includes(u)) && !(a + b).includes(' '));
export function replaces(now, old) {
  const a = names(now), b = names(old), shared = [...a].some((n) => b.has(n)), pairs = [];
  for (const [one, unit] of amounts(old)) for (const [other, unitNow] of amounts(now)) if (comparable(unit, unitNow) && (unit !== '$' || shared)) pairs.push([one, other, unit || unitNow]);
  if (pairs.length) return { replaced: pairs.every(([x, y]) => x !== y), pairs };
  return { replaced: CHANGED.test(now) && b.size > 0 && !(a.size === b.size && [...a].every((n) => b.has(n))), pairs, names: [[...b], [...a]] };
}

/* the days a sentence talks about; a day is a number, days since 1970 */
const N = `(\\d+|${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join('|')})`, MONTH = `(${MONTHS.join('|')})`, UNIT = { day: 1, week: 7, month: 30, year: 365 };
export const day = (iso) => Date.parse(iso) / 864e5, iso = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
const parts = (d) => { const x = new Date(d * 864e5); return [x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate(), (x.getUTCDay() + 6) % 7]; }, make = (y, m, d) => { const x = new Date(Date.UTC(y, m, d)); return x.getUTCMonth() === m && x.getUTCDate() === d ? x / 864e5 : null; };
function latest(at, month, date) { for (const y of [parts(at)[0], parts(at)[0] - 1]) { const f = make(y, month, date); if (f === null) return null; if (f <= at) return f; } return null; }
const mod = (a, n) => ((a % n) + n) % n;
export function period(text, at) {
  text = text.toLowerCase(); let m; const [year, month, , weekday] = parts(at), is = (p) => (m = text.match(new RegExp(p)));
  if (is(`\\b${MONTH} (\\d{1,2})(?:st|nd|rd|th)?\\b`)) { const d = latest(at, MONTHS.indexOf(m[1]), +m[2]); return d === null ? null : [d, d]; }
  if (is('\\b(1[0-2]|[1-9])/([12]\\d|3[01]|[1-9])\\b(?!/| scale)')) { const d = latest(at, +m[1] - 1, +m[2]); return d === null ? null : [d, d]; }
  if (is(`\\b(?:past|last) ${N} (day|week|month|year)s\\b`)) return [at - number(m[1]) * UNIT[m[2]], at];
  if (is(`\\b${N} (day|week|month|year)s? ago\\b`)) { const middle = at - number(m[1]) * UNIT[m[2]], slack = { 1: 0, 7: 3, 30: 15, 365: 180 }[UNIT[m[2]]]; return [middle - slack, Math.min(middle + slack, at)]; }
  if (is(`\\blast (${DAYS.join('|')})\\b`)) { const d = at - (mod(weekday - DAYS.indexOf(m[1]), 7) || 7); return [d, d]; }
  if (is('\\byesterday\\b|\\blast night\\b')) return [at - 1, at - 1];
  if (is('\\blast weekend\\b')) { const d = at - (mod(weekday - 5, 7) || 7); return [d, d + 1]; }
  if (is('\\b(last|past|previous) (week|month|year)\\b')) return [at - UNIT[m[2]] * (m[1] === 'last' && m[2] === 'week' ? 2 : 1), at];
  if (is('\\bthis (?:week|weekend)\\b')) return [at - weekday, at];
  if (is('\\bthis month\\b')) return [make(year, month, 1), at];
  if (is('\\bthis year\\b')) return [make(year, 0, 1), at];
  if (is(`\\b(?:(early|mid|late)[- ]|in |last |since )+${MONTH}\\b`)) { const first = latest(at, MONTHS.indexOf(m[2]), 1), part = text.match(new RegExp(`(early|mid|late)[- ]${MONTH}`)), [low, high] = { early: [0, 10], mid: [10, 20], late: [19, 30] }[part?.[1]] ?? [0, 30]; return [first + low, Math.min(first + high, at)]; }
  if (is('\\btoday\\b|\\btonight\\b|\\bthis (?:morning|afternoon|evening)\\b')) return [at, at];
  return null;
}
