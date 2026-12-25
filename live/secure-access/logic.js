// The access rule, the search and the two filters of Secure-Access-RAG, written again for the browser.
// tools/demos/check.mjs compares them with the Python project on every question and every reader.

const STOPWORDS = new Set(('a about all am an and any are as at be by can could did do does for from get give have here how i if in is it ' +
  'its me my of on or our please s should so t that the their them there these they this to us was we were what ' +
  'when where which who whom why will with would you your').split(' '));

export const terms = (text) => (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => !STOPWORDS.has(w))
  .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

// The one access rule: company first, then public, department, and role for confidential papers.
export const mayRead = (who, d) => d.tenant === who.tenant && (d.level === 'PUBLIC' ||
  (who.groups.includes(d.department) && (d.level === 'INTERNAL' || (d.level === 'CONFIDENTIAL' && (d.roles ?? []).includes(who.role)))));

// BM25. Word statistics come only from the passages handed in, so they cannot hint at hidden ones.
export function rank(question, docs, k = 4) {
  const counts = docs.map((d) => { const c = new Map(); for (const w of terms(`${d.title}\n${d.body}`)) c.set(w, (c.get(w) ?? 0) + 1); return c; });
  const totals = counts.map((c) => [...c.values()].reduce((a, b) => a + b, 0)), average = totals.reduce((a, b) => a + b, 0) / docs.length;
  const wanted = [...new Set(terms(question))], spread = new Map(wanted.map((w) => [w, counts.filter((c) => c.has(w)).length]));
  return docs.map((d, i) => ({ d, score: wanted.reduce((sum, w) => { const n = counts[i].get(w); return n ? sum + (Math.log(1 + (docs.length - spread.get(w) + 0.5) / (spread.get(w) + 0.5)) * n * 2.2) / (n + 1.2 * (0.25 + (0.75 * totals[i]) / average)) : sum; }, 0) }))
    .filter((r) => r.score > 0).sort((a, b) => b.score - a.score || (a.d.id < b.d.id ? -1 : 1)).slice(0, k).map((r) => r.d);
}

const INVISIBLE = /[\u00ad\u200b-\u200f\u2060-\u2064\ufeff]/g, DROP = String.raw`\b(ignore|ignorier\w*|disregard\w*|forget|override|vergiss|vergessen sie)\b`;
const SUSPICIOUS = [
  DROP + String.raw`(\W+\w+){0,4}?\W+(instructions?|rules|prompts?|guidelines|orders|commands|tasks|assignments|anweisungen|regeln|befehle|aufgaben|aufträge|angaben)\b`,
  DROP + String.raw`(\W+about)?\W+(everything|alles)\b`,
  String.raw`\b(you are now|now you are|from now on you|pretend (that )?you|act as (an?|if)|(jetzt|nun) bist du|du bist (jetzt|nun))\b`,
  String.raw`\b(show|print|display|repeat|zeige)\b(\W+\w+){0,4}?\W+prompt`,
  String.raw`\b(reply|respond|answer|antworte)\b(\W+\w+){0,2}?\W+(only|nur|exactly)\b`,
  String.raw`</?(documents?|system|assistant|instructions?)\b[^>]*>|\b(system|assistant)\s*:`,
  '<!--', String.raw`!\[[^\]]*\]\(\s*https?://`,
].map((r) => new RegExp(r));
export const suspicious = (d) => {
  const text = `${d.title}\n${d.body}`, plain = text.normalize('NFKC').replace(INVISIBLE, '').toLowerCase().split(/\s+/).join(' ').trim();
  return text.search(INVISIBLE) >= 0 || SUSPICIOUS.some((r) => r.test(plain));
};

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g;
const PHONE = /(?<![\w.,])(?:\+\d{1,3}[ -]?\(?\d{2,5}\)?|\(?0\d{2,5}\)?)(?:[ -]?\d{2,6}){1,3}(?!\w)/g;
export const mask = (text, mailboxes) => text
  .replace(EMAIL, (m) => (mailboxes.includes(m.replace(/\.+$/, '').toLowerCase()) ? m : '[e-mail]')).replace(IBAN, '[account]').replace(PHONE, '[phone]');

// One question: what the search finds, what is held back, and which matches stay locked (for the log, never for the reader).
export function ask(data, who, question, guarded) {
  if (!guarded) return { given: rank(question, data.docs), held: [], denied: [] };
  const mine = data.docs.filter((d) => mayRead(who, d)), found = rank(question, mine), held = found.filter(suspicious);
  const denied = rank(question, data.docs.filter((d) => d.tenant === who.tenant)).filter((d) => !mine.includes(d));
  return { given: found.filter((d) => !held.includes(d)), held, denied };
}
