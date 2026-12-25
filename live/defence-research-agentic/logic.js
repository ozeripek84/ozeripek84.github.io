// The planner of Defence-Research-Agentic-RAG (planner.py, figures.py) without its small tool classifier: it splits a question, chooses a tool for each part and links the parts.
const ASK = '(?:how|what|which|who|when|where|did|does|do|was|were|is|are|has|have|by how)', CHANGE = /by how (?:much|many)|difference|how much (?:more|less|higher|lower|larger)|percentage points/i;
const THAT_COUNTRY = '\\b(?:that|this|the host) (?:country|Ally|nation|member)\\b|\\bthe host\\b|(?<=which of )(?:them|these|those|the [\\p{L}\\p{N}_]+)\\b', TABLES = /\baccording to the (?:tables?|figures|data|spreadsheet)\b/i, BACK = /\b(that|this|these|those|it|them|they|its|their)\b|\bhow many\b/i;
const THE_HOST = /the (?:country|Ally|nation|member) (?:that|which) (hosted (?:[\p{L}\p{N}_'-]+ ){1,4}?summit)\b/iu, SPLIT = new RegExp(`\\?\\s+|(?<=[a-z%0-9])\\.\\s+(?=[A-Z])|;\\s+|,?\\s+and\\s+(?=${ASK}\\b)|,\\s+(?=${ASK}\\b)`);
const KEYWORDS = { share_of_gdp: 'GDP|Gross Domestic Product', equipment_share: 'equipment' }, TOTALS = ['NATO Europe and Canada', 'NATO Total'];
const EMPTY = /^(say|said|state|agree|decide|descri|mention|declar|communiqu|summit|concept|strateg|view|differ|compar|between|accord|repeat|reaffirm|announc|kind|need|under|happen|much|many)/i;
const SIGNS = [['<', /below|under|less than|short of|not (?:yet )?(?:reach|me+t)|fail|lower than|miss/i], ['>', /above|more than|over|exceed|higher than/i], ['>=', /at least|or more|minimum|reach|met\b|meet|achiev|fulfil/i]];
const safe = (t) => t.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&'), strip = (t, chars) => t.replace(new RegExp(`^[${chars}]+|[${chars}]+$`, 'g'), '');

export function planner({ documents, countries, last, labels, metrics, aliases, stop }) {
  const patterns = metrics.map(([m, p]) => [m, new RegExp(p, 'i')]), metric = (text) => patterns.find(([, p]) => p.test(text))?.[0] ?? null, skip = new Set([...stop, 'about', 'where', 'compare', 'allies', 'nato']);
  const named = (text) => documents.filter(([, , names]) => new RegExp(`\\b(?:${names})\\b`, 'i').test(text)).map(([id]) => id), title = (id) => documents.find(([d]) => d === id)[1];
  function land(text) { // totals first: "European Allies and Canada" is one group and does not name Canada
    const found = [];
    for (const c of [...countries].sort((a, b) => TOTALS.includes(b) - TOTALS.includes(a))) { const p = `(?<![\\p{L}\\p{N}_])${safe(c)}(?![\\p{L}\\p{N}_])${aliases[c] ? `|${aliases[c]}` : ''}`, m = text.match(new RegExp(p, 'u')); if (m) { found.push([m.index, c]); if (TOTALS.includes(c)) text = text.replace(new RegExp(p, 'gu'), (x) => ' '.repeat(x.length)); } }
    return found.sort((a, b) => a[0] - b[0]).map(([, c]) => c);
  }
  // a question about the tables becomes one fixed query; a text says why it cannot
  function read(q) {
    const m = metric(q); if (!m) return 'no figure in the tables matches this question';
    const years = [...q.matchAll(/\b((?:19|20)\d\d)\b(?! prices)/g)].map((x) => +x[1]), who = land(q), group = /\b(allies|ally|countries|country|members?|nations?|who)\b/i.test(q);
    const counting = !who.length && !m.startsWith('personnel') && /how many(?! (percentage|points|dollars|US|million|billion))/i.test(q); let compare = '', threshold = null;
    if (group || who.length || counting) compare = SIGNS.find(([, p]) => p.test(q))?.[0] ?? '';
    if (counting) compare ||= '>=';
    if (compare) { const n = [...q.replace(/\b(19|20)\d\d\b/g, '').matchAll(/(#\d|\d+(?:\.\d+)?)\s?(?:%|per ?cent)?/g)][0]?.[1]; if (n) threshold = n[0] === '#' ? n : +n; if (q.includes('or more') && threshold !== null) compare = '>='; }
    const several = who.length !== 1, is = (p) => p.test(q);
    const act = counting ? 'count' : is(/\b(highest|most|largest|biggest|top)\b/i) && several ? 'highest' : is(/\b(lowest|least|smallest)\b/i) && several && !compare ? 'lowest' : is(/\b(average|mean)\b/i) && !who.length ? 'average' : compare && !who.length ? 'list' : 'values';
    if (act === 'values' && threshold === null && !is(/^\W*(did|does|do|was|were|is|are|has|have)\b/i)) compare = '';
    if (act === 'values' && !who.length) return 'no Ally from the tables is named in the question';
    return [m, who, years.length ? years : [last], act, compare, threshold];
  }
  function topic(part) { // the words of a question without question words, document names and "say", "agree" ...
    for (const [, t, names] of documents) part = part.replace(new RegExp(`\\b(?:${names}|${safe(t)})\\b`, 'gi'), ' ');
    return (part.match(/(?<![\p{L}\p{N}_])[\p{L}_][\p{L}\p{N}_]+|(?<=\p{N})[\p{L}_][\p{L}\p{N}_]+/gu) ?? []).filter((w) => !skip.has(w.toLowerCase()) && !EMPTY.test(w));
  }
  function split(q) {
    const host = q.match(THE_HOST); if (host) q = `Who ${host[1]}? ${q.replaceAll(host[0], 'that country')}`;
    const parts = q.trim().split(SPLIT).map((p) => strip(p, ' ?.,')).filter((p) => p.split(/\s+/).filter(Boolean).length > 2); return parts.length ? parts : [q];
  }
  const country = (part) => new RegExp(THAT_COUNTRY, 'iu').test(part);
  const tabled = (part, docs) => TABLES.test(part) || (!(docs.length && /\baccording to\b/i.test(part)) && !!metric(part) && (typeof read(part) !== 'string' || country(part) || !docs.length));
  function figures(part, docs, before) {
    const start = before.length;
    if (country(part) && start) return [['figures', part.replace(new RegExp(THAT_COUNTRY, 'giu'), `#${start}`), []]];
    const r = read(part); if (typeof r === 'string') return [['figures', part, []]];
    const [m, who, years, act, compare, threshold] = r;
    if (compare && threshold === null) { // "how many Allies meet that guideline": the number comes from a document
      const out = []; let source;
      if (docs.length || !before.some((s) => s[0] === 'documents')) { out.push(['documents', `guideline for defence spending, share of ${KEYWORDS[m] ?? ''}: ${part}`, docs.slice(0, 1)]); source = start + 1; } else source = before.findLastIndex((s) => s[0] === 'documents') + 1;
      return [...out, ['figures', `${part}, threshold #${source}%`, []]];
    }
    if (act !== 'values' && years.length > 1) { const without = part.replace(/,?\s*(and |in |from |to )*\b(19|20)\d\d\b/g, ''); return years.flatMap((y) => figures(`${without} in ${y}`, [], before)); }
    const pairs = who.flatMap((c) => [...years].sort((a, b) => a - b).map((y) => [c, y]));
    if (CHANGE.test(part) && pairs.length === 2) { const [a, b] = years.length === 2 ? [2, 1] : [1, 2]; return [...pairs.map(([c, y]) => ['figures', `${labels[m]}: ${c} in ${y}`, []]), ['calculator', `#${start + a} - #${start + b}`, []]]; }
    return [['figures', part, []]];
  }
  function plan(question) {
    const steps = []; let before = '';
    for (let part of split(question)) {
      const docs = named(part), years = before.match(/\b20\d\d\b/g);
      if (years) part = part.replace(/\b(in )?(that|the same) year\b/gi, `in ${years.at(-1)}`);
      if ((BACK.test(part) || TABLES.test(part)) && !metric(part) && metric(before)) part = `${part}, ${labels[metric(before)]}`; // what "it" is stands in the part before
      if (tabled(part, docs)) steps.push(...figures(part, docs, steps));
      else {
        let query = before && !topic(part).length ? `${part} ${topic(before).join(' ')}` : part; if (/\bhost(ed|s)?\b/i.test(query)) query = `${query}, hospitality extended to us by`;
        const earlier = steps.at(-1)?.[2] ?? [];
        for (const only of docs.length ? docs.map((d) => [d]) : [earlier]) { if (docs.length > 1) query = `${title(only[0])}: ${/\bhow m/i.test(part) ? 'how much' : 'what'} about ${topic(part).join(' ')}`; steps.push(['documents', query, only]); }
      }
      before = part;
    }
    return steps.slice(0, 6);
  }
  return { plan, read, title };
}
