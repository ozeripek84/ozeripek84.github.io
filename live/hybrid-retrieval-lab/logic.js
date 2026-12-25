// Paired bootstrap, as in Hybrid-Retrieval-Lab-RAG: draw the same number of questions again and again, with repeats, and see how far the mean gain moves.
export const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
export function dice(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const redraw = (gains, roll) => { let s = 0; for (let i = 0; i < gains.length; i++) s += gains[(roll() * gains.length) | 0]; return s / gains.length; };
export function range(means) { const m = Float64Array.from(means).sort(), at = (p) => { const x = p * (m.length - 1), i = Math.floor(x); return m[i] + (x - i) * ((m[i + 1] ?? m[i]) - m[i]); }; return [at(0.025), at(0.975)]; }
