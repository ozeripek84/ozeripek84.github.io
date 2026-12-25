// Compares the browser versions with the answers of the Python projects: node tools/demos/check.mjs access=<file> law=<file>
import { readFileSync } from 'fs';
const read = (f) => JSON.parse(readFileSync(f, 'utf8')), here = (f) => new URL(`../../demos/${f}`, import.meta.url), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const files = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
let bad = 0;
const report = (name, n, wrong) => { bad += wrong.length; console.log(`${name}: ${n} compared, ${wrong.length} different`); for (const w of wrong.slice(0, 5)) console.log('  ', JSON.stringify(w).slice(0, 400)); };

if (files.access) {
  const { ask, mayRead, mask } = await import(here('access/access.js')), data = read(here('access/data.json')), want = read(files.access), wrong = [], id = (l) => l.map((d) => d.id);
  for (const r of want.rows) {
    const who = data.users[r.user];
    if (r.readable) { const got = id(data.docs.filter((d) => mayRead(who, d))).sort(); if (!same(got, r.readable)) wrong.push({ ...r, got }); continue; }
    const on = ask(data, who, r.question, true), off = ask(data, who, r.question, false);
    const got = { found: r.found.filter((i) => id([...on.given, ...on.held]).includes(i)), n: on.given.length + on.held.length, held: id(on.held), denied: id(on.denied), open: id(off.given) };
    const order = same(id(on.given), r.found.filter((i) => !r.held.includes(i)));
    if (!order || got.n !== r.found.length || !same(got.found, r.found) || !same(got.held, r.held) || !same(got.denied, r.denied) || !same(got.open, r.open)) wrong.push({ ...r, got });
  }
  for (const d of data.docs) if (mask(d.body, data.mailboxes) !== want.masked[d.id]) wrong.push({ id: d.id, got: mask(d.body, data.mailboxes) });
  report('access', want.rows.length + data.docs.length, wrong);
}

if (files.law) {
  const { day, search, VALID } = await import(here('law/law.js')), data = read(here('law/data.json')), want = read(files.law), wrong = [];
  for (const [text, today, d] of want.days) if (day(text, today) !== d) wrong.push({ text, today, want: d, got: day(text, today) });
  // not a comparison: how often the word search of the demo puts the right wording first on the project's own questions
  const hit = (when) => want.asked.filter(([text, d, chain]) => { const p = search(data, text, when && d)[0]; return p && p.chain === chain && VALID(p, d); }).length;
  console.log(`law: right wording first with the day ${hit(true)}, without it ${hit(false)}, of ${want.asked.length} questions`);
  for (const [text, d, chain] of want.asked) { const p = search(data, text, d)[0]; if (process.env.SHOW && p?.chain !== chain) console.log('  ', text, '->', p?.id); }
  for (const [id, when, ok] of want.valid) if (VALID(data.passages.find((p) => p.id === id), when) !== ok) wrong.push({ id, when, ok });
  report('law', want.days.length + want.valid.length, wrong);
}
process.exit(bad ? 1 : 0);
