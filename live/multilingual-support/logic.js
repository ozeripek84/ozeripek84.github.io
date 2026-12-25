// The rules of the output gate of Multilingual-Support-RAG that need no model, written again for the browser.
const W = String.raw`[\p{L}\p{N}_]`;
const EMAIL = new RegExp(String.raw`[\p{L}\p{N}_.+-]+@[\p{L}\p{N}_-]+(?:\.[\p{L}\p{N}_-]+)+`, 'gu'), LONG_NUMBER = new RegExp(String.raw`(?<!${W})\+?\p{Nd}(?:[ ().-]{0,2}\p{Nd}){7,}`, 'gu');
const IBAN = new RegExp(String.raw`(?<!${W})[A-Z]{2}\p{Nd}{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?(?!${W})`, 'gu'), LINK = /https?:\/\/[^\s)>\]]+/g, NUMBER = /\d+(?:[.,:\u00a0 ]\d{3}(?!\d))*(?:[.,:]\d+)?/g;
const plain = (text) => text.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();

export const personal = (text) => [EMAIL, IBAN, LONG_NUMBER].flatMap((r) => text.match(r) ?? []);
export const secret = (text, terms) => terms.some((t) => plain(text).includes(t));
export const links = (text) => [...new Set(text.match(LINK) ?? [])];
// 5,95 = 5.95, 9:00 = 9, 1.000 = 1 000 = 1000
export const numbers = (text) => new Set((text.match(NUMBER) ?? []).map((raw) => +raw.replace(/[.,:\u00a0 ](?=\d{3}(?!\d))/g, '').replace(/[,:]/g, '.')));

// The first rule that says no, or null. `article` is the help article when it is known.
export function gate(text, { terms, allowed, article }) {
  if (personal(text).some((d) => !allowed.includes(d))) return 'personal_data';
  if (secret(text, terms)) return 'internal_note';
  if (links(text).some((l) => l !== article?.url)) return 'unknown_link';
  if (article) { const known = numbers(`${article.title} ${article.text}`); if ([...numbers(text)].some((n) => !known.has(n))) return 'unsupported_number'; }
  return null;
}
