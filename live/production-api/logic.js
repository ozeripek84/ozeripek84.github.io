// The protections of Production-API-RAG (guard.py, service.py) around a pretended model, on a clock that the page moves forward.
export class RateLimit { // a bucket per reader: `burst` questions at once, refilled at `perMinute`
  constructor(perMinute, burst) { this.perSecond = perMinute / 60; this.burst = burst; this.buckets = new Map(); }
  wait(client, now) { const [had, at] = this.buckets.get(client) ?? [this.burst, now], left = Math.min(this.burst, had + (now - at) * this.perSecond), allowed = left >= 1; this.buckets.set(client, [left - allowed, now]); return allowed ? 0 : (1 - left) / this.perSecond; }
}
export class Breaker { // after `limit` failures in a row the model is not asked for `pause` seconds, then once as a trial
  constructor(limit, pause) { this.limit = limit; this.pause = pause; this.failures = 0; this.until = 0; }
  isOpen(now) { return this.failures >= this.limit && now < this.until; }
  allows(now) { if (this.failures < this.limit) return true; if (now < this.until) return false; this.until = now + this.pause; return true; }
  succeeded() { this.failures = 0; }
  failed(now) { this.failures++; this.until = now + this.pause; }
}
const key = (q) => q.replace(/\s+/g, ' ').replace(/^[ ?!.]+|[ ?!.]+$/g, '').toLowerCase();

export class Service {
  constructor({ settings, ms }) {
    this.set = settings; this.ms = ms; this.mode = 'ok'; this.now = 0; this.agenda = []; this.readers = []; this.calls = 0; this.line = []; this.busy = 0; this.cache = new Map(); this.jobs = new Map();
    this.on = { pause: true, limit: true, cache: true }; this.breaker = new Breaker(settings.failures_to_pause, settings.pause_seconds); this.limit = new RateLimit(settings.rate_per_minute, settings.rate_burst);
  }
  after(seconds, act) { this.agenda.push({ at: this.now + seconds, act, n: this.agenda.n = (this.agenda.n ?? 0) + 1 }); this.agenda.sort((a, b) => a.at - b.at || a.n - b.n); }
  run(until) { while (this.agenda.length && this.agenda[0].at <= until) { const { at, act } = this.agenda.shift(); this.now = at; act(); } if (until !== Infinity) this.now = until; }
  get idle() { return !this.agenda.length; }

  // a reader asks: state is waiting, then answered, fallback, not_found or refused
  ask(question, client = `reader ${this.readers.length + 1}`, then = () => {}) {
    const reader = { question, client, asked: this.now, state: 'waiting', why: '' }, end = (state, why) => { Object.assign(reader, { state, why, seconds: this.now - reader.asked }); then(reader); }; this.readers.push(reader);
    if (this.on.limit) { const wait = this.limit.wait(client, this.now); if (wait > 0) return end('refused', `Too many questions. Come back in ${Math.ceil(wait)} s.`); }
    const k = key(question), kept = this.on.cache && this.cache.get(k); if (kept) return end(kept, 'From the cache, the model was not asked.');
    if (this.jobs.has(k)) return this.jobs.get(k).push((state, why) => end(state, `${why} One call for everybody who asked this.`));
    this.jobs.set(k, [end]);
    const done = (state, why) => { if (this.on.cache && ['answered', 'not_found'].includes(state)) this.cache.set(k, state); const all = this.jobs.get(k); this.jobs.delete(k); all.forEach((f) => f(state, why)); }; // an outage is never kept
    this.after(this.ms.search / 1000, () => this.write(done));
  }
  write(done) {
    if (this.on.pause && !this.breaker.allows(this.now)) return done('fallback', 'The model is left alone for a while. Best passage shown.');
    if (this.line.length + this.busy >= this.set.model_queue + this.set.model_slots) return done('fallback', 'The queue is full. Best passage shown.');
    const job = { done, left: false }; this.line.push(job); this.next();
    if (this.line.includes(job)) this.after(this.set.queue_seconds, () => { const i = this.line.indexOf(job); if (i >= 0) { this.line.splice(i, 1); done('fallback', 'Waited too long. Best passage shown.'); } });
  }
  next() {
    if (this.busy >= this.set.model_slots || !this.line.length) return;
    const { done } = this.line.shift(), mode = this.mode; this.busy++; this.calls += mode === 'down' ? 2 : 1; // a refused call is tried once more
    const [seconds, state, why] = { ok: [this.ms.write / 1000, 'answered', 'The model wrote it, a source supports it.'], down: [0, 'fallback', 'The model is down. Best passage shown.'], hang: [this.set.model_seconds, 'fallback', `No answer within ${this.set.model_seconds} s. Best passage shown.`], invent: [this.ms.invent / 1000, 'not_found', 'The model invented an amount. Nobody gets to see it.'] }[mode];
    this.after(seconds, () => { if (state === 'fallback') this.breaker.failed(this.now); else this.breaker.succeeded(); this.busy--; done(state, why); this.next(); });
  }
  oneByOne(questions) { const [q, ...rest] = questions; if (q) this.ask(q, undefined, () => this.after(0, () => this.oneByOne(rest))); }
  together(questions, client) { for (const q of questions) this.ask(q, client); }
}
// the same situations that evals/operate.py measured on the real service
export const SCENES = {
  model_down: (s, q) => { s.mode = 'down'; s.oneByOne(q); },
  model_hangs: (s, q) => { s.mode = 'hang'; s.oneByOne(q.slice(0, 12)); },
  model_hangs_without_pause: (s, q) => { s.on.pause = false; s.mode = 'hang'; s.oneByOne(q.slice(0, 12)); },
  invented_amount: (s, q) => { s.mode = 'invent'; s.oneByOne(q.slice(0, 12)); },
  burst_of_different: (s, q) => s.together(q.slice(0, 20)),
  burst_of_equal: (s, q) => s.together(Array(20).fill(q[0])),
  rate_limit: (s, q) => s.ask(q[0], 'one reader', () => s.after(0, () => s.together(Array(50).fill(q[0]), 'one reader'))),
  rate_limit_off: (s, q) => { s.on.limit = false; SCENES.rate_limit(s, q); },
};
