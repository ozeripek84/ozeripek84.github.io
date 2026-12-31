// The knowledge graph of Mission-Control-RAG: what two names share, and the shortest way between them.
export function graph({ names, edges }) {
  const near = names.map(() => new Set()), said = new Map();
  for (const [a, b, link, page] of edges) { near[a].add(b); near[b].add(a); for (const [x, y] of [[a, b], [b, a]]) { const k = `${x} ${y}`; if (!said.has(k)) said.set(k, []); said.get(k).push([a, link, b, page]); } }
  const sorted = near.map((s) => [...s].sort((a, b) => a - b));
  const shared = (a, b) => sorted[a].filter((n) => near[b].has(n));
  function way(a, b) { // breadth first: the first way found is a shortest one
    const from = new Map([[a, null]]), line = [a];
    for (const n of line) { if (n === b) { const path = []; for (let x = n; x !== null; x = from.get(x)) path.push(x); return path.reverse(); } for (const m of sorted[n]) if (!from.has(m)) { from.set(m, n); line.push(m); } }
    return null;
  }
  return { near: sorted, shared, way, links: (a, b) => said.get(`${a} ${b}`) ?? [] };
}
