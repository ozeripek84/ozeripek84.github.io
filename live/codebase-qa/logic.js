// The question rules, the call list and the word search of Codebase-QA-RAG, written again for the browser.
// In the project SQLite does the word search; here it is the same formula and the same word stems.

const STOP = new Set(('a about all am an and any are as at be by can could did do does for from get gets give had has have here how i if in into is it its me my of on one or own should so than that the their them then there these ' +
  'they this to was we were what when where which who whose why will with would you your code function class defined').split(' '));

// Porter's stemmer (1980), as in SQLite: "calls", "called" and "calling" are one word.
export function stem(w) {
  if (w.length < 3 || w.length > 64) return w;
  const vowel = (s, i) => 'aeiou'.includes(s[i]) || (s[i] === 'y' && i > 0 && !vowel(s, i - 1)), has = (s) => [...s].some((_, i) => vowel(s, i));
  const m = (s) => { let n = 0; for (let i = 1; i < s.length; i++) if (vowel(s, i - 1) && !vowel(s, i)) n++; return n; };
  const double = (s) => s.length > 1 && s.at(-1) === s.at(-2) && !vowel(s, s.length - 1), cvc = (s) => { const n = s.length - 1; return n >= 2 && !vowel(s, n) && vowel(s, n - 1) && !vowel(s, n - 2) && !'wxy'.includes(s[n]); };
  const swap = (list, least) => { for (const [end, put] of list) if (w.endsWith(end)) { const base = w.slice(0, -end.length); if (m(base) > least) w = base + put; return; } };
  if (w.endsWith('sses') || w.endsWith('ies')) w = w.slice(0, -2); else if (w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  if (w.endsWith('eed')) { if (m(w.slice(0, -3)) > 0) w = w.slice(0, -1); }
  else { const end = ['ed', 'ing'].find((e) => w.endsWith(e) && has(w.slice(0, -e.length))); if (end) { w = w.slice(0, -end.length); if (/(at|bl|iz)$/.test(w)) w += 'e'; else if (double(w) && !'lsz'.includes(w.at(-1))) w = w.slice(0, -1); else if (m(w) === 1 && cvc(w)) w += 'e'; } }
  if (w.endsWith('y') && has(w.slice(0, -1))) w = `${w.slice(0, -1)}i`;
  swap([['ational', 'ate'], ['tional', 'tion'], ['enci', 'ence'], ['anci', 'ance'], ['izer', 'ize'], ['logi', 'log'], ['bli', 'ble'], ['alli', 'al'], ['entli', 'ent'], ['eli', 'e'], ['ousli', 'ous'], ['ization', 'ize'], ['ation', 'ate'], ['ator', 'ate'], ['alism', 'al'], ['iveness', 'ive'], ['fulness', 'ful'], ['ousness', 'ous'], ['aliti', 'al'], ['iviti', 'ive'], ['biliti', 'ble']], 0);
  swap([['icate', 'ic'], ['ative', ''], ['alize', 'al'], ['iciti', 'ic'], ['ical', 'ic'], ['ful', ''], ['ness', '']], 0);
  for (const end of ['al', 'ance', 'ence', 'er', 'ic', 'able', 'ible', 'ant', 'ement', 'ment', 'ent', 'ion', 'ou', 'ism', 'ate', 'iti', 'ous', 'ive', 'ize']) if (w.endsWith(end)) { const base = w.slice(0, -end.length); if (m(base) > 1 && (end !== 'ion' || /[st]$/.test(base))) w = base; break; }
  if (w.endsWith('e')) { const base = w.slice(0, -1); if (m(base) > 1 || (m(base) === 1 && !cvc(base))) w = base; }
  if (m(w) > 1 && double(w) && w.endsWith('l')) w = w.slice(0, -1);
  return w;
}

const splitNames = (text) => `${text}\n${text.replace(/(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|_/g, ' ')}`;
export const queryWords = (question) => [...new Set(splitNames(question).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])].filter((w) => !STOP.has(w) && w.length > 1);
// Words that can only be names from code: with _, with a capital inside, or followed by ()
export const namesIn = (question) => [...question.matchAll(/(?<![\w-])([A-Za-z_]\w*(?:\.\w+)*)(\(\))?(?![\w-])/g)].filter(([, n, call]) => call || n.includes('_') || n.includes('.') || /[a-z][A-Z]|[A-Z]{2,}[a-z]/.test(n)).map(([, n]) => n);
const CALLERS = /\b(who|what|which \w+) (calls?|uses?)\b|\bwhere (is|are) .+ (called|used)\b|\bcallers? of\b/i, last = (n) => n.split('.').at(-1);
const unpack = (ids) => { let at = 0; return ids.map((d) => (at += d)); };

export function open(data) {
  const pieces = data.pieces.map(([p, symbol, start, end], id) => ({ id, path: data.paths[p], symbol, start, end })), names = new Set(data.names.split(' ')), order = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.start - b.start);
  const size = new Array(pieces.length).fill(0), words = new Map(Object.entries(data.words).map(([w, [ids, counts]]) => { ids = unpack(ids); ids.forEach((i, k) => { size[i] += counts[k]; }); return [w, [ids, counts]]; })), mean = size.reduce((a, b) => a + b, 0) / size.length;
  const calls = new Map(Object.entries(data.calls).map(([n, ids]) => [n, unpack(ids)]));
  const known = (name) => names.has(last(name).toLowerCase());
  const named = (name) => pieces.filter((p) => p.symbol === name || p.symbol.toLowerCase().endsWith(`.${name.toLowerCase()}`)).sort((a, b) => a.symbol.length - b.symbol.length || order(a, b));
  const callers = (name) => { const own = new RegExp(`\\.${last(name).replaceAll('_', '.')}$`, 'i'); return (calls.get(last(name)) ?? []).map((i) => pieces[i]).filter((p) => p.symbol !== last(name) && !own.test(p.symbol)).sort(order); };
  const byWords = (question) => {
    const score = new Map();
    for (const w of queryWords(question)) { const [ids, counts] = words.get(stem(w)) ?? [[], []], idf = Math.max(Math.log((pieces.length - ids.length + 0.5) / (ids.length + 0.5)), 1e-6); ids.forEach((i, k) => score.set(i, (score.get(i) ?? 0) + (idf * counts[k] * 2.2) / (counts[k] + 1.2 * (0.25 + (0.75 * size[i]) / mean)))); }
    return [...score].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 30).map(([i]) => pieces[i]);
  };
  const callsOf = (piece) => [...calls].filter(([n, ids]) => ids.includes(piece.id) && named(n).length).map(([n]) => n);
  const ask = (question) => {
    const found = namesIn(question), unknown = found.filter((n) => !known(n));
    if (unknown.length) return { kind: 'not found', unknown, hits: [] };
    if (found.length && CALLERS.test(question)) return { kind: 'callers', unknown: [], name: found[0], hits: callers(found[0]).slice(0, 10) };
    const hits = [...new Set([...found.flatMap((n) => named(n).slice(0, 3)), ...byWords(question)])].slice(0, 5);
    return { kind: hits.length ? 'code' : 'not found', unknown: [], hits, name: found[0] };
  };
  return { pieces, ask, named, callers, callsOf, known };
}
