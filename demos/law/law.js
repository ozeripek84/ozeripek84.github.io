// Reads the day a question is about and searches only the wordings that were in force on that day.
// `day` is the rule set of Knowledge-Freshness-RAG (intent.py), written again for the browser and compared with it by
// tools/demos/check.mjs. The search here goes by words only; the project also searches by meaning.

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const MONTH = String.raw`(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?`;
const YEAR = String.raw`((?:19|20)\d\d)`, SEASONS = { spring: '04-20', summer: '07-15', autumn: '10-15', fall: '10-15', winter: '01-15' };
const WORDS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 };
const IN = String.raw`\b(?:in|during|throughout|for|of|from|as of|back in|before|until|prior to|the tax year)\s+(?:the\s+)?`;
const re = (s, f = 'i') => new RegExp(s, f), two = (n) => String(n).padStart(2, '0'), iso = (d) => d.toISOString().slice(0, 10), utc = (s) => new Date(`${s}T00:00:00Z`);
const NAMES = re(String.raw`\b(act|regulations?|order|rules|directive)\s+(?:of\s+)?${YEAR}`, 'gi');
const EVENTS = re(String.raw`\b(?:since|born|hired|joined|started|founded|opened|bought|employed since|working here since)\b[^.?!,]{0,25}?${YEAR}`, 'gi');
const STATED = re(String.raw`\b(as of|say in|state of) (?:\w+ ){0,2}${YEAR}`), NOW = /\b(now|currently|current|today|at the moment|these days|right now|as of now|latest)\b/i;

const date = (year, month, n) => `${year}-${two(MONTHS.indexOf(month.slice(0, 3).toLowerCase()) + 1)}-${two(+n)}`;
// "before 6 April 2024" and "until 6 April 2024" are about the day before
function shifted(before, found) {
  if (!/\b(before|until|prior to|up to)( the)?\s*$/i.test(before)) return found;
  const d = utc(found.endsWith('-15') ? found.slice(0, 8) + '01' : found);
  d.setUTCDate(d.getUTCDate() - 1);
  return iso(d);
}
function back(today, months) {
  const [y, m, d] = today.split('-').map(Number), total = y * 12 + m - 1 - months;
  return `${Math.floor(total / 12)}-${two((total % 12) + 1)}-${two(Math.min(d, 28))}`;
}

export function day(question, today) {
  let text = question.replace(NAMES, '$1'), m;
  if (NOW.test(text) && !STATED.test(text)) return null;
  text = text.replace(EVENTS, ' ');
  if ((m = text.match(re(String.raw`\b${YEAR}-(\d\d)-(\d\d)\b`)))) return m[0];
  if ((m = text.match(re(String.raw`\b(\d{1,2})(?:st|nd|rd|th)?(?: of)? ${MONTH},? ${YEAR}`)))) return shifted(text.slice(0, m.index), date(m[3], m[2], m[1]));
  if ((m = text.match(re(String.raw`\b${MONTH} (\d{1,2})(?:st|nd|rd|th)?,? ${YEAR}`)))) return shifted(text.slice(0, m.index), date(m[3], m[1], m[2]));
  if ((m = text.match(re(String.raw`\b${MONTH}(?: of)?,? ${YEAR}`)))) return shifted(text.slice(0, m.index), date(m[2], m[1], 15));
  if ((m = text.match(re(String.raw`${IN}${YEAR}\s?(?:/|-|–|to)\s?(?:20)?\d\d\b`)) ?? text.match(re(String.raw`\b${YEAR}\s?(?:/|-|–|to)\s?(?:20)?\d\d (?:tax|financial) year`)))) return `${m[1]}-10-01`; // a tax year runs from 6 April to 5 April
  if ((m = text.match(re(String.raw`\b(${Object.keys(SEASONS).join('|')})(?: of)? ${YEAR}`)))) return `${m[2]}-${SEASONS[m[1].toLowerCase()]}`;
  if ((m = text.match(re(String.raw`\b(end|close|start|beginning) of ${YEAR}`)))) return `${m[2]}-${/^(end|close)$/i.test(m[1]) ? '12-31' : '01-02'}`;
  if ((m = text.match(/\b(\w+) (year|month)s? (?:ago|earlier)\b/i))) return back(today, (WORDS[m[1].toLowerCase()] ?? (/^\d+$/.test(m[1]) ? +m[1] : 0)) * (m[2].toLowerCase() === 'year' ? 12 : 1));
  if (/\blast year\b/i.test(text)) return back(today, 12);
  // "in 2015" is a day, "the 2015 Super Cup" is a name
  for (m of text.matchAll(re(String.raw`${IN}${YEAR}\b`, 'gi'))) if (!/^ [A-Z]/.test(text.slice(m.index + m[0].length))) return shifted(text.slice(0, m.index + m[0].length - 4), `${m[1]}-07-01`);
  return null;
}

export const VALID = (p, when) => p.start <= when && (!p.end || when < p.end);

const LITTLE = new Set('a an and are as at be by did do does for from had has have how i if in is it its much many my of on or our she he her his that the their then there they this to was we were what when which who will with would you your per'.split(' '));
const terms = (t) => (t.toLowerCase().replace(/’s|'s/g, '').match(/[a-z]+|\d+/g) ?? []).filter((w) => !LITTLE.has(w)).map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

// Two wordings often get the same score. A hash decides then, so neither old nor new ones are preferred.
const neutral = (id) => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };

// BM25 over the wordings in force on the day; without a day, over all of them.
export function search(data, question, when) {
  const docs = when ? data.passages.filter((p) => VALID(p, when)) : data.passages, bags = docs.map((p) => { const c = {}; for (const w of terms(`${p.title} ${p.text}`)) c[w] = (c[w] ?? 0) + 1; return c; });
  const size = bags.map((c) => Object.values(c).reduce((a, b) => a + b, 0)), mean = size.reduce((a, b) => a + b, 0) / docs.length, wanted = [...new Set(terms(question))];
  const idf = Object.fromEntries(wanted.map((w) => { const n = bags.filter((c) => c[w]).length; return [w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))]; }));
  return docs.map((p, i) => ({ p, s: wanted.reduce((a, w) => a + (bags[i][w] ? (idf[w] * bags[i][w] * 2.2) / (bags[i][w] + 1.2 * (0.25 + (0.75 * size[i]) / mean)) : 0), 0) }))
    .filter((r) => r.s > 0).sort((a, b) => b.s - a.s || neutral(a.p.id) - neutral(b.p.id)).map((r) => r.p);
}
