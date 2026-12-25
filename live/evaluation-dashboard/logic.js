// The gate of Evaluation-Dashboard-RAG: a run fails when too few answers are right, or when it is worse than the baseline beyond chance.
export const right = (letter) => letter === 'r' || letter === 'R';
// Exact two-sided p-value: how often would chance alone give a total at least this far from zero?
export function signFlip(differences) {
  let sums = new Map([[0, 1]]);
  for (const d of differences) { if (!d) continue; const next = new Map(); for (const [total, ways] of sums) for (const t of [total + d, total - d]) next.set(t, (next.get(t) ?? 0) + ways); sums = next; }
  const seen = Math.abs(differences.reduce((a, b) => a + b, 0)); let far = 0, all = 0;
  for (const [total, ways] of sums) { all += ways; if (Math.abs(total) >= seen) far += ways; }
  return far / all;
}
// before, after: one letter per question; questions of one group (one question in several languages, or asked again) are added up first
export function compare(before, after, groups) {
  const per = new Map(), gained = [], lost = [];
  [...after].forEach((x, i) => { const d = right(x) - right(before[i]), g = groups ? groups[i] : i; per.set(g, (per.get(g) ?? 0) + d); if (d > 0) gained.push(i); if (d < 0) lost.push(i); });
  const p = signFlip([...per.values()]), change = gained.length - lost.length;
  return { gained, lost, p, verdict: p >= 0.05 ? 'no clear change' : change > 0 ? 'better' : 'worse' };
}
export function accuracy(letters) { const yes = [...letters].filter((x) => 'rwn'.includes(x)); return yes.filter(right).length / yes.length; }
export const turned = (x) => ({ r: 'w', w: 'r', n: 'r', R: 'I', I: 'R' })[x];
