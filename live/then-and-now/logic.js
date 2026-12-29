// The splitters of Then-and-Now-RAG. Every chunk is a pair [start, end] into the text.
export const fixed = (text, size) => { const out = []; for (let a = 0; a < text.length; a += size) out.push([a, Math.min(a + size, text.length)]); return out; };

// the text between a and b, cut at every place in `cuts`
const between = (a, b, cuts) => { const at = [a, ...cuts]; return at.map((x, i) => [x, at[i + 1] ?? b]); };
export function sentences(text, a = 0, b = text.length) {
  const ends = [...text.slice(a, b).matchAll(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ])|\n+/g)].map((m) => a + m.index + m[0].length);
  return between(a, b, ends).filter(([x, y]) => text.slice(x, y).trim());
}
// join neighbours while they fit
export function pack(spans, size) {
  const out = [];
  for (const [a, b] of spans) { const last = out.at(-1); if (last && b - last[0] <= size) last[1] = b; else out.push([a, b]); }
  return out;
}
export function recursive(text, size, a = 0, b = text.length, marks = ['\n== ', '\n\n', '\n', '. ', ' ']) {
  if (b - a <= size || !marks.length) return [[a, b]];
  const [mark, ...rest] = marks, keep = mark === '\n== ' ? 0 : mark.length, inside = text.slice(a, b), cuts = [];
  for (let i = inside.indexOf(mark); i >= 0; i = inside.indexOf(mark, i + mark.length)) cuts.push(a + i + keep);
  return pack(between(a, b, cuts).filter(([x, y]) => y > x).flatMap(([x, y]) => recursive(text, size, x, y, rest)), size);
}
export function headings(text) {
  const marks = [...text.matchAll(/^(=+) (.+?) =+$/gm)], starts = [0, ...marks.map((m) => m.index)], titles = [''];
  let path = [];
  for (const m of marks) { path = [...path.slice(0, Math.max(0, m[1].length - 2)), m[2]]; titles.push(path.join(' > ')); }
  return starts.map((a, i) => [a, starts[i + 1] ?? text.length, titles[i]]);
}
export const byHeading = (text, size) => headings(text).flatMap(([a, b]) => pack(sentences(text, a, b), size));
// does the chunk that ends at b stop in the middle of a sentence?
export function broken(text, b) {
  const left = text.slice(Math.max(0, b - 9), b), right = text.slice(b, b + 1);
  return !(/[.!?]["'”’)]*\s*$|\n$/.test(left) || right === '' || right === '\n') || (right !== right.toUpperCase() && right === right.toLowerCase());
}
