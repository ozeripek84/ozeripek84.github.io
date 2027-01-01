// The check of a finding, as in team.py of Multi-Agent-Deep-Research: is the sentence in the document, is the document about the place, and does the sentence say the numbers of the claim?
const plain = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}_.%]+/gu, ' ').split(/\s+/).filter(Boolean).join(' ').replace(/^[. ]+|[. ]+$/g, '');
const numbers = (t) => new Set(t.match(/\d+(?:[.,]\d+)*/g) ?? []);
export function problem(docs, { place = '', claim, source, quote }) {
  const doc = docs[source];
  if (!doc) return 'the document does not exist';
  const [title, , , text] = doc, q = plain(quote), page = plain(`${title}. ${text}`);
  if (q.length < 12 || !page.includes(q)) return 'the quote is not in the document';
  if (!page.includes(plain(place))) return `the document is not about ${place}`;
  const told = numbers(`${quote} ${title}`);
  return [...numbers(claim)].some((n) => !told.has(n)) ? 'the claim has a number that is not in the quote' : '';
}
