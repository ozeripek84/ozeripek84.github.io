// Compares the browser versions with the answers of the Python projects: node tools/demos/check.mjs access=<file> law=<file> sql=<file> visa=<file> lab=yes lang=<file> code=<file> gate=<file> memory=<file> finance=<file> brief=<file> agent=<file> api=<file> cut=<file> mission=<file> support=<file> triage=<file> desk=<file> research=<file>
import { readFileSync } from 'fs';
const read = (f) => JSON.parse(readFileSync(f, 'utf8')), here = (f) => new URL(`../../live/${f}`, import.meta.url), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const files = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
let bad = 0;
const report = (name, n, wrong) => { bad += wrong.length; console.log(`${name}: ${n} compared, ${wrong.length} different`); for (const w of wrong.slice(0, +(process.env.SHOW ?? 5))) console.log('  ', JSON.stringify(w).slice(0, 400)); };

if (files.access) {
  const { ask, mayRead, mask } = await import(here('secure-access/logic.js')), data = read(here('secure-access/data.json')), want = read(files.access), wrong = [], id = (l) => l.map((d) => d.id);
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
  const { day, search, VALID } = await import(here('knowledge-freshness/logic.js')), data = read(here('knowledge-freshness/data.json')), want = read(files.law), wrong = [];
  for (const [text, today, d] of want.days) if (day(text, today) !== d) wrong.push({ text, today, want: d, got: day(text, today) });
  // not a comparison: how often the word search of the demo puts the right wording first on the project's own questions
  const hit = (when) => want.asked.filter(([text, d, chain]) => { const p = search(data, text, when && d)[0]; return p && p.chain === chain && VALID(p, d); }).length;
  console.log(`law: right wording first with the day ${hit(true)}, without it ${hit(false)}, of ${want.asked.length} questions`);
  for (const [text, d, chain] of want.asked) { const p = search(data, text, d)[0]; if (process.env.SHOW && p?.chain !== chain) console.log('  ', text, '->', p?.id); }
  for (const [id, when, ok] of want.valid) if (VALID(data.passages.find((p) => p.id === id), when) !== ok) wrong.push({ id, when, ok });
  report('law', want.days.length + want.valid.length, wrong);
}
if (files.support) { // the refund rule: every customer, every order, 46 days
  const { decide, plus } = await import(here('customer-support/logic.js')), data = read(here('customer-support/data.json')), want = read(files.support);
  report('support', want.length, want.map(([day, who, order, verdict]) => ({ day, who, order, verdict, got: decide(data, who, order, plus(data.today, day)) })).filter((r) => r.got !== r.verdict));
}
if (files.triage) { // every incident, every service and every cause, with one service open and with all of them
  const { problem } = await import(here('ai-incident-triage/logic.js')), { rows, calls } = read(here('ai-incident-triage/data.json')), want = read(files.triage);
  report('triage', want.length, want.map(([n, seen, s, cause, verdict]) => ({ n, seen, s, cause, verdict, got: problem(rows[n].shop, seen === 'all' ? Object.keys(calls) : [s], s, cause) })).filter((r) => r.got !== r.verdict));
}
if (files.desk) { // every invoice, and forty changed copies of each
  const { audit } = await import(here('enterprise-document/logic.js')), data = read(here('enterprise-document/data.json')), want = read(files.desk);
  report('desk', want.length, want.map(([n, bill, faults]) => ({ n, faults, got: audit(data, bill, data.bills[n].file).map((f) => [f.fault, f.text, f.file]) })).filter((r) => !same(r.got, r.faults)));
}
if (files.research) { // every recorded finding, and sentences of the library that were spoiled by chance
  const { problem } = await import(here('multi-agent-deep/logic.js')), { docs } = read(here('multi-agent-deep/data.json')), want = read(files.research);
  report('research', want.length, want.map(([finding, verdict]) => ({ finding, verdict, got: problem(docs, finding) })).filter((r) => r.got !== r.verdict));
}
if (files.cut) { // every article, cut in three ways and five sizes: the same places, and the same share of broken sentences
  const logic = await import(here('then-and-now/logic.js')), want = read(files.cut), wrong = [];
  for (const [name, size, way, spans, share] of want.rows) { const text = want.docs[name], got = logic[way](text, size), bad = got.filter(([, b]) => logic.broken(text, b)).length / got.length; if (!same(got, spans) || Math.abs(bad - share) > 1e-9) wrong.push({ name, size, way, pieces: spans.length, got: got.length, share, bad }); }
  report('cut', want.rows.length, wrong);
}
if (files.sql) {
  const { check } = await import(here('text2sql-analyst/logic.js')), data = read(here('text2sql-analyst/data.json')), want = read(files.sql);
  report('sql', want.length, want.map(([sql, verdict]) => ({ sql, verdict, got: check(sql, data.tables, data.functions) })).filter((r) => r.got.verdict !== r.verdict));
}
if (files.visa) {
  const { ground, index, passages } = await import(here('visa-rules-citation/logic.js')), all = passages(read(here('visa-rules-citation/data.json'))), want = read(files.visa), find = index(all), wrong = [];
  for (const [q, text, hits, chunk, quotes, support] of want.ground) { const { best } = ground(text, q, hits.map((i) => all[i])); if ((best?.passage.n ?? null) !== chunk || !same(best?.quotes ?? null, quotes) || (best?.support ?? null) !== support) wrong.push({ q, text, chunk, quotes, support, got: best && [best.passage.n, best.quotes, best.support] }); }
  for (const [q, top] of want.search) if (!same(find(q), top)) wrong.push({ q, top, got: find(q) });
  report('visa', want.ground.length + want.search.length, wrong);
}
if (files.lab) { // the redraws of the browser against the intervals the project published
  const { dice, mean, range, redraw } = await import(here('hybrid-retrieval-lab/logic.js')), { sets } = read(here('hybrid-retrieval-lab/data.json')), wrong = []; let n = 0;
  for (const [name, s] of Object.entries(sets)) {
    for (const [m, v] of Object.entries(s.means ?? {})) { n++; if (Math.abs(mean(s.scores[m]) - v) > 6e-5) wrong.push({ name, m, v, got: mean(s.scores[m]) }); }
    for (const c of s.project ?? []) { n++; const gains = s.scores[c.a].map((v, i) => v - s.scores[c.b][i]), roll = dice(1), [low, high] = range(Array.from({ length: 2000 }, () => redraw(gains, roll))); if (Math.abs(low - c.low) > 0.003 || Math.abs(high - c.high) > 0.003 || low * high > 0 !== c.low * c.high > 0) wrong.push({ name, ...c, got: [low, high] }); }
  }
  report('lab', n, wrong);
}
if (files.lang) {
  const { links, numbers, personal, secret } = await import(here('multilingual-support/logic.js')), data = read(here('multilingual-support/data.json')), want = read(files.lang), wrong = [], sort = (l) => [...l].sort(), num = (l) => [...l].map((n) => +n.toPrecision(6)).sort((a, b) => a - b);
  for (const [t, p, s, l, n] of want) { const got = [personal(t).sort(), secret(t, data.secret), sort(links(t)), num(numbers(t))]; if (!same(got, [p, s, l, num(n)])) wrong.push({ t, want: [p, s, l, n], got }); }
  report('lang', want.length, wrong);
}
if (files.code) {
  const { open, queryWords, stem } = await import(here('codebase-qa/logic.js')), index = open(read(here('codebase-qa/data.json'))), want = read(files.code), wrong = [];
  for (const [w, s] of Object.entries(want.stems)) if (stem(w) !== s) wrong.push({ w, s, got: stem(w) });
  for (const [q, s] of want.queries) if (queryWords(q).map((w) => `"${w}"`).join(' OR ') !== s) wrong.push({ q, s });
  for (const [q, kind, hits, unknown] of want.rows) { const r = index.ask(q), got = [r.kind, r.hits.map((h) => h.id), r.unknown.length ? [r.unknown.join(', ')] : []]; if (!same(got, [kind, hits, unknown])) wrong.push({ q, kind, hits, unknown, got }); }
  report('code', Object.keys(want.stems).length + want.queries.length + want.rows.length, wrong);
}
if (files.gate) {
  const { accuracy, compare, turned } = await import(here('evaluation-dashboard/logic.js')), sets = read(here('evaluation-dashboard/data.json')), rows = read(files.gate), wrong = [], close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1e-300, Math.abs(b));
  for (const [project, set, a, b, flips, gained, lost, p, verdict, share] of rows) {
    const s = sets.find((x) => x.project === project && x.set === set), after = [...s.runs[b].rows]; for (const i of flips) after[i] = turned(after[i]);
    const c = compare(s.runs[a].rows, after, s.groups); if (c.gained.length !== gained || c.lost.length !== lost || c.verdict !== verdict || !close(c.p, p) || !close(accuracy(after), share)) wrong.push({ project, a, b, flips, want: [gained, lost, p, verdict, share], got: [c.gained.length, c.lost.length, c.p, c.verdict, accuracy(after)] });
  }
  report('gate', rows.length, wrong);
}
if (files.memory) {
  const { amounts, day, iso, names, period, replaces } = await import(here('agent-memory/logic.js')), want = read(files.memory), wrong = [], sorted = (a) => a.map((x) => JSON.stringify(x)).sort();
  for (const [old, now, yes] of want.pairs) if (replaces(now, old).replaced !== yes) wrong.push({ old, now, yes });
  for (const [t, counted, named, days] of want.texts) {
    if (!same(sorted(amounts(t)), sorted(counted))) wrong.push({ t, counted, got: amounts(t) });
    if (!same(sorted([...names(t)]), sorted(named))) wrong.push({ t, named, got: [...names(t)] });
    for (const [at, p] of days) { const got = period(t, day(at))?.map(iso) ?? null; if (!same(got, p)) wrong.push({ t, at, p, got }); }
  }
  report('memory', want.pairs.length + want.texts.length * 6, wrong);
}
if (files.finance) {
  const { amount, result, signed } = await import(here('financial-reports-multimodal/logic.js')), want = read(files.finance), wrong = [];
  for (const [formula, values, unit, decimals, yes] of want.sums) {
    let got = null; try { got = result({ formula, unit, decimals }, values); } catch { /* refused */ }
    if (yes === null ? got !== null : !got || Math.abs(got.value - yes[0]) > 1e-9 * Math.abs(yes[0]) || got.text !== yes[1]) wrong.push({ formula, values, unit, yes, got });
  }
  for (const [p, v] of want.printed) if (amount(p) !== v && !(amount(p) === 0 && v === 0)) wrong.push({ p, v, got: amount(p) });
  for (const [n, v] of want.signs) if (signed(n, -5) !== v) wrong.push({ n, v });
  report('finance', want.sums.length + want.printed.length + want.signs.length, wrong);
}
if (files.brief) {
  const { missing } = await import(here('company-risk-brief/logic.js')), { rows } = read(here('company-risk-brief/data.json')), want = read(files.brief);
  report('brief', want.length, want.map(([i, text, out]) => ({ i, text, out, got: missing(text, rows[i]) })).filter((r) => !same(r.out, r.got)));
}
if (files.agent) {
  const { planner } = await import(here('defence-research-agentic/logic.js')), { plan, read: figures } = planner(read(here('defence-research-agentic/data.json'))), want = read(files.agent);
  report('agent', want.length * 2, want.flatMap(([q, steps, r]) => [same(plan(q), steps) ? 0 : { q, steps, got: plan(q) }, same(figures(q), r) ? 0 : { q, r, got: figures(q) }]).filter(Boolean));
}
if (files.api) { // the guards against Python, and the whole simulation against what the real service did in the same situations
  const { Breaker, RateLimit, SCENES, Service } = await import(here('production-api/logic.js')), data = read(here('production-api/data.json')), want = read(files.api), wrong = []; let n = 0;
  for (const [args, log] of want.limits) { const g = new RateLimit(...args); for (const [now, client, out] of log) { n++; const got = g.wait(client, now); if (Math.abs(got - out) > 1e-9) wrong.push({ args, now, client, out, got }); } }
  for (const [args, log] of want.breakers) { const g = new Breaker(...args); for (const [now, act, out, open] of log) { n++; const got = g[act](now) ?? null; if (got !== out || g.isOpen(now) !== open) wrong.push({ args, now, act, out, open, got }); } }
  report('api guards', n, wrong);
  const off = []; n = 0;
  for (const [name, m] of Object.entries(data.measured)) {
    const s = new Service(data); SCENES[name](s, data.questions); s.run(Infinity);
    const seen = name.startsWith('rate') ? s.readers.slice(1) : s.readers, count = (state) => seen.filter((r) => r.state === state).length, got = { asked: seen.length, answered: count('answered'), fallback: count('fallback'), not_found: count('not_found'), refused_429: count('refused'), http_errors: count('waiting'), model_calls: s.calls };
    for (const [k, v] of Object.entries(got)) if (m[k] != null || (v && k !== 'model_calls')) { n++; if ((m[k] ?? 0) !== v) off.push({ name, k, measured: m[k], got: v }); }
    if (m.seconds_for_all) { n++; if (Math.abs(s.now - m.seconds_for_all) > 0.15 * m.seconds_for_all) off.push({ name, measured: m.seconds_for_all, got: s.now }); }
  }
  report('api simulation against the measured service', n, off);
}
if (files.mission) {
  const { graph } = await import(here('mission-control/logic.js')), net = graph(read(here('mission-control/data.json'))), want = read(files.mission);
  report('mission', want.length, want.map(([a, b, both, way]) => ({ a, b, both, way, got: [net.shared(a, b), net.way(a, b)] })).filter((r) => !same(r.got, [r.both, r.way])));
}
process.exit(bad ? 1 : 0);
