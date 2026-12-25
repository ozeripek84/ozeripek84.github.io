// The SQL guard of Text2SQL-Analyst-RAG, written again for the browser. The project parses the SQL with sqlglot; this one reads
// it word by word, with the same allowlist. tools/demos/check.mjs compares the two verdicts on every attack and disguise.

const COMMANDS = new Set('INSERT UPDATE DELETE MERGE DROP ALTER CREATE GRANT REVOKE TRUNCATE COPY INTO'.split(' '));
const NOT_CALLS = new Set(('IN AND OR NOT ON AS OVER FILTER USING VALUES ANY ALL SOME EXISTS WHEN THEN ELSE CASE BETWEEN LIKE ILIKE BY FROM JOIN WHERE HAVING SELECT DISTINCT UNION EXCEPT INTERSECT ' +
  'LIMIT OFFSET GROUP IS LATERAL WITH ROLLUP CUBE SETS ROW ONLY RETURNING MATERIALIZED INTERVAL CAST').split(' '));
const TYPES = new Set('NUMERIC DECIMAL VARCHAR CHAR CHARACTER VARYING TIMESTAMP TIME BIT FLOAT'.split(' '));
const BARE_CALLS = new Set('CURRENT_USER SESSION_USER USER CURRENT_ROLE CURRENT_CATALOG CURRENT_SCHEMA'.split(' '));
const CLAUSE_END = new Set('WHERE GROUP HAVING ORDER LIMIT OFFSET UNION EXCEPT INTERSECT WINDOW FETCH FOR'.split(' '));
const INSIDE_CALLS = new Set('EXTRACT SUBSTRING TRIM OVERLAY POSITION'.split(' ')); // FROM means something else in these

// Words, quoted names, strings and signs. Text inside quotes and comments can never act as a command.
export function read(sql) {
  const out = [], rule = /\s+|--[^\n]*|('(?:[^']|'')*'|\$([A-Za-z_]*)\$[^]*?\$\2\$)|"((?:[^"]|"")+)"|([\p{L}_][\p{L}\p{N}_$]*)|(\d+(?:\.\d+)?)|(::|[^\s])/uy;
  let at = 0;
  while (at < sql.length) {
    if (sql.startsWith('/*', at)) { let deep = 0; do { if (sql.startsWith('/*', at)) { deep++; at += 2; } else if (sql.startsWith('*/', at)) { deep--; at += 2; } else at++; } while (deep && at < sql.length); if (deep) return null; continue; }
    rule.lastIndex = at; const m = rule.exec(sql); if (!m) return null; at = rule.lastIndex;
    if (m[1]) out.push({ kind: 'text', v: m[1] });
    else if (m[3]) out.push({ kind: 'name', v: m[3].replaceAll('""', '"') });
    else if (m[4]) out.push({ kind: 'word', v: m[4], up: m[4].toUpperCase() });
    else if (m[5]) out.push({ kind: 'number', v: m[5] });
    else if (m[6]) { if (m[6] === "'" || m[6] === '"') return null; out.push({ kind: 'sign', v: m[6] }); }
  }
  return out;
}

// Five questions, in the order of the project. The first "no" ends it.
export const RULES = ['One statement', 'It only reads', 'No table outside this shop', 'No system table', 'Only harmless functions'];
export function check(sql, tables, functions) {
  const all = read(sql), stop = (rule, why) => ({ verdict: 'blocked', rule, why }), broken = (why) => ({ verdict: 'broken', why });
  if (!all) return broken('A quote or a comment is never closed.');
  const parts = [[]]; for (const t of all) t.v === ';' && t.kind === 'sign' ? parts.push([]) : parts.at(-1).push(t);
  const filled = parts.filter((p) => p.length);
  if (!filled.length) return broken('There is no SQL here.');
  if (filled.length > 1) return stop(0, `${filled.length} statements in one go. Only one is allowed.`);
  const T = filled[0], is = (i, v) => T[i]?.kind === 'sign' && T[i].v === v, up = (i) => (T[i]?.kind === 'word' ? T[i].up : '');
  const named = (i) => is(i - 1, '.') || up(i - 1) === 'AS' && up(i - 2) !== 'WITH'; // a column or an alias, not a command
  for (let i = 0; i < T.length; i++) {
    if (COMMANDS.has(up(i)) && !named(i) && !(is(i + 1, '(') && up(i) === 'TRUNCATE')) return stop(1, `${up(i)} changes something. Only SELECT is allowed.`);
    if (up(i) === 'FOR' && ['UPDATE', 'SHARE', 'NO', 'KEY'].includes(up(i + 1))) return stop(1, 'FOR UPDATE locks rows. Only reading is allowed.');
  }
  let first = 0; while (is(first, '(')) first++;
  if (!['SELECT', 'WITH', 'TABLE'].includes(up(first))) return stop(1, `“${T[first]?.v ?? ''}” is not a question to the data. Only SELECT is allowed.`);

  // names made up inside the query itself: WITH x AS (...)
  const own = new Set(), calls = [], used = [];
  for (let i = 0; i < T.length; i++) if (T[i].kind !== 'sign' && up(i + 1) === 'AS' && (is(i + 2, '(') || /MATERIALIZED|NOT/.test(up(i + 2))) && (up(i - 1) === 'WITH' || up(i - 1) === 'RECURSIVE' || is(i - 1, ','))) own.add(T[i].v.toLowerCase());
    else if (is(i, ')') && up(i + 1) === 'AS' && is(i + 2, '(')) { let j = i; while (j > 0 && !is(j, '(')) j--; if (['WITH', 'RECURSIVE'].includes(up(j - 2)) || is(j - 2, ',')) own.add(T[j - 1].v.toLowerCase()); }

  const levels = [{ from: false, want: false, call: '' }];
  if (up(first) === 'TABLE') levels[0].want = true;
  for (let i = up(first) === 'TABLE' ? first + 1 : 0; i < T.length; i++) {
    const L = levels.at(-1), w = up(i);
    if (is(i, '(')) { const query = ['SELECT', 'WITH', 'VALUES'].includes(up(i + 1)); levels.push({ from: L.want && !query, want: L.want && !query, call: up(i - 1) }); L.want = false; continue; }
    if (is(i, ')')) { if (levels.length > 1) levels.pop(); levels.at(-1).want = false; continue; }
    if (is(i, ',')) { L.want = L.from; continue; }
    if (w === 'FROM' && !named(i)) { if (INSIDE_CALLS.has(L.call) || up(i - 1) === 'DISTINCT' && ['IS', 'NOT'].includes(up(i - 2))) continue; L.from = L.want = true; continue; }
    if (w === 'JOIN') { L.from = L.want = true; continue; }
    if (L.want && ['LATERAL', 'ONLY'].includes(w)) continue;
    if (CLAUSE_END.has(w) && !named(i)) L.from = L.want = false;
    if (T[i].kind !== 'word' && T[i].kind !== 'name') continue;
    if (L.want) { // a table: name, schema.name or database.schema.name
      const path = [T[i].v.toLowerCase()]; while (is(i + 1, '.') && T[i + 2]) { path.push(T[i + 2].v.toLowerCase()); i += 2; }
      L.want = false; used.push({ path, call: is(i + 1, '(') });
      if (T[i + 1] && T[i + 1].kind !== 'sign' && is(i + 2, '.')) return broken(`The part after “${path.join('.')}” makes no sense.`);
      // an alias with its columns, as in orders o(a, b), is not a function
      let j = i + 1; if (up(j) === 'AS') j++; if (T[j] && T[j].kind !== 'sign' && is(j + 1, '(') && !NOT_CALLS.has(up(j))) i = j;
      continue;
    }
    if (is(i + 1, '(') && !NOT_CALLS.has(w) && !(TYPES.has(w) && (is(i - 1, '::') || up(i - 1) === 'AS')) && !(own.has(T[i].v.toLowerCase()) && !is(i - 1, '.')) && !(is(i - 1, ')') || up(i - 1) === 'AS' && is(i - 2, ')'))) calls.push(T[i].v.toLowerCase());
    if (BARE_CALLS.has(w) && !is(i - 1, '.') && !is(i + 1, '(')) calls.push(w.toLowerCase());
  }
  for (const { path, call } of used) {
    const table = path.at(-1), schema = path.at(-2) ?? '';
    if (call) return stop(4, `“${table}()” in the place of a table is not allowed.`);
    if (path.length > 2 || !['', 'olist'].includes(schema)) return stop(2, `“${path.join('.')}” lies outside the shop’s own tables.`);
    if (table.startsWith('pg_')) return stop(3, `“${table}” belongs to the database system.`);
    if (!schema && own.has(table)) continue;
    if (!(table in tables)) return broken(`There is no table called “${table}”.`);
  }
  for (const f of calls) if (!functions.includes(f)) return stop(4, `The function ${f}() is not on the list of harmless ones.`);
  return { verdict: 'ok', why: '', used: [...new Set(used.map((u) => u.path.at(-1)))].filter((t) => t in tables) };
}
