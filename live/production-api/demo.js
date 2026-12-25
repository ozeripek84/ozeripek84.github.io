// "Break the model": the queue, the pause, the rate limit and the cache of Production-API-RAG around a pretended model, in the browser.
import { SCENES, Service } from './logic.js';
import { $, calm, chips, el, form, load, many, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { mode, pause, limit, cache } = form.elements, box = $('.squares'), SPEED = 3, KIND = { answered: 'won', fallback: 'on', not_found: 'shut', refused: 'gone', waiting: 'wait' }, set = data.settings;
const gates = ['The model', 'The queue', 'Calls to the model', 'The clock'].map((t) => { const li = el('li', '', el('b', '', t), el('span')); $('.gates').append(li); return li; });
const light = (i, state, text) => { gates[i].dataset.state = state; gates[i].lastChild.textContent = text; };
const TRY = [['The model is down', 'model_down'], ['It hangs', 'model_hangs'], ['It hangs, no pause', 'model_hangs_without_pause'], ['It invents amounts', 'invented_amount'], ['20 readers at once', 'burst_of_different'], ['20 ask the same', 'burst_of_equal'], ['One reader, 50 questions', 'rate_limit']];
const WORDS = { answered: ['answer', 'answers'], fallback: ['passage', 'passages'], not_found: ['“not found”', '“not found”'], refused: ['refused', 'refused'] };
let s, scene, next, last, told;
chips(TRY, (name) => play(name));

function fresh() { s = new Service(data); next = 0; last = null; scene = null; box.replaceChildren(); $('.measured').textContent = ''; }
function rules() { s.mode = mode.value; Object.assign(s.on, { pause: pause.checked, limit: limit.checked, cache: cache.checked }); }
function play(name) { fresh(); scene = name; SCENES[name](s, data.questions); mode.value = s.mode; pause.checked = s.on.pause; limit.checked = s.on.limit; cache.checked = s.on.cache; go(); }
function send(how) {
  if (scene || s.readers.length > 160) fresh(); rules(); const q = Array.from({ length: 20 }, () => data.questions[next++ % data.questions.length]);
  ({ one: () => s.ask(q[0]), crowd: () => s.together(q), same: () => s.together(Array(20).fill(q[0])), greedy: () => s.together(Array.from({ length: 50 }, (_, i) => data.questions[i % data.questions.length]), 'one reader') })[how](); go();
}
let going = 0;
function go() { if (calm) { while (s.readers.some((r) => r.state === 'waiting') && s.agenda.length) s.run(s.agenda[0].at); return draw(); } if (going) return; let then = performance.now(); const id = ++told; going = 1; const tick = (t) => { s.run(s.now + Math.min(0.1, (t - then) / 1000) * SPEED); then = t; draw(); if (s.readers.some((r) => r.state === 'waiting') || s.breaker.isOpen(s.now)) requestAnimationFrame(tick); else going = 0; }; requestAnimationFrame(tick); }
function draw() {
  const { readers } = s, n = { answered: 0, fallback: 0, not_found: 0, refused: 0, waiting: 0 };
  while (box.children.length < readers.length) box.append(el('i'));
  readers.forEach((r, i) => { n[r.state]++; const e = box.children[i]; if (e.dataset.state !== r.state) { e.dataset.state = r.state; e.className = KIND[r.state]; e.title = `${r.question} ${r.why}`; if (r.state !== 'waiting') last = r; } });
  for (const k in n) $(`[data-n=${k}]`).textContent = n[k];
  const open = s.breaker.isOpen(s.now) && s.on.pause, left = Math.ceil(s.breaker.until - s.now), f = s.breaker.failures;
  light(0, open || f ? 'no' : 'yes', open ? `left alone for ${left} s after ${set.failures_to_pause} failures in a row` : f ? `${many(f, 'failure')} in a row` : 'working');
  light(1, s.line.length >= set.model_queue ? 'no' : 'yes', `${s.busy} being written, ${s.line.length} of ${set.model_queue} places taken`);
  light(2, 'idle', `${s.calls} for ${many(readers.length, 'question')}`);
  const slow = Math.max(0, ...readers.map((r) => r.seconds ?? s.now - r.asked)); light(3, 'idle', `${s.now.toFixed(1)} s, longest wait ${slow.toFixed(1)} s`);
  const got = Object.entries(WORDS).filter(([k]) => n[k]).map(([k, w]) => `${n[k]} ${w[+(n[k] !== 1)]}`).join(', ');
  says.textContent = n.waiting ? `${many(n.waiting, 'reader')} waiting${got ? `. So far ${got}` : ''}.` : got ? `${many(readers.length, 'question')}: ${got}. No errors.` : 'Nobody is asking. Send a question.';
  $('.why').textContent = last ? `Last reader: “${last.question}” ${last.why}` : '';
  if (scene && !n.waiting && !$('.measured').textContent) { const m = data.measured[scene]; $('.measured').textContent = `Measured on the real service: ${[['answered', 'answered'], ['fallback', 'fallback'], ['not_found', 'not_found'], ['refused_429', 'refused']].filter(([k]) => m[k]).map(([k, w]) => `${m[k]} ${WORDS[w][+(m[k] !== 1)]}`).join(', ')}${m.seconds_for_all ? ` in ${m.seconds_for_all} s` : ''}${m.model_calls ? `, ${many(m.model_calls, 'call')} to the model` : ''}${scene.startsWith('rate') ? ', after one first question' : ''}.`; }
}
form.addEventListener('click', (e) => { const how = e.target.dataset?.send; if (how) send(how); });
form.addEventListener('change', () => { if (scene) scene = null; rules(); go(); });
fresh(); rules(); draw();
ready(() => steps([['model_down', 4600], ['model_hangs', 5600], ['model_hangs_without_pause', 14500], ['burst_of_different', 5200], ['burst_of_equal', 2200], ['rate_limit', 2600]].map(([name, stay]) => [() => play(name), stay])));
