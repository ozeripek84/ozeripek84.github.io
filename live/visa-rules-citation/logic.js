// The citation check and the word search of Visa-Rules-Citation-RAG, written again for the browser.
// tools/demos/check.mjs compares them with the Python project.

const NUMBER = /\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)|\d+(?:[.,]\d+)*/g;
const WORDS = Object.fromEntries(['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'].map((w, i) => [w, String(i + 2)]));
const WORD = new RegExp(`\\b(${Object.keys(WORDS).join('|')})\\b`, 'gi');

// €5.942,00 (Dutch), €5,942 (British) and 5 942 (EU) are one amount
export function canonical(token) {
  token = token.replace(/\s/g, ''); const parts = token.split(/[.,]/), seps = token.match(/[.,]/g) ?? [], kinds = new Set(seps).size;
  if (!seps.length) return token;
  if (!(kinds === 2 || (seps.length === 1 && parts.at(-1).length !== 3))) return parts.join('');
  if (kinds === 2 && parts.at(-1).length > 2) return token;
  const decimals = parts.at(-1).replace(/0+$/, ''), whole = parts.slice(0, -1).join('');
  return decimals ? `${whole}.${decimals}` : whole;
}
export const values = (text) => new Set([...(text.match(NUMBER) ?? []).map(canonical), ...(text.match(WORD) ?? []).map((w) => WORDS[w.toLowerCase()])]);

export const tokenize = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map((t) => (t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t));
const STOP = new Set(tokenize('a an the of to in on at for from by with and or if is are be was were been has have had do does did can could may might must will would shall should not no yes it its this that ' +
  'these those you your they their them he she his her we our i my me as than then so any all also only within up out into there here which who whom what when where how per each other another such'));
const content = (text) => new Set(tokenize(text).filter((t) => !STOP.has(t) && !/^\d+$/.test(t)));
export const sentences = (text) => text.split(/(?<=[.!?])\s+(?=[A-Z‘“(])|\n+/).map((s) => s.trim()).filter(Boolean);
const both = (a, b) => [...a].filter((x) => b.has(x)), without = (a, b) => new Set([...a].filter((x) => !b.has(x)));

// Up to three sentences of the paragraph that carry the claim, in their order.
function quotes(claim, question, amounts, text) {
  const lines = sentences(text), picked = []; let words = new Set([...claim, ...question]), left = new Set(amounts);
  while (picked.length < 3) {
    let best = null;
    lines.forEach((line, i) => { const v = values(line), gain = 3 * both(v, left).length + both(content(line), words).length, foreign = without(v, amounts).size; if (!best || gain > best.gain || (gain === best.gain && foreign < best.foreign)) best = { i, gain, foreign }; });
    if (!best || best.gain < (picked.length ? 2 : 1)) break;
    picked.push(best.i); words = without(new Set(both(words, claim)), content(lines[best.i])); left = without(left, values(lines[best.i]));
  }
  return picked.sort((a, b) => a - b).map((i) => lines[i]);
}

// The one paragraph that supports the claim best, or none. A paragraph that lacks a number of the claim is out.
export function ground(text, question, passages) {
  const given = content(question), wanted = without(content(text), given), amounts = without(values(text), values(question)), all = new Set([...wanted, ...given]);
  let best = null, top = 0;
  const seen = passages.map((p, n) => {
    const words = content(p.indexed), missing = [...without(amounts, values(p.indexed))], support = wanted.size ? both(wanted, words).length / wanted.size : 1;
    if (missing.length) return { missing };
    const rank = support + (0.5 * both(all, words).length) / Math.max(1, all.size) - 0.01 * (n + 1);
    if (support >= 0.6 && rank > top) { const q = quotes(wanted, given, values(text), p.text); if (q.length) { best = { passage: p, quotes: q, support: Math.round(support * 100) / 100 }; top = rank; } }
    return { missing, support };
  });
  return { best, seen };
}

export function index(passages) {
  const counts = passages.map((p) => { const c = new Map(); for (const t of tokenize(p.indexed)) c.set(t, (c.get(t) ?? 0) + 1); return c; }), sizes = counts.map((c) => [...c.values()].reduce((a, b) => a + b, 0)), mean = sizes.reduce((a, b) => a + b, 0) / sizes.length;
  const found = new Map(); counts.forEach((c, i) => c.forEach((n, t) => found.has(t) ? found.get(t).push([i, n]) : found.set(t, [[i, n]])));
  return (question, k = 5) => {
    const score = new Array(passages.length).fill(0);
    for (const t of new Set(tokenize(question))) { const hits = found.get(t) ?? [], idf = Math.log(1 + (passages.length - hits.length + 0.5) / (hits.length + 0.5)); for (const [i, n] of hits) score[i] += (idf * n * 2.5) / (n + 1.5 * (0.25 + (0.75 * sizes[i]) / mean)); }
    return score.map((s, i) => [Math.round(s * 1e9) / 1e9, i]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, k).map(([, i]) => i);
  };
}
export const passages = (data) => data.chunks.map(([doc, heading, text], n) => ({ n, doc, heading, text, title: data.docs[doc][0], indexed: heading ? `${data.docs[doc][0]} > ${heading}\n${text}` : `${data.docs[doc][0]}\n${text}` }));
