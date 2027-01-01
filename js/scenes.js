// One machine per project. Each builder fills a group and returns update(seconds); nothing is random, so a frame can be repeated.
import { C, T, arc, ball, box, bubble, check, clamp, cross, curve, cyl, face, glass, group, lerp, mat, mesh, on, page, plate, pop, put, range, ring, robot, s, size, slab, text, tube } from './kit.js';
import { credit, fraud, insure, scout, law, power, sepsis, turbine } from './shared.js';

const belt = (g, w, y = 0.62, d = 1.15, color = C.ink) => {
  put(g, box(w, 0.26, d, color, 0.13), 0, y, 0);
  for (const x of [-w * 0.36, 0, w * 0.36]) put(g, box(0.2, y, d * 0.7, C.white, 0.06), x, y / 2 - 0.06, 0);
};

// Knowledge-Freshness-RAG: a knob slides along the years, the version valid then steps forward
function shelf(g, live) {
  const years = ['2016', '2018', '2021', '2024', '2026'], X = (i) => -2.9 + i * 1.45;
  const pages = years.map((y, i) => { const f = put(g, group(), X(i), 1.45, -0.5); put(f, page(1.2, 1.6, { lines: 7, title: false })); put(f, plate(y, 0.92, 0.4, [C.lilac, C.sky, C.mint, C.butter, C.coral][i], { size: 0.27, d: 0.06, r: 0.1 }), 0, 0.72, 0.1); return f; });
  put(g, box(7, 0.16, 0.34, C.ink, 0.08), 0, 0.16, 1.15); years.forEach((_, i) => put(g, cyl(0.07, 0.1, C.white), X(i), 0.27, 1.15));
  const knob = put(g, group(), 0, 0.42, 1.15); put(knob, ball(0.3, C.cobalt));
  const stops = [4, 1, 3, 0, 2, 4], mark = [2016, 2018, 2021, 2024, 2026.98]; let now = 4;
  return (t) => {
    const q = ((t / 12.5) % 1) * 5, i = Math.floor(q); let x = lerp(stops[i], stops[i + 1], s(q - i, 0.55, 1));
    if (live) { const j = Math.max(0, mark.findLastIndex((m) => m <= live.year)), to = j > 3 ? 4 : j + clamp((live.year - mark[j]) / (mark[j + 1] - mark[j])); x = now = lerp(now, to, 0.12); }
    knob.position.x = X(x);
    pages.forEach((f, j) => { const k = clamp(1 - Math.abs(x - j) * 1.6), e = k * k * (3 - 2 * k); f.position.set(X(j), 1.12 + 0.42 * e, -0.7 + 0.95 * e); f.rotation.set(-0.16 + 0.12 * e, 0, 0); size(f, 0.82 + 0.3 * e); });
  };
}

export const scenes = {
  // Production-API-RAG: the model goes to sleep, the belt keeps delivering passages
  production: { still: 5.6, build(g) {
    belt(g, 8.2);
    put(g, box(2.2, 1.6, 1.75, C.white, 0.26), 0, 1.55, 0);
    for (const x of [-1.08, 1.08]) put(g, box(0.1, 1.02, 1.2, C.ink, 0.05), x, 1.32, 0);
    const lamp = put(g, ball(0.1, new T.MeshStandardMaterial({ color: C.mint, roughness: 0.4 })), 0.78, 2.02, 0.88);
    const m = put(g, group(), -0.1, 2.36, 0), skin = new T.MeshStandardMaterial({ roughness: 0.4 });
    put(m, box(1.3, 1, 1.05, skin, 0.3), 0, 0.5, 0);
    put(m, box(0.98, 0.56, 0.1, C.ink, 0.18), 0, 0.52, 0.5);
    const eyes = [-0.22, 0.22].map((x) => put(m, ball(0.1, C.white, { emissive: 0xffffff, emissiveIntensity: 0.5 }), x, 0.53, 0.56));
    const items = range(7).map(() => { const q = put(g, bubble('?', 0.66, 0.6, C.coral, { fg: '#fff', size: 0.42 })), a = put(g, bubble('Aa', 0.72, 0.56, C.cobalt, { fg: '#fff', size: 0.32 })), p = put(g, page(0.66, 0.84, { lines: 5, mark: 2 })); return { q, a, p }; });
    const D = 10, off = (ph) => on(((ph % 1) + 1) % 1, 0.34, 0.9, 0.05), A = new T.Color(C.cobalt), B = new T.Color(C.grey);
    return (t) => {
      const ph = (t / D) % 1, k = off(ph);
      m.rotation.z = -0.3 * k; m.position.y = 2.36 - 0.05 * k; skin.color.lerpColors(A, B, k);
      eyes.forEach((e) => (e.scale.y = lerp((t % 2.9) > 2.75 ? 0.15 : 1, 0.12, k)));
      lamp.material.color.set(k > 0.5 ? C.coral : C.mint);
      items.forEach(({ q, a, p }, i) => {
        const u = (i / 7 + t / D) % 1, x = -4.3 + 8.6 * u, z = s(u, 0, 0.05) * (1 - s(u, 0.95, 1)), down = off(ph - (u - 0.5)) > 0.5;
        for (const [o, show, y] of [[q, x < 0, 1.2], [a, x >= 0 && !down, 1.2], [p, x >= 0 && down, 1.22]]) { o.position.set(x, y, 0); o.rotation.y = 0.35; size(o, show ? z : 0); }
      });
    };
  } },

  // Defence-Research-Agentic-RAG: one half from the documents, one half from the table, then the answer
  agent: { still: 5.9, fov: 20, look: [0, 1.2, 0], build(g) {
    const L = -2.7, R = 2.7;
    range(5).forEach((i) => { const p = put(g, page(1.15, 1.45, { lines: 7, mark: i === 4 ? 3 : -1 }), L, 0.1 + i * 0.1, -0.3); p.rotation.set(-Math.PI / 2, 0, [0.1, -0.12, 0.06, -0.05, 0.04][i]); });
    put(g, box(1.9, 0.2, 1.7, C.ink, 0.1), R, 0.1, -0.3);
    const cells = range(12).map((i) => put(g, box(0.38, 0.22, 0.38, i === 6 ? C.butter : C.white, 0.07), R - 0.66 + (i % 4) * 0.44, 0.31, -0.74 + Math.floor(i / 4) * 0.44));
    put(g, cyl(0.95, 0.36, C.white, 0.85), 0, 0.18, 0.75);
    const half = (color, flip) => { const h = mesh(new T.CylinderGeometry(0.5, 0.5, 0.24, 32, 1, false, flip, Math.PI), color, { side: T.DoubleSide }); h.rotation.x = Math.PI / 2; return group(h); };
    const a = put(g, half(C.cobalt, Math.PI)), b = put(g, half(C.butter, 0)), ok = put(g, check(0.5, C.white), 0, 1.12, 0.94);
    const bot = robot(C.coral); g.add(bot.g);
    return (t) => {
      const p = (t / 9) % 1, back = s(p, 0.93, 1);
      const x = lerp(0, L + 1.25, s(p, 0.02, 0.14)) + lerp(0, R - 1.35 - (L + 1.25), s(p, 0.24, 0.42)) + lerp(0, -(R - 1.35), s(p, 0.52, 0.64));
      const walking = on(p, 0.02, 0.14, 0.03) + on(p, 0.24, 0.42, 0.03) + on(p, 0.52, 0.64, 0.03);
      bot.g.position.set(x, 0.12 * Math.abs(Math.sin(t * 9)) * walking, -0.35);
      bot.g.rotation.y = 0.9 * (on(p, 0.24, 0.52, 0.05) - on(p, 0.02, 0.24, 0.05) - 0.8 * on(p, 0.53, 0.64, 0.03)); bot.blink(t);
      const lift = on(p, 0.12, 0.7, 0.05); bot.arms.forEach((m) => (m.rotation.x = -1.7 * lift));
      cells[6].position.y = 0.31 + 0.1 * arc(s(p, 0.42, 0.52));
      const join = s(p, 0.66, 0.74);
      a.position.set(lerp(x, 0, join), lerp(1.0, 0.98, join), lerp(0.55, 0.75, join)); b.position.copy(a.position);
      a.position.x -= 0.5 * (1 - join) * 0.55; b.position.x += 0.5 * (1 - join) * 0.55;
      size(a, pop(s(p, 0.15, 0.21)) * (1 - back)); size(b, pop(s(p, 0.44, 0.5)) * (1 - back)); size(ok, pop(s(p, 0.75, 0.8)) * (1 - back));
      ok.position.y = 0.98 ;
    };
  } },

  // Evaluation-Dashboard-RAG: good changes pass, the worse one meets the barrier
  evaluation: { still: 5.7, build(g) {
    belt(g, 8.2);
    put(g, box(0.5, 1.9, 0.5, C.white, 0.14), 0.75, 1.3, -0.95);
    const arm = put(g, group(), 0.75, 1.72, -0.62);
    range(6).forEach((i) => put(arm, box(0.24, 0.24, 0.36, i % 2 ? C.white : C.coral, 0.04), 0, 0, 0.1 + i * 0.35));
    const lamp = new T.MeshStandardMaterial({ roughness: 0.35 }); put(g, ball(0.27, lamp), 0.75, 2.45, -0.95);
    const cards = [1, 1, 1, 0].map((good) => { const c = put(g, slab(0.82, 1, C.white, { d: 0.14, r: 0.16 })); put(c, good ? check(0.42, C.cobalt) : cross(0.46), 0, 0.02, 0.14); return c; });
    return (t) => {
      const p = (t / 9) % 1, stop = on(p, 0.42, 0.92, 0.05);
      arm.rotation.x = -1.25 * (1 - stop); lamp.color.set(stop > 0.5 ? C.coral : C.mint);
      cards.forEach((c, i) => {
        let x = -4.6 + (p - i * 0.11) * 19;
        if (i === 3) { x = Math.min(x, -0.05); const hit = s(p, 0.57, 0.6); x -= 0.35 * hit * Math.abs(Math.cos((p - 0.57) * 60)) * (1 - s(p, 0.6, 0.72)); x -= 4.6 * s(p, 0.78, 0.95); }
        c.position.set(x, 1.32, 0); c.rotation.set(0, 0.35, i === 3 ? -0.12 * arc((p - 0.57) / 0.08) : 0);
        size(c, s(x, -4.5, -3.9) * (1 - s(x, 3.7, 4.2)));
      });
    };
  } },

  // Secure-Access-RAG: the reader's own files come through, the others stay behind the glass
  secure: { still: 4.3, fov: 21, look: [0, 1.2, 0], build(g) {
    put(g, box(5.4, 0.3, 1.2, C.ink, 0.12), 0, 0.15, -1.25);
    const kind = [1, 0, 1, 0, 1];
    const files = kind.map((ok, i) => { const f = put(g, group(), -2 + i, 1.02, -1.25); put(f, slab(0.78, 1.15, ok ? C.cobalt : C.coral, { d: 0.18, r: 0.1 })); put(f, slab(0.5, 0.16, C.white, { d: 0.05, r: 0.05 }), 0, 0.28, 0.13);
      if (!ok) { put(f, box(0.32, 0.26, 0.12, C.white, 0.06), 0, -0.2, 0.17); const h = put(f, ring(0.1, 0.03, C.white), 0, -0.06, 0.17); h.castShadow = false; } return f; });
    const pane = put(g, mesh(new T.BoxGeometry(5.4, 1.9, 0.08), glass({ color: 0xbfd8ff, opacity: 0.32 })), 0, 1.2, -0.2); pane.castShadow = false;
    put(g, box(5.7, 0.14, 0.26, C.white, 0.06), 0, 2.2, -0.2); for (const x of [-2.78, 2.78]) put(g, box(0.16, 2.2, 0.26, C.white, 0.06), x, 1.1, -0.2);
    const who = put(g, group(), 0, 0, 1.75); put(who, cyl(0.42, 0.72, C.butter, 0.24), 0, 0.36, 0); put(who, ball(0.32, C.butter), 0, 0.94, 0);
    put(who, slab(0.24, 0.3, C.cobalt, { d: 0.04, r: 0.05 }), 0.05, 0.42, 0.4);
    return (t) => {
      const p = (t / 10) % 1;
      files.forEach((f, i) => {
        const a = 0.04 + i * 0.17, k = clamp((p - a) / 0.19), ok = kind[i];
        const go = ok ? on(k, 0, 1, 0.4) : on(k, 0.1, 0.75, 0.25);
        f.position.z = -1.25 + (ok ? 2.25 : 0.78) * go; f.position.y = 1.02 + (ok ? 0.12 : 0) * arc(k); f.rotation.x = ok ? -0.1 * go : 0;
        f.rotation.z = ok ? 0 : 0.09 * Math.sin(k * 40) * on(k, 0.35, 0.65, 0.05);
      });
      who.position.x = lerp(-2, 2, clamp((p - 0.06) / 0.76)) * (1 - s(p, 0.92, 1)) - 2 * s(p, 0.92, 1); who.position.y = 0.05 * Math.abs(Math.sin(t * 5));
    };
  } },

  // Graph-vs-Agentic-RAG: an agent walks a graph from fact to fact
  graph: { still: 6.2, yaw: 0, build(g) {
    const N = [[-2.7, 0.9, 0.4], [-1.8, 2.4, -0.6], [-1.2, 0.8, 0.9], [-0.5, 1.9, 0.3], [0.1, 3.05, -0.4], [0.5, 0.7, -0.7], [0.9, 1.75, 0.9], [1.6, 2.7, 0.1], [2, 1.1, 0.3], [2.8, 2.1, -0.4], [-0.6, 0.55, -1.2], [-2.6, 1.9, -1.2], [1.4, 0.5, 1.4]];
    const E = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 11], [3, 4], [3, 6], [4, 7], [5, 6], [5, 10], [6, 7], [6, 8], [7, 9], [8, 9], [2, 10], [8, 12], [2, 12]], way = [0, 2, 3, 6, 7, 9, 8, 6, 3, 1];
    const all = put(g, group(), 0, 0.1, 0);
    E.forEach(([a, b]) => tubeTo(all, N[a], N[b]));
    const plain = new T.Color(C.white), lit = new T.Color(C.cobalt);
    const balls = N.map((n, i) => put(all, ball([0.34, 0.26, 0.3][i % 3], new T.MeshStandardMaterial({ roughness: 0.35 })), ...n));
    const bot = put(all, group()); put(bot, ball(0.27, C.coral)); put(bot, ball(0.06, C.ink), -0.09, 0.05, 0.24); put(bot, ball(0.06, C.ink), 0.09, 0.05, 0.24);
    const V = way.map((i) => new T.Vector3(...N[i]).add(new T.Vector3(0, 0.52, 0)));
    return (t) => {
      const q = ((t / 12) % 1) * way.length, i = Math.floor(q), k = s(q - i, 0.25, 1), n = (i + 1) % way.length;
      bot.position.lerpVectors(V[i], V[n], k); bot.position.y += 0.55 * arc(k); size(bot, 1 - 0.12 * arc(k));
      balls.forEach((b, j) => { const seen = way.slice(0, i + 1).lastIndexOf(j), f = seen < 0 ? 0 : (seen === i ? 1 - 0 : 1) * (1 - s(q, way.length - 0.6, way.length)); b.material.color.lerpColors(plain, lit, f); size(b, 1 + 0.18 * (seen === i ? 1 - k : 0)); });
      all.rotation.y = 0.34 * Math.sin(t * 0.35);
    };
  } },

  // Then-and-Now-RAG: the scissors wait for the end of a section, then every piece gets its address
  scissors: { still: 5.4, fov: 23, look: [0, 1.62, 0], yaw: 0, build(g) {
    const shade = [C.lilac, C.sky, C.butter, C.mint, C.coral], wide = 1.16;
    put(g, box(7.4, 0.22, 1.3, C.ink, 0.1), 0, 0.11, -0.1);
    const parts = shade.map((c, i) => {
      const f = put(g, group(), 0, 1.22, 0); put(f, slab(wide - 0.05, 1.9, C.white, { d: 0.12, r: 0.05 })); put(f, slab(wide - 0.05, 0.3, c, { d: 0.05, r: 0.05 }), 0, 0.79, 0.09);
      range(4).forEach((j) => put(f, box([0.82, 0.74, 0.84, 0.5][(i + j) % 4], 0.09, 0.03, C.grey, 0.015), -0.46 + [0.82, 0.74, 0.84, 0.5][(i + j) % 4] / 2, 0.36 - j * 0.3, 0.09));
      const flag = put(f, group(), 0, 1.02, 0); put(flag, cyl(0.03, 0.42, C.ink), 0, 0.18, 0); put(flag, slab(0.66, 0.3, c, { d: 0.07, r: 0.08 }), 0, 0.46, 0); put(flag, box(0.4, 0.06, 0.03, C.ink, 0.01), 0, 0.46, 0.08);
      return Object.assign(f, { flag });
    });
    const tool = put(g, group()), sides = [-1, 1].map((d) => { const a = put(tool, group()); put(a, box(0.19, 1.5, 0.07, C.grey, 0.05, { metalness: 0.35, roughness: 0.25 }), 0, -0.72, d * 0.045); const h = put(a, ring(0.3, 0.095, C.red), d * -0.24, 0.62, d * 0.045); h.scale.y = 1.25; put(a, box(0.17, 0.42, 0.1, C.red, 0.05), d * -0.05, 0.18, d * 0.045); return a; });
    const pin = put(tool, cyl(0.09, 0.24, C.ink)); pin.rotation.x = Math.PI / 2;
    return (t) => {
      const p = (t / 11) % 1, cut = range(4).map((j) => s(p, 0.13 + j * 0.13, 0.17 + j * 0.13)), back = s(p, 0.93, 1), gap = 0.27;
      const all = cut.reduce((a, k) => a + k, 0), X = parts.map((_, i) => (i - 2) * wide + gap * (1 - back) * (cut.slice(0, i).reduce((a, k) => a + k, 0) - all / 2));
      parts.forEach((f, i) => { f.position.x = X[i]; f.position.y = 1.22 + 0.07 * arc(s(p, 0.66 + i * 0.02, 0.76 + i * 0.02)); size(f.flag, pop(s(p, 0.66 + i * 0.02, 0.73 + i * 0.02)) * (1 - s(p, 0.88, 0.92))); });
      const q = clamp((p - 0.06) / 0.13) + Math.max(0, p - 0.19) / 0.13, j = Math.min(3, Math.max(0, Math.floor(q) - 1)), seam = (i) => (X[i] + X[i + 1]) / 2;
      const go = q < 1 ? 0 : s(q - Math.floor(q), 0.42, 0.95), to = Math.min(3, j + 1), away = s(p, 0.6, 0.68), dive = q < 1 ? s(q, 0.5, 1) : 1 - 0.9 * arc(go);
      tool.position.set(lerp(seam(j), seam(to), go) + 2.6 * away, 2.98 - 0.42 * dive + 0.7 * away + 2 * (1 - s(p, 0, 0.06)), 0.42); tool.rotation.z = -0.5 * away;
      const open = 0.3 - 0.25 * Math.max(...cut.map((_, i) => on(p, 0.125 + i * 0.13, 0.185 + i * 0.13, 0.02))); sides.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * open)); size(tool, 0.8 * (1 - s(p, 0.6, 0.68)) * s(p, 0, 0.03));
    };
  } },

  // Company-Risk-Brief-RAG: every sentence goes through the scanner; what the reports do not say ends in the bin
  brief: { still: 6.95, fov: 23, look: [0, 1.35, 0], build(g) {
    ['2023', '2024', '2025'].forEach((y, i) => { const b = put(g, group(), -2.75 + [0.06, -0.08, 0.03][i], 0.24 + i * 0.47, 0); b.rotation.y = [0.12, -0.06, 0.08][i]; put(b, box(1.75, 0.45, 1.3, [C.lilac, C.sky, C.cobalt][i], 0.07)); put(b, box(1.66, 0.31, 1.3, C.white, 0.03), 0.07, 0, 0.02); put(b, plate(y, 0.72, 0.29, C.butter, { size: 0.21, d: 0.05, r: 0.06 }), -0.1, 0, 0.7); });
    for (const z of [-0.75, 0.75]) put(g, box(0.34, 2.3, 0.24, C.white, 0.1), -0.15, 1.15, z); put(g, box(0.46, 0.42, 1.8, C.white, 0.14), -0.15, 2.4, 0);
    const lamp = new T.MeshStandardMaterial({ roughness: 0.35 }); put(g, ball(0.17, lamp), -0.15, 2.72, 0);
    const beam = put(g, mesh(new T.BoxGeometry(0.05, 1.9, 1.3), glass({ color: 0x7fe8c4, opacity: 0.35 })), -0.15, 1.2, 0); beam.castShadow = false;
    const bin = put(g, mesh(new T.CylinderGeometry(0.62, 0.46, 0.86, 40, 1, true), C.ink, { side: T.DoubleSide }), 0.95, 0.44, 0.95); put(g, cyl(0.46, 0.06, C.ink), 0.95, 0.04, 0.95); bin.receiveShadow = false;
    const sheet = put(g, slab(1.95, 2.6, C.white, { d: 0.08, r: 0.12 }), 2.75, 1.4, -0.25); put(g, box(0.8, 0.12, 0.7, C.ink, 0.05), 2.75, 0.06, -0.3); put(sheet, box(0.95, 0.17, 0.06, C.ink, 0.03), -0.32, 1, 0.09);
    const kind = [1, 0, 1, 1, 0, 1], slot = [0, 0, 1, 2, 0, 3], plain = new T.Color(C.grey), good = new T.Color(C.cobalt), bad = new T.Color(C.coral);
    const strips = kind.map((_, i) => put(g, box([1.5, 1.3, 1.25, 1.45, 1.4, 1.1][i], 0.24, 0.14, new T.MeshStandardMaterial({ roughness: 0.4 }), 0.07)));
    return (t) => {
      const p = (t / 10) % 1; let light = 0;
      strips.forEach((m, i) => {
        const k = clamp((p - 0.02 - i * 0.115) / 0.27), a = s(k, 0, 0.46), b = s(k, 0.52, 1), ok = kind[i], y = 1.86 - slot[i] * 0.42;
        const x0 = lerp(-2.7, -0.15, a), y0 = lerp(1.55, 1.35, a) + 0.75 * arc(a);
        if (ok) { m.position.set(lerp(x0, 2.75 - 0.79 + m.geometry.parameters.width / 2, b), lerp(y0, y, b) + 0.5 * arc(b), lerp(0.1, -0.12, b)); m.rotation.set(0, 0.5 * arc(a), 0); }
        else { m.position.set(lerp(x0, 0.95, s(b, 0, 0.6)), lerp(y0, 0.3, b * b) + 0.45 * arc(b), lerp(0.1, 0.95, b)); m.rotation.set(0, 0.5 * arc(a), -1.45 * b); }
        m.material.color.lerpColors(plain, ok ? good : bad, s(k, 0.4, 0.5)); if (k > 0.4 && k < 0.8) light = ok ? 1 : -1;
        size(m, pop(s(k, 0, 0.1)) * (ok ? 1 - s(p, 0.93, 0.98) : 1 - s(b, 0.9, 1)));
      });
      lamp.color.set(light < 0 ? C.coral : light > 0 ? C.mint : C.white); beam.material.color.set(light < 0 ? C.coral : 0x7fe8c4);
    };
  } },

  // Calibrated-Clinical-Evidence-RAG: the same question six times; six equal answers count, mixed ones mean silence
  clinical: { still: 4.35, build(g) {
    const X = (i) => -2.15 + i * 0.86, rounds = [[C.mint, C.mint, C.mint, C.mint, C.mint, C.mint], [C.mint, C.coral, C.mint, C.butter, C.coral, C.mint]];
    put(g, box(5.7, 0.46, 1.35, C.white, 0.18), 0, 0.23, 0.35); range(6).forEach((i) => { const r = put(g, ring(0.31, 0.06, C.ink), X(i), 0.47, 0.35); r.rotation.x = Math.PI / 2; });
    for (const x of [-3, 3]) put(g, box(0.2, 3.5, 0.2, C.ink, 0.08), x, 1.75, -0.45); put(g, box(6.2, 0.16, 0.2, C.ink, 0.07), 0, 3.42, -0.45);
    const head = put(g, group()); put(head, plate('?', 0.86, 0.8, C.cobalt, { size: 0.5, fg: '#fff', d: 0.6, r: 0.16 })); put(head, cyl(0.16, 0.26, C.ink, 0.27), 0, -0.5, 0);
    const balls = range(6).map(() => put(g, ball(0.27, new T.MeshStandardMaterial({ roughness: 0.35 })))), tone = rounds.map((r) => r.map((c) => new T.Color(c)));
    const yes = put(g, bubble('Answer', 2.5, 0.95, C.mint, { size: 0.5, fg: '#fff' })), no = put(g, bubble('Not sure', 2.5, 0.95, C.white, { size: 0.44 }));
    return (t) => {
      const p = ((t / 12) % 1) * 2, n = Math.floor(p), k = p - n, step = (k - 0.05) / 0.09, i = Math.min(5, Math.max(0, Math.floor(step)));
      head.position.set(k > 0.6 ? lerp(X(5), X(0), s(k, 0.72, 0.98)) : lerp(X(Math.max(0, i - 1)), X(i), i ? s(step - i, 0, 0.45) : 1), 3, 0.35);
      balls.forEach((b, j) => { const f = clamp((step - j - 0.45) / 0.75), out = s(k, 0.9 + j * 0.008, 0.95 + j * 0.008); b.material.color.copy(tone[n][j]); b.position.set(X(j), lerp(2.45, 0.62, f * f) + (f === 1 ? 0.22 * arc(clamp((step - j - 1.2) / 0.5)) : 0), 0.35); size(b, f > 0 ? 1 - out : 0); });
      const say = pop(s(k, 0.68, 0.76)) * (1 - s(k, 0.9, 0.96));
      yes.position.set(0, 1.75 + 0.06 * Math.sin(t * 2), 0.2); no.position.copy(yes.position); size(yes, n ? 0 : say); size(no, n ? say : 0);
    };
  } },

  // Live models, electricity price: the turbine, the sun and eight price bars follow what the visitor sets
  power: { still: 5, yaw: -0.16, look: [0, 1.75, 0], build(g) {
    put(g, box(6.4, 0.34, 2.9, C.white, 0.16), 0, 0.17, 0); put(g, box(6, 0.1, 0.96, C.ink, 0.05), 0, 0.36, 0.8);
    const sun = put(g, ball(0.62, new T.MeshStandardMaterial({ color: C.butter, emissive: 0xffa800, emissiveIntensity: 0.35, roughness: 0.4 })), 1.9, 3, -0.9);
    const mill = (x, z, h, k) => { put(g, cyl(0.13 * k, h, C.white, 0.075 * k), x, 0.34 + h / 2, z); const hub = put(g, group(), x, 0.34 + h, z + 0.2 * k); put(hub, box(0.22 * k, 0.22 * k, 0.5 * k, C.white, 0.08), 0, 0, -0.16 * k); put(hub, ball(0.15 * k, C.coral), 0, 0, 0.12 * k); range(3).forEach((i) => { const arm = put(hub, group(), 0, 0, 0.1 * k); arm.rotation.z = (i / 3) * Math.PI * 2; put(arm, box(0.16 * k, 1.25 * k, 0.05, C.white, 0.024), 0, 0.72 * k, 0); }); return hub; };
    const hubs = [mill(-1.75, -0.75, 2.3, 0.94), mill(-0.15, -1, 1.75, 0.68)];
    const plus = new T.Color(C.cobalt), minus = new T.Color(C.coral), bars = range(8).map((i) => put(g, box(0.5, 1, 0.5, new T.MeshStandardMaterial({ roughness: 0.4 }), 0.1), -2.55 + i * 0.73, 0, 0.8));
    const now = { wind: power.wind, solar: power.solar, prices: [...power.prices] }; let last = 0, turn = 0;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 5); last = t;
      now.wind = lerp(now.wind, power.wind, k); now.solar = lerp(now.solar, power.solar, k); turn += dt * (0.25 + now.wind * 0.16);
      hubs.forEach((h, i) => { h.rotation.z = -turn * (1 + i * 0.25) - 0.35 - i; });
      size(sun, 0.45 + now.solar * 0.055); sun.position.y = 1.9 + now.solar * 0.1 + 0.05 * Math.sin(t * 1.3);
      bars.forEach((b, i) => { const p = (now.prices[i] = lerp(now.prices[i], power.prices[i], k)), h = Math.max(0.1, Math.min(2.3, Math.abs(p) / 95)); b.scale.y = h; b.position.y = p < 0 ? 0.42 - h * 0.12 : 0.4 + h / 2; b.position.z = p < 0 ? 0.8 + h * 0.62 : 0.8; b.rotation.x = p < 0 ? Math.PI / 2.2 : 0; b.material.color.copy(p < 0 ? minus : plus); });
    };
  } },

  // Live models, wind turbine: a look into the machine house; the last bearing on the shaft heats up until the bell on the roof rings
  turbine: { still: 9.4, yaw: -0.16, look: [0, 1.75, 0], build(g) {
    put(g, box(7.4, 0.3, 3, C.white, 0.14), 0, 0.15, 0);
    put(g, cyl(0.62, 1, C.white, 0.5), 0.5, 0.75, 0);
    const house = put(g, group(), 0.5, 2.05, 0); house.rotation.y = 0.54;
    put(house, box(4.7, 0.2, 1.7, C.ink, 0.09), 0.1, -0.76, 0); put(house, box(4.7, 0.16, 1.7, C.white, 0.07), 0.1, 0.94, 0); put(house, box(4.5, 1.6, 0.1, C.sky, 0.04), 0.1, 0.1, -0.76);
    for (const [x, z] of [[-2.15, 0.74], [2.35, 0.74]]) put(house, box(0.12, 1.6, 0.12, C.white, 0.05), x, 0.1, z);
    const along = (m) => { m.rotation.z = Math.PI / 2; return m; }, turn = put(house, group(), 0, 0, 0);
    put(turn, along(cyl(0.13, 5, C.grey)), -0.35, 0, 0);
    const gear = put(turn, group(), -0.95, 0, 0); put(gear, along(cyl(0.5, 0.36, C.butter))); range(10).forEach((i) => { const a = (i / 10) * Math.PI * 2, tooth = put(gear, box(0.34, 0.22, 0.2, C.butter, 0.04), 0, 0.54 * Math.cos(a), 0.54 * Math.sin(a)); tooth.rotation.x = a; });
    put(turn, along(cyl(0.34, 0.12, C.coral)), 0.22, 0, 0); put(house, box(1.05, 1.1, 1.1, C.cobalt, 0.2), 0.78, -0.12, 0); range(3).forEach((i) => put(house, box(0.07, 1.16, 1.16, C.ink, 0.03), 0.5 + i * 0.28, -0.12, 0));
    const skin = new T.MeshStandardMaterial({ color: C.mint, roughness: 0.35, emissive: 0xff3a1a, emissiveIntensity: 0 }), hot = put(house, ring(0.42, 0.17, skin), 1.88, 0, 0); hot.rotation.y = Math.PI / 2; put(house, box(0.3, 0.42, 0.5, C.ink, 0.08), 1.88, -0.55, 0);
    const hub = put(turn, group(), -2.72, 0, 0); put(hub, ball(0.42, C.coral)); range(3).forEach((i) => { const arm = put(hub, group()); arm.rotation.x = (i / 3) * Math.PI * 2; const b = put(arm, box(0.12, 1.6, 0.46, C.white, 0.05), 0, 1.04, 0); b.rotation.y = 0.35; });
    const bell = put(house, group(), 1.88, 1.06, 0), lamp = new T.MeshStandardMaterial({ color: C.mint, roughness: 0.3 }); put(bell, cyl(0.26, 0.1, C.ink), 0, 0.02, 0); put(bell, ball(0.25, lamp), 0, 0.22, 0);
    const waves = range(2).map(() => put(bell, ring(0.5, 0.045, C.coral), 0, 0.24, 0));
    const smoke = range(4).map((i) => put(house, ball(0.16, C.white), 1.88, 0.4, 0.55));
    const cool = new T.Color(C.mint), warm = new T.Color(C.butter), burn = new T.Color(C.coral), mix = new T.Color(); let last = 0, heat = 0, wind = turbine.wind;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 5), own = s(t % 14, 2, 9) * (1 - s(t % 14, 12, 13.6)); if (Math.abs(t - last) > 1) heat = own; last = t;
      const to = turbine.set ? turbine.heat : own, rings = turbine.set ? turbine.alarm : own > 0.62; heat = lerp(heat, to, k); wind = lerp(wind, turbine.wind, k);
      turn.rotation.x -= dt * (0.3 + wind * 0.14);
      mix.lerpColors(cool, warm, clamp(heat * 2)); if (heat > 0.5) mix.lerpColors(warm, burn, clamp(heat * 2 - 1)); skin.color.copy(mix); skin.emissiveIntensity = 0.7 * clamp(heat * 2 - 1); hot.position.y = heat * 0.035 * Math.sin(t * 38); size(hot, 1 + 0.12 * heat);
      lamp.color.copy(rings ? burn : cool); bell.rotation.z = rings ? 0.14 * Math.sin(t * 16) : 0;
      waves.forEach((w, i) => { const q = (t * 0.9 + i * 0.5) % 1; size(w, rings ? 0.55 + q * 0.8 : 0); });
      smoke.forEach((m, i) => { const q = (t * 0.45 + i / 4) % 1; m.position.set(1.88 + 0.12 * Math.sin(t + i * 2), 0.35 + q * 0.95, 0.62 + q * 0.3); size(m, heat > 0.45 ? arc(q) * 1.3 * clamp(heat * 2 - 0.9) : 0); });
    };
  } },

  // Live models, sepsis: the same heartbeat runs into two hospitals; the lamp on the roof turns red where the alarm rings
  sepsis: { still: 2.2, yaw: -0.16, look: [0, 1.55, 0], build(g) {
    put(g, box(7.8, 0.3, 3, C.white, 0.14), 0, 0.15, 0);
    const house = (x, letter, color) => {
      put(g, box(2.3, 1.9, 1.3, C.white, 0.14), x, 1.25, -0.55); put(g, box(2.5, 0.2, 1.5, C.ink, 0.09), x, 2.28, -0.55);
      put(g, plate(letter, 0.84, 0.78, color, { size: 0.52, d: 0.08, r: 0.16 }), x - 0.56, 1.62, 0.16);
      put(g, box(0.62, 0.2, 0.08, C.coral, 0.04), x + 0.52, 1.62, 0.16); put(g, box(0.2, 0.62, 0.08, C.coral, 0.04), x + 0.52, 1.62, 0.17);
      put(g, cyl(0.24, 0.14, C.ink), x, 2.44, -0.55);
      const skin = new T.MeshStandardMaterial({ color: letter === 'A' ? C.coral : C.mint, roughness: 0.35 }), lamp = put(g, ball(0.27, skin), x, 2.66, -0.55), waves = range(2).map(() => put(g, ring(0.5, 0.045, C.coral), x, 2.7, -0.5));
      return { x, skin, lamp, waves };
    };
    const houses = [house(-1.95, 'A', C.butter), house(1.95, 'B', C.lilac)];
    put(g, box(7.2, 0.1, 0.8, C.ink, 0.05), 0, 0.33, 0.95);
    const dots = range(97).map((i) => put(g, ball(0.06, C.mint), -3.4 + i * (6.8 / 96), 0.6, 0.95));
    const beat = (u) => (u < 0.3 || u > 0.62 ? 0 : u < 0.36 ? -0.25 * arc((u - 0.3) / 0.06) : u < 0.48 ? arc((u - 0.36) / 0.12) : u < 0.56 ? -0.35 * arc((u - 0.48) / 0.08) : 0.12 * arc((u - 0.56) / 0.06));
    const red = new T.Color(C.coral), green = new T.Color(C.mint), now = { home: sepsis.home, away: sepsis.away }; let last = 0, run = 0;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 5); last = t;
      now.home = lerp(now.home, sepsis.home, k); now.away = lerp(now.away, sepsis.away, k); run += dt * (0.32 + 0.5 * now.home);
      dots.forEach((d, i) => { const w = lerp(now.home, now.away, i / 96); d.position.y = 0.62 + (0.35 + 0.45 * w) * beat((((i / 96) * 2.4 - (run || t * 0.6)) % 1 + 1) % 1); });
      houses.forEach(({ skin, lamp, waves }, j) => {
        const rings = j ? sepsis.awayRings : sepsis.homeRings; skin.color.lerp(rings ? red : green, k);
        lamp.position.x = houses[j].x + (rings ? 0.035 * Math.sin(t * 26) : 0);
        waves.forEach((w, i) => { const u = (t * 0.7 + i / 2) % 1; w.scale.setScalar(rings ? 0.7 + u * 1.1 : 0.0001); w.visible = rings && u < 0.92; });
      });
    };
  } },

  // Live models, football: the ball lies where the player stands in the row; two corner flags hold the range, and the fewer minutes were seen the further apart they are
  football: { still: 2.2, yaw: -0.16, look: [0, 1.25, 0], build(g) {
    const N = 9, X = (u) => -3.2 + 6.4 * u;
    put(g, box(7.8, 0.3, 3.1, C.white, 0.14), 0, 0.15, 0); put(g, box(7.5, 0.08, 2.8, C.mint, 0.04), 0, 0.31, 0);
    for (const x of [-3.2, 0, 3.2]) put(g, box(0.07, 0.03, 2.5, C.white, 0.01), x, 0.35, 0);
    const middle = put(g, ring(0.85, 0.035, C.white), 0, 0.35, 0); middle.rotation.x = Math.PI / 2; middle.scale.z = 0.4;
    const men = range(N).map((i) => { const skin = new T.MeshStandardMaterial({ roughness: 0.42, color: C.white }), m = put(g, group(), X((i + 0.5) / N), 0.35, -0.75); put(m, cyl(0.24, 0.1, C.ink), 0, 0.05, 0); put(m, cyl(0.24, 0.95, skin, 0.17), 0, 0.57, 0); put(m, ball(0.22, C.butter), 0, 1.2, 0); return { m, skin, u: (i + 0.5) / N }; });
    const flags = [-1, 1].map((side) => { const p = put(g, group(), 0, 0.35, 0.55); put(p, cyl(0.05, 2, C.ink), 0, 1, 0); const cloth = slab(0.7, 0.44, C.coral, { d: 0.05, r: 0.06 }); put(p, cloth, side * 0.38, 1.76, 0); return { p, cloth, side }; });
    const foot = put(g, group(), 0, 0.75, 0.75); put(foot, ball(0.42, C.white));
    const a = (1 + Math.sqrt(5)) / 2, out = new T.Vector3(0, 0, 1);
    for (const s1 of [-1, 1]) for (const s2 of [-a, a]) for (const v of [[0, s1, s2], [s1, s2, 0], [s2, 0, s1]]) { const n = new T.Vector3(...v).normalize(), patch = mesh(new T.CircleGeometry(0.15, 5), C.ink); patch.castShadow = false; patch.quaternion.setFromUnitVectors(out, n); patch.position.copy(n.multiplyScalar(0.424)); foot.add(patch); }
    const now = { at: scout.at, low: scout.low, high: scout.high }, white = new T.Color(C.white), blue = new T.Color(C.cobalt); let last = 0;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 4), few = !scout.set && (t % 9) > 5; last = t;
      const to = few ? { at: 0.72, low: 0.2, high: 0.96 } : scout, x0 = X(now.at); for (const q of ['at', 'low', 'high']) now[q] = lerp(now[q], to[q], k);
      const x = X(now.at), far = Math.abs(to.at - now.at); foot.position.set(x, 0.79 + Math.min(0.7, far * 2.5) + 0.05 * Math.abs(Math.sin(t * 2.6)), 0.75); foot.rotation.z -= (x - x0) / 0.42; foot.rotation.y = 0.3 * Math.sin(t * 0.7);
      flags.forEach(({ p, cloth, side }) => { p.position.x = side < 0 ? Math.min(X(now.low), x - 0.5) : Math.max(X(now.high), x + 0.5); cloth.rotation.y = 0.22 * Math.sin(t * 3 + side); p.rotation.z = 0.03 * Math.sin(t * 2 + side); });
      men.forEach(({ m, skin, u }, i) => { const inside = clamp(1 - Math.max(now.low - u, u - now.high, 0) * 8); skin.color.lerpColors(white, blue, inside); m.position.y = 0.35 + 0.16 * inside * Math.abs(Math.sin(t * 2.6 + i * 0.7)); });
    };
  } },

  // Live models, insurance: a pile of coins is the price under each umbrella; the car parks under the cheaper one
  insurance: { still: 2.6, yaw: -0.16, look: [0, 1.6, 0], build(g) {
    put(g, box(7.8, 0.3, 3.2, C.white, 0.14), 0, 0.15, 0); put(g, box(7.4, 0.06, 1.35, C.ink, 0.03), 0, 0.31, 0.72);
    const N = 8, H = 0.22, tall = (v) => 1 + 7 * clamp(v / 900) ** 0.6;
    const stand = (x, color) => {
      put(g, cyl(0.07, 2.9, C.ink), x, 1.75, -0.75);
      const top = put(g, group(), x, 2.55, -0.35); const dome = mesh(new T.SphereGeometry(1.45, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), color, { side: T.DoubleSide }); dome.scale.y = 0.62; put(top, dome); put(top, ball(0.1, C.ink), 0, 0.93, 0);
      return { top, coins: range(N).map((i) => put(g, cyl(0.42, H * 0.86, i % 2 ? C.white : C.butter), x + 1.5, 0.3 + H * (i + 0.5), -0.75)) };
    };
    const stands = [stand(-2.25, C.cobalt), stand(1.75, C.coral)], X = [-2.25, 1.75];
    const car = put(g, group(), 0, 0.34, 0.72), wheels = [];
    put(car, box(1.75, 0.42, 0.86, C.mint, 0.16), 0, 0.42, 0); put(car, box(0.95, 0.42, 0.76, C.mint, 0.16), -0.08, 0.76, 0); put(car, box(0.8, 0.26, 0.79, C.ink, 0.08), -0.08, 0.79, 0);
    put(car, ball(0.08, C.butter), 0.87, 0.46, 0.26);
    for (const x of [-0.52, 0.52]) for (const z of [-0.4, 0.4]) { const w = put(car, group(), x, 0.22, z), tyre = cyl(0.22, 0.16, C.ink); tyre.rotation.x = Math.PI / 2; put(w, tyre); put(w, box(0.24, 0.07, 0.18, C.white, 0.02)); wheels.push(w); }
    const now = { a: tall(insure.table), b: tall(insure.trees), x: null }; let last = 0;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 5); last = t;
      const swap = !insure.set && (t % 10) > 5.5, a = swap ? insure.trees : insure.table, b = swap ? insure.table : insure.trees, to = X[a < b ? 0 : 1];
      now.a = lerp(now.a, tall(a), k); now.b = lerp(now.b, tall(b), k); now.x ??= to; const x = lerp(now.x, to, 1 - Math.exp(-dt * 2.6)), speed = x - now.x; now.x = x;
      car.position.x = x; car.rotation.z = Math.max(-0.06, Math.min(0.06, speed * 0.6)); wheels.forEach((w) => { w.rotation.z = -x / 0.22; });
      stands.forEach(({ top, coins }, i) => { const n = i ? now.b : now.a, near = clamp(1 - Math.abs(x - X[i]) / 1.6); top.position.y = 2.55 + 0.16 * near + 0.03 * Math.sin(t * 1.8 + i * 2); size(top, 0.9 + 0.1 * near); coins.forEach((c, j) => size(c, clamp(n - j))); });
    };
  } },

  // Live models, bank fraud: cards wait in a row, riskiest first; the glass checks as many as the day allows and the visitor's card moves to its place
  // a coin per answer drops on the pile of a loan; the pile must reach over the bar
  credit: { still: 3.1, yaw: -0.16, look: [0, 1.7, 0], build(g) {
    const N = 7, H = 0.27, X = [-2.5, 0, 2.5], TOP = [6, 3, 2], INK = [C.butter, C.mint, C.lilac];
    put(g, box(7.8, 0.3, 2.7, C.white, 0.14), 0, 0.15, 0);
    const bar = put(g, box(7.4, 0.09, 0.09, C.coral, 0.04), 0, 1.5, 0.75);
    for (const x of [-3.7, 3.7]) put(g, box(0.16, 1.5, 0.16, C.ink, 0.05), x, 0.95, 0.75);
    const piles = X.map((x, j) => ({ x, coins: range(N).map((i) => put(g, cyl(0.72, H * 0.86, i % 2 ? C.white : INK[j]), x, 0, -0.25)), marks: [put(g, check(0.62), x, 0, 0), put(g, cross(0.62), x, 0, 0)] }));
    const now = { place: credit.place, cut: credit.cut }; let last = 0;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 5); last = t;
      now.place = lerp(now.place, credit.place, k); now.cut = lerp(now.cut, credit.cut, k);
      const line = 0.3 + H * (1.2 + 5.2 * now.cut); bar.position.y = line;
      const u = t % 7;
      piles.forEach(({ x, coins, marks }, j) => {
        const want = j === 1 ? 1 + now.place * 6 : TOP[j], down = s(u, 6.4, 6.9);
        coins.forEach((c, i) => {
          const full = clamp(want - i), fall = s(u, 0.15 + i * 0.3 + j * 0.12, 0.6 + i * 0.3 + j * 0.12), y = 0.3 + H * (i + 0.5);
          c.position.set(x + 0.05 * Math.sin(i * 2.3 + j), lerp(y + 2.6, y, fall * fall), -0.25); size(c, full * Math.min(1, fall * 4) * (1 - down));
        });
        const top = 0.3 + H * want, ok = top > line, seen = pop(s(u, 2.9, 3.3)) * (1 - down);
        marks.forEach((m, i) => { m.position.set(x, Math.max(top, line) + 0.75, 0.1); size(m, (i === 0) === ok ? seen : 0); });
      });
    };
  } },

  fraud: { still: 0.62, yaw: -0.14, look: [0, 1.5, 0], build(g) {
    const N = 8, X = (u) => -3.3 + 6.6 * u, bad = new Set([0, 2, 5]), far = (share) => Math.min(1, share) ** 0.42;
    put(g, box(7.6, 0.3, 2.7, C.white, 0.14), 0, 0.15, 0);
    const lit = put(g, box(1, 0.1, 1.2, C.cobalt, 0.05), 0, 0.33, -0.4);
    const person = (color) => { const c = group(slab(0.72, 1.2, color, { d: 0.08, r: 0.13 })); put(c, ball(0.155, C.ink), 0, 0.2, 0.08); put(c, box(0.46, 0.3, 0.1, C.ink, 0.13), 0, -0.2, 0.08); return c; };
    const cards = range(N).map((i) => { const skin = new T.MeshStandardMaterial({ roughness: 0.42 }), c = put(g, person(skin), X((i + 0.5) / N), 1.05, -0.45); c.rotation.set(-0.12, 0.3, 0); return { c, skin, bad: bad.has(i) }; });
    const mine = put(g, person(C.butter), 0, 1.05, 0.75), marks = [put(g, cross(0.6)), put(g, check(0.6))];
    const lens = put(g, group(), 0, 1.5, 0.35), disc = mesh(new T.CircleGeometry(0.6, 40), glass({ color: 0x8cc4ff, opacity: 0.3 })); disc.castShadow = false;
    put(lens, ring(0.64, 0.09, C.ink)); put(lens, disc); const grip = put(lens, cyl(0.1, 0.8, C.coral), 0.76, -0.74, 0); grip.rotation.z = 0.77;
    const now = { place: far(fraud.place), budget: far((fraud.budget * 30) / 108168) }, white = new T.Color(C.white), red = new T.Color(C.coral), grey = new T.Color(C.grey); let last = 0, hop = 0;
    return (t) => {
      const dt = Math.max(0, Math.min(0.1, t - last)), k = 1 - Math.exp(-dt * 5), to = far(fraud.place); last = t;
      hop = Math.abs(to - now.place); now.place = lerp(now.place, to, k); now.budget = lerp(now.budget, far((fraud.budget * 30) / 108168), k);
      const n = Math.max(1, Math.round(now.budget * N)), w = (6.6 * n) / N, step = (t / 1.15) % n, i = Math.floor(step), u = step - i;
      lit.scale.x = w; lit.position.x = -3.3 + w / 2;
      const x = lerp(X((i + 0.5) / N), X(((i + 1) % n + 0.5) / N), n > 1 ? s(u, 0.72, 1) : 0);
      lens.position.set(x, 1.3 + 0.35 * arc(s(u, 0.72, 1)), 0.4); lens.rotation.z = 0.08 * Math.sin(t * 2);
      cards.forEach(({ c, skin, bad: b }, j) => { skin.color.copy(b && j < n && (j < i || (j === i && u > 0.25)) ? red : j < n ? white : grey); c.position.y = 1.05 + (j === i ? 0.12 * arc(u) : 0); });
      const seen = pop(s(u, 0.25, 0.42)) * (1 - s(u, 0.66, 0.74)); marks.forEach((m, j) => { m.position.set(X((i + 0.5) / N), 2.35, 0.1); size(m, (j === 0) === cards[i].bad ? seen : 0); });
      mine.position.set(X(now.place), 1.05 + Math.min(0.9, hop * 3) + 0.04 * Math.sin(t * 2.4), 0.95); mine.rotation.set(-0.12, 0.3, 0);
    };
  } },

  // Agent-Memory-RAG: talk goes in, dated cards come out; a newer card strikes the old one
  memory: { still: 6.6, build(g) {
    const talk = range(4).map((i) => put(g, bubble(['I moved', 'to Rome', 'my cat', 'on Friday'][i], 1.75, 0.62, i % 2 ? C.white : C.lilac, { size: 0.3 })));
    put(g, box(2.7, 0.85, 1.7, C.butter, 0.16), 1.75, 0.43, 0); put(g, box(2.34, 0.1, 1.34, C.ink, 0.04), 1.75, 0.85, 0);
    range(4).forEach((i) => { const c = put(g, slab(1.7, 1, [C.sky, C.white, C.mint, C.white][i], { d: 0.06, r: 0.1 }), 1.75, 1, -0.5 + i * 0.22); c.rotation.x = -0.12; });
    const card = (label, color) => plate(label, 1.7, 1, color, { size: 0.34, d: 0.07, r: 0.1 });
    const old = put(g, card('Paris', C.white)), now = put(g, card('Rome', C.white)), strike = put(old, box(1.5, 0.1, 0.06, C.coral, 0.03), 0, 0, 0.1); strike.rotation.z = 0.2;
    return (t) => {
      const p = (t / 9) % 1;
      talk.forEach((b, i) => { const u = (i / 4 + t / 9) % 1; b.position.set(-2.05 + (i % 2 ? 0.45 : -0.15), 0.55 + u * 3.1, 0.2); b.rotation.y = 0.25; size(b, s(u, 0, 0.1) * (1 - s(u, 0.86, 1))); });
      const fly = s(p, 0.08, 0.3), out = s(p, 0.36, 0.46), drop = s(p, 0.72, 0.88);
      now.position.set(lerp(-1.2, 1.75, fly), lerp(1.9, 1.25, fly) + 1.3 * arc(fly) + 0.5 * out * (1 - drop), lerp(0.6, 0.62, fly) ); now.rotation.set(-0.12, 0.5 * (1 - fly), 0.2 * arc(fly));
      size(now, pop(s(p, 0.04, 0.12)) * (1 - s(p, 0.95, 1)));
      old.position.set(1.75 + 0.35 * out, 1.1 + 1.75 * out - 0.9 * drop, 0.25 + 1.2 * drop); old.rotation.set(-0.12 - 0.4 * drop, 0, -0.14 * out - 0.5 * drop);
      size(old, s(p, 0.3, 0.36) * (1 - s(p, 0.84, 0.9))); strike.scale.x = Math.max(0.001, s(p, 0.5, 0.6));
    };
  } },

  // Knowledge-Freshness-RAG: slide to a date and the version that was valid then steps forward
  freshness: { still: 3.1, build: (g) => shelf(g) },
  // the same shelf of years, moved by the visitor of "The law on any day"
  law: { still: 3.1, build: (g) => shelf(g, law) },

  // Multilingual-Support-RAG: six languages, one help article
  multilingual: { still: 1.4, fov: 22, look: [0, 1.6, 0], yaw: 0, build(g) {
    const art = put(g, group(), 0, 1.55, 0); put(art, page(1.55, 2.1, { lines: 9, mark: 4 })); put(g, cyl(0.95, 0.24, C.ink, 0.85), 0, 0.12, 0);
    const words = ['Hello', 'Merhaba', 'Привет', 'Привіт', 'Hallo', 'Hoi'], tone = [C.coral, C.butter, C.sky, C.mint, C.lilac, C.white];
    const b = words.map((w, i) => put(g, bubble(w, 1.42, 0.66, tone[i], { size: 0.32, fg: i === 0 ? '#fff' : '#25233d' }))), dot = put(g, ball(0.13, C.cobalt));
    return (t) => {
      const q = ((t / 9) % 1) * 6, now = Math.floor(q), k = q - now;
      b.forEach((m, i) => { const a = (i / 6) * Math.PI * 2 + t * 0.22; m.position.set(Math.cos(a) * 2.75, 1.85 + 0.85 * Math.sin(a * 1 + i * 1.7 + t * 0.4), Math.sin(a) * 1.55); size(m, 1 + 0.16 * (i === now ? arc(k) : 0)); });
      dot.position.lerpVectors(b[now].position, art.position, s(k, 0.25, 0.8)); dot.position.y += 0.4 * arc(s(k, 0.25, 0.8)); dot.position.z += 0.3; size(dot, on(k, 0.2, 0.88, 0.08)); art.rotation.y = 0.12 * Math.sin(t * 0.8);
    };
  } },

  // Financial-Reports-Multimodal-RAG: the chart stands up from the page, the lens finds one bar
  finance: { still: 4.4, fov: 20, look: [0, 1.15, 0], build(g) {
    const sheet = put(g, page(5, 3.5, { lines: 9 }), 0, 0.08, 0.2); sheet.rotation.x = -Math.PI / 2;
    const top = put(g, slab(3.9, 1.9, C.white, { d: 0.03, r: 0.1 }), 0.15, 0.17, 0.1); top.rotation.x = -Math.PI / 2;
    const H = [0.9, 1.35, 1.1, 1.95, 1.6], tint = [C.sky, C.sky, C.sky, C.sky, C.sky];
    const bars = H.map((h, i) => put(g, box(0.5, h, 0.5, new T.MeshStandardMaterial({ color: tint[i], roughness: 0.4 }), 0.1), -1.35 + i * 0.75, 0.2 + h / 2, 0));
    const lens = put(g, group()); put(lens, ring(0.62, 0.09, C.ink)); const gl = put(lens, mesh(new T.CircleGeometry(0.6, 40), glass({ opacity: 0.25, side: T.DoubleSide }))); gl.castShadow = false;
    const grip = put(lens, cyl(0.1, 1.1, C.coral), 0.8, -0.8, 0); grip.rotation.z = Math.PI / 4;
    const a = new T.Color(C.sky), c = new T.Color(C.cobalt), stops = [0, 2, 1, 4, 3, 3, 0];
    return (t) => {
      const q = ((t / 10) % 1) * 6, i = Math.floor(q), x = lerp(stops[i], stops[i + 1], s(q - i, 0.45, 1)), up = Math.min(1, 0.35 + s(q, 0, 0.8)) - 0.65 * s(q, 5.6, 6);
      bars.forEach((b, j) => { const k = clamp(1 - Math.abs(x - j)); b.scale.y = up; b.position.y = 0.2 + (H[j] * up) / 2; b.material.color.lerpColors(a, c, k); });
      const j = Math.round(x); lens.position.set(-1.35 + x * 0.75, 0.55 + lerp(H[Math.floor(x)], H[Math.ceil(x)], x % 1) * up * 0.72, 0.85); lens.rotation.z = 0.06 * Math.sin(t * 2);
    };
  } },

  // Hybrid-Retrieval-Lab-RAG: two ranked lists slide into one
  hybrid: { still: 4.6, build(g) {
    const make = (color) => range(4).map(() => { const r = put(g, group()); put(r, slab(1.75, 0.42, color, { d: 0.42, r: 0.12 })); put(r, slab(0.95, 0.1, C.white, { d: 0.02, r: 0.05 }), 0.12, 0, 0.24); put(r, ball(0.09, C.white), -0.62, 0, 0.24); return r; });
    const A = make(C.coral), B = make(C.cobalt); put(g, box(2.4, 0.2, 1, C.ink, 0.1), 0, 0.1, 0); for (const x of [-2.75, 2.75]) put(g, box(2.1, 0.2, 1, C.white, 0.1), x, 0.1, 0);
    return (t) => {
      const p = (t / 8) % 1;
      [A, B].forEach((list, side) => list.forEach((r, i) => {
        const n = i * 2 + side, a = 0.1 + (7 - n) * 0.045, k = s(p, a, a + 0.13) * (1 - s(p, 0.8 + n * 0.012, 0.9 + n * 0.012)), home = side ? 2.75 : -2.75;
        r.position.set(lerp(home, 0, k), lerp(0.48 + (3 - i) * 0.56, 0.46 + (7 - n) * 0.42, k) + 0.35 * arc(k), 0.5 * arc(k)); r.scale.set(1, lerp(1, 0.74, k), 1); r.rotation.y = (side ? -1 : 1) * 0.25 * (1 - k);
      }));
    };
  } },

  // Visa-Rules-Citation-RAG: the paragraph is lifted out and stamped with its source
  visa: { still: 5, build(g) {
    const doc = put(g, page(2.5, 3.2, { lines: 9, mark: 4 }), -1.55, 1.75, -0.4); doc.rotation.set(-0.08, 0.3, 0);
    const card = put(g, group()); put(card, box(2.5, 0.12, 1.5, C.butter, 0.06)); range(3).forEach((i) => put(card, box([1.1, 1.3, 0.8][i], 0.03, 0.1, C.ink, 0.01), -0.4 - [0.1, 0, 0.25][i], 0.07, -0.35 + i * 0.3));
    const mark = put(card, group(), 0.75, 0.075, 0.15); const o = put(mark, ring(0.34, 0.035, C.red)); o.rotation.x = Math.PI / 2; const v = put(mark, check(0.3, C.red)); v.rotation.x = -Math.PI / 2;
    const st = put(g, group()); put(st, cyl(0.5, 0.24, C.ink), 0, 0.12, 0); put(st, cyl(0.2, 0.7, C.coral, 0.13), 0, 0.56, 0); put(st, ball(0.27, C.coral), 0, 1.02, 0);
    return (t) => {
      const p = (t / 8) % 1, k = s(p, 0.08, 0.32), gone = s(p, 0.92, 0.99), hit = s(p, 0.44, 0.52), up = s(p, 0.57, 0.7);
      card.position.set(lerp(-1.4, 1.55, k), lerp(1.7, 0.1, k) + 0.7 * arc(k), lerp(0, 0.75, k)); card.rotation.set(lerp(Math.PI / 2, 0, k), lerp(0.3, -0.12, k), 0); size(card, s(p, 0.05, 0.12) * (1 - gone));
      st.position.set(2.27, lerp(2.5, 0.18, hit) + 2.3 * up, 0.98); st.position.y = Math.min(st.position.y, 2.5); st.rotation.z = 0.12 * (1 - hit) + 0.12 * up; size(mark, p > 0.515 ? 1 - gone : 0);
    };
  } },

  // Text2SQL-Analyst-RAG: a question becomes a table, a hostile command bounces off
  sql: { still: 6.95, fov: 22, build(g) {
    const db = put(g, group(), 0, 0, -0.1); range(3).forEach((i) => { put(db, cyl(0.95, 0.56, [C.cobalt, C.sky, C.cobalt][i]), 0, 0.34 + i * 0.64, 0); put(db, ball(0.07, C.white), 0.35, 0.34 + i * 0.64, 0.9); });
    const dome = put(g, mesh(new T.SphereGeometry(1.75, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2), glass({ color: 0xbfe6ff, opacity: 0.2 })), 0, 0.02, -0.1); dome.castShadow = false;
    const q = put(g, bubble('How many?', 1.75, 0.68, C.white, { size: 0.3 })), bad = put(g, plate('DROP', 1.3, 0.62, C.coral, { fg: '#fff', size: 0.36, d: 0.26 }));
    const tab = put(g, group(), 2.85, 0, 0.35); const cells = range(12).map((i) => put(tab, box(0.46, 0.34, 0.16, i < 3 ? C.ink : i === 7 ? C.butter : C.white, 0.06), -0.54 + (i % 3) * 0.54, 2.05 - Math.floor(i / 3) * 0.44, 0));
    return (t) => {
      const p = (t / 10) % 1, k = s(p, 0.06, 0.24), h = clamp((p - 0.56) / 0.12), b = clamp((p - 0.68) / 0.16);
      q.position.set(lerp(-3.1, -0.1, k), lerp(2.6, 2.5, k) + 0.4 * arc(k), 0.3 * (1 - k)); size(q, pop(s(p, 0.01, 0.07)) * (1 - s(p, 0.2, 0.27)));
      db.scale.set(1 + 0.07 * arc((p - 0.24) / 0.08), 1 - 0.09 * arc((p - 0.24) / 0.08), 1 + 0.07 * arc((p - 0.24) / 0.08));
      cells.forEach((c, i) => size(c, pop(s(p, 0.3 + i * 0.012, 0.36 + i * 0.012)) * (1 - s(p, 0.92, 0.97))));
      bad.position.set(b > 0 ? -1.95 - 1.7 * b : lerp(-4.4, -1.95, h * h), b > 0 ? 1.25 + 1.1 * arc(b * 0.9) - 0.95 * b * b : lerp(1.7, 1.25, h), 0.55); bad.rotation.z = b * 2.4; size(bad, s(p, 0.54, 0.58) * (1 - s(p, 0.86, 0.91)));
      dome.material.opacity = 0.2 + 0.4 * arc((p - 0.67) / 0.08); dome.scale.setScalar(1 + 0.04 * arc((p - 0.67) / 0.08));
    };
  } },

  // Codebase-QA-RAG: a function lights up, and so does everyone who calls it
  codebase: { still: 4.7, build(g) {
    const W = [[0, 1.5, C.lilac], [0.35, 1.9, C.sky], [0.35, 1.2, C.white], [0.7, 1.6, C.mint], [0.7, 0.9, C.white], [0.35, 1.4, C.butter], [0, 0.8, C.lilac]];
    const main = put(g, slab(3.3, 3.3, C.ink, { d: 0.2, r: 0.2 }), -1.45, 1.75, -0.1); main.rotation.y = 0.22;
    const rows = W.map(([x, w, c], i) => put(main, box(w, 0.2, 0.12, c, 0.06), -1.3 + x + w / 2, 1.2 - i * 0.4, 0.16));
    const glow = put(main, box(2.9, 0.36, 0.05, C.cobalt, 0.02), 0, 0, 0.125);
    const side = [[2.1, 2.75, 0.1], [2.5, 1, 0.5]].map((p, k) => { const f = put(g, slab(1.7, 1.35, C.white, { d: 0.16, r: 0.16 }), ...p); f.rotation.y = -0.25; range(3).forEach((i) => put(f, box([1, 0.7, 0.9][i], 0.14, 0.08, i === 1 ? C.coral : C.grey, 0.04), -0.55 + [1, 0.7, 0.9][i] / 2, 0.34 - i * 0.32, 0.12)); return f; });
    const wires = side.map((f, k) => curve([[0.15, 1.75, 0.35], [0.8, k ? 1.2 : 2.3, 0.7], [f.position.x - 0.85, f.position.y, f.position.z + 0.2]])); wires.forEach((w) => g.add(tube(w, 0.045, C.butter)));
    const dots = wires.flatMap((w) => [0, 0.5].map((o) => ({ m: put(g, ball(0.11, C.coral)), w, o })));
    const stops = [0, 5, 2, 3, 3];
    return (t) => {
      const p = (t / 9) % 1, q = Math.min(p / 0.55, 0.999) * 4, i = Math.floor(q), y = lerp(stops[i], stops[i + 1], s(q - i, 0.5, 1)), hit = on(p, 0.5, 0.97, 0.05);
      glow.position.y = 1.2 - y * 0.4; rows.forEach((r, j) => (r.position.z = 0.16 + 0.14 * clamp(1 - Math.abs(y - j)) ));
      side.forEach((f, k) => size(f, 0.94 + 0.12 * hit)); dots.forEach(({ m, w, o }) => { const u = (t * 0.6 + o) % 1; m.position.copy(w.getPoint(1 - u)); size(m, hit * arc(u) ** 0.4); });
    };
  } },

  // Mission-Control-RAG: the guard looks at every question and sends it through one of five doors; a hostile one bounces off
  mission: { still: 1.32, fov: 25, look: [0, 1.62, 0], yaw: 0, build(g) {
    const names = ['Text', 'SQL', 'Graph', 'Agent', 'Chat'], tone = [C.coral, C.sky, C.mint, C.butter, C.white], X = names.map((_, i) => (i - 2) * 1.62), order = [1, 2, -1, 3, 0, 4];
    put(g, box(8.6, 0.16, 3.6, C.white, 0.08), 0, 0.02, 0.2); put(g, box(8.5, 0.72, 1.3, C.lilac, 0.12), 0, 0.4, -0.95);
    const doors = names.map((n, i) => {
      const d = put(g, group(), X[i], 0.74, -0.95 + 0.06 * Math.abs(i - 2)); d.rotation.y = -0.09 * (i - 2);
      put(d, box(1.4, 2.1, 0.5, tone[i], 0.2), 0, 1.05, 0); const hole = put(d, slab(0.86, 1.2, C.ink, { d: 0.06, r: 0.42 }), 0, 0.72, 0.25);
      const glow = put(d, slab(0.86, 1.2, C.butter, { d: 0.06, r: 0.42, emissive: 0xffc21f, emissiveIntensity: 0.55 }), 0, 0.72, 0.27);
      const sign = put(d, plate(n, 1.2, 0.46, C.white, { size: 0.29, d: 0.1 }), 0, 1.72, 0.32); return Object.assign(d, { hole, glow, sign });
    });
    const bot = robot(C.cobalt); put(g, bot.g, 0, 0.1, 0.95); bot.g.scale.setScalar(0.72);
    const good = put(g, ball(0.25, C.cobalt, { roughness: 0.2 })), bad = put(g, plate('DROP', 0.98, 0.5, C.red, { fg: '#fff', size: 0.29, d: 0.22 }));
    return (t) => {
      const u = (t / 2.1) % order.length, i = Math.floor(u), k = u - i, to = order[i], stop = to < 0, m = stop ? bad : good, came = s(k, 0, 0.3), go = clamp((k - 0.42) / 0.34), aim = s(k, 0.26, 0.42) * (1 - s(k, 0.86, 1));
      const from = [lerp(-4.6, -1.05, came), 0.36, 1.75]; size(good, stop ? 0 : s(k, 0, 0.06) * (1 - s(k, 0.72, 0.78))); size(bad, stop ? s(k, 0, 0.06) * (1 - s(k, 0.84, 0.92)) : 0);
      if (stop) { m.position.set(lerp(from[0], -4.4, go), 0.5 + 1.5 * arc(go), 1.75); m.rotation.z = 3 * go; } else { m.position.set(lerp(from[0], X[to], go), 0.36 + 1.05 * go + 1.05 * arc(go), lerp(1.75, -0.6, go)); m.rotation.set(0, 0, -came * 9); }
      const turn = stop ? -0.75 : clamp(X[to] / 3.3); bot.head.rotation.y = lerp(-0.7 * on(k, 0.02, 0.4, 0.1), turn, aim); bot.body.rotation.y = 0.3 * turn * aim; bot.blink(t);
      bot.arms.forEach((a) => { const mine = stop || (X[to] === 0 ? a.side > 0 : Math.sign(X[to]) === a.side); a.rotation.z = a.side * (0.12 + (mine ? 1.75 : 0.1) * aim); });
      doors.forEach((d, j) => { const h = j === to ? on(k, 0.68, 1, 0.08) : 0; size(d.glow, h); d.scale.setScalar(1 + 0.06 * arc(clamp((k - 0.7) / 0.22)) * (j === to)); });
    };
  } },

  // Customer-Support-Agent: questions are answered at once; a coin has to stop at the gate until a person presses the button
  support: { still: 6.2, fov: 23.5, look: [0, 1.38, 0], yaw: -0.1, build(g) {
    put(g, box(7.6, 0.5, 1.5, C.white, 0.14), 0, 0.25, 0.1); put(g, box(7.2, 0.1, 0.9, C.ink, 0.05), 0, 0.54, 0.1);
    const rolls = range(13).map((i) => { const r = put(g, cyl(0.1, 0.86, C.grey), -3.3 + i * 0.55, 0.58, 0.1); r.rotation.x = Math.PI / 2; return r; });
    const bot = robot(C.cobalt); put(g, bot.g, -2.45, 0.1, -1.35); bot.g.scale.setScalar(1.12);
    const ask = put(g, bubble('?', 1.05, 0.8, C.white, { size: 0.52 }), -3.35, 3.05, 0.1), pay = put(g, bubble('£', 1.05, 0.8, C.butter, { size: 0.5 }), -3.35, 3.05, 0.1);
    const note = put(g, page(0.95, 1.2, { lines: 5, mark: 2 })), tick = put(note, check(0.42), 0.36, -0.42, 0.14);
    put(g, box(0.3, 2.6, 0.3, C.lilac, 0.1), 0.55, 1.3, -0.75);
    put(g, box(0.34, 0.26, 1.3, C.lilac, 0.1), 0.55, 2.55, -0.25); const bar = put(g, box(0.22, 1.2, 0.95, C.coral, 0.09), 0.55, 1.24, 0.1);
    const lamps = [C.butter, C.mint].map((c) => put(g, ball(0.24, c, { emissive: c, emissiveIntensity: 0.55 }), 0.55, 2.88, 0.1));
    const desk = put(g, group(), 2.1, 0, 1.5); put(desk, box(1.5, 0.5, 1, C.ink, 0.14), 0, 0.25, 0); const knob = put(desk, cyl(0.34, 0.2, C.mint), 0, 0.6, 0);
    const hand = put(g, group()); put(hand, cyl(0.2, 1.5, C.cobalt, 0.24), 0, 1.25, 0); put(hand, cyl(0.26, 0.2, C.white), 0, 0.48, 0); put(hand, ball(0.27, 0xffc9a6), 0, 0.24, 0); const tip = put(hand, cyl(0.09, 0.34, 0xffc9a6), 0, 0.02, 0.06); tip.castShadow = false;
    const coin = group(); g.add(coin); const disc = put(coin, cyl(0.4, 0.14, C.butter)); disc.rotation.x = Math.PI / 2; for (const z of [0.075, -0.075]) { const f = put(coin, face(0.6, 0.6, text('£', 0.44)), 0, 0, z); if (z < 0) f.rotation.y = Math.PI; }
    put(g, box(1.1, 0.14, 1.1, C.mint, 0.06), 3.35, 0.62, 0.1); const sides = [[0, 0.52], [0, -0.52]].map(([x, z]) => put(g, box(1.1, 0.72, 0.1, C.mint, 0.05), 3.35 + x, 0.94, 0.1 + z)); sides.push(put(g, box(0.1, 0.72, 1.1, C.mint, 0.05), 3.86, 0.94, 0.1));
    return (t) => {
      const u = t % 9, q = on(u, 0.2, 2.9, 0.25), r = on(u, 3.1, 8.5, 0.25);
      size(ask, pop(s(u, 0.2, 0.55)) * (1 - s(u, 2.4, 2.7))); size(pay, pop(s(u, 3.1, 3.45)) * (1 - s(u, 4.2, 4.5)));
      const give = s(u, 1, 1.9); note.position.set(lerp(-2.2, -1.1, give), lerp(1.4, 1.75, give) + 0.5 * arc(give), lerp(-0.6, 0.9, give)); note.rotation.y = 0.12; size(note, pop(s(u, 0.95, 1.3)) * (1 - s(u, 2.7, 2.95))); size(tick, pop(s(u, 1.85, 2.15)));
      const a = s(u, 3.9, 5), b = s(u, 6.55, 7.5), x = lerp(lerp(-1.6, -0.12, a), 3.35, b); coin.position.set(x, 1.06 - 0.02 * b, 0.1); coin.rotation.z = -(x + 1.6) * 4.245; size(coin, pop(s(u, 3.6, 3.95)) * (1 - s(u, 8.5, 8.75)));
      rolls.forEach((m) => { m.rotation.y = -(x + 1.6) / 0.1; });
      const press = on(u, 5.9, 6.5, 0.16), ok = on(u, 6.05, 8, 0.05), near = on(u, 5.2, 7.2, 0.5); hand.position.set(2.1, lerp(3.4, 1.06, near) - 0.32 * press, 1.5); knob.position.y = 0.6 - 0.09 * press; size(hand, near > 0.01 ? 1 : 0);
      bar.position.y = 1.24 + 1.12 * on(u, 6.2, 7.9, 0.3); size(lamps[0], 1 - ok); size(lamps[1], ok); lamps[0].scale.multiplyScalar(1 + 0.18 * on(u, 4.9, 6, 0.1) * Math.sin(t * 9));
      bot.blink(t); bot.head.rotation.y = lerp(-0.5, 0.5, Math.max(give * q, a * r)); bot.arms.forEach((m) => { m.rotation.z = m.side * (0.12 + (m.side > 0 ? 1.1 * Math.max(on(u, 0.9, 2.2, 0.3), on(u, 3.6, 4.8, 0.3)) : 0)); });
    };
  } },

  // AI-Incident-Triage-Agent: the front tower cries, the robot follows the red cable to the one that is broken and repairs it after a yes
  triage: { still: 5.3, fov: 23, look: [0, 1.5, 0], yaw: -0.12, build(g) {
    put(g, box(6.9, 0.2, 3.3, C.ink, 0.1), -0.4, 0.1, -0.05);
    const X = [-2.7, -0.55, 1.6], Z = [-0.55, -0.55, -0.55], towers = X.map((x, i) => {
      const w = put(g, group(), x, 0.2, Z[i]); put(w, box(1.25, 2.3, 1.1, [C.lilac, C.sky, C.cobalt][i], 0.16), 0, 1.15, 0);
      const rows = range(3).map((k) => { const y = 0.5 + k * 0.62; put(w, box(0.95, 0.42, 0.1, C.ink, 0.06), 0, y, 0.56); return [C.mint, C.red].map((c) => put(w, ball(0.085, c, { emissive: c, emissiveIntensity: 0.7 }), -0.3, y, 0.63)).concat(put(w, box(0.42, 0.07, 0.04, C.grey, 0.02), 0.14, y, 0.62)); });
      return { w, rows };
    });
    const bell = put(g, group(), X[0], 2.5, Z[0]); put(bell, cyl(0.34, 0.14, C.ink), 0, 0.07, 0); const dome = put(bell, ball(0.3, C.red, { emissive: 0xe5264a, emissiveIntensity: 0.5 }), 0, 0.24, 0), calm = put(bell, ball(0.3, C.mint), 0, 0.24, 0);
    const wire = (a, b) => [C.red, C.mint].map((c) => { const m = tube([[a, 2.3, -0.9], [(a + b) / 2, 2.95, -0.9], [b, 2.3, -0.9]], 0.06, c, 40); g.add(m); return m; }), wires = [wire(X[0], X[1]), wire(X[1], X[2])];
    const bot = robot(C.butter); g.add(bot.g); bot.g.scale.setScalar(0.92); const lamp = put(bot.g, group(), 0.78, 0.62, 0.42); put(lamp, cyl(0.16, 0.1, C.ink), 0, -0.17, 0); put(lamp, cyl(0.13, 0.26, C.butter, 0.13, { emissive: 0xffc21f, emissiveIntensity: 0.9 })); put(lamp, cyl(0.16, 0.08, C.ink), 0, 0.17, 0);
    const ask = put(g, bubble('OK?', 1.15, 0.74, C.white, { size: 0.38 }), 2.55, 2.95, 0.95), yes = put(g, bubble('Yes', 1.15, 0.74, C.mint, { size: 0.38 }), 2.95, 1.75, 1.3);
    return (t) => {
      const u = t % 9.5, well = s(u, 6.9, 7.3) * (1 - s(u, 9.1, 9.4)), cry = 1 - well;
      const x = [-2.7, -0.55, 1.6].reduce((at, goal, i) => (i ? lerp(at, goal, s(u, 0.5 + i * 1.45, 1.15 + i * 1.45)) : goal), -2.7), back = s(u, 8.3, 9.3);
      bot.g.position.set(lerp(x, -2.7, back) - 0.05, 0.2 + 0.05 * Math.abs(Math.sin(t * 7)) * (on(u, 1.95, 2.6) + on(u, 3.4, 4.05) + on(u, 8.3, 9.3) > 0.2), 1.05); bot.g.rotation.y = 0.9 * (on(u, 1.85, 2.7, 0.15) + on(u, 3.3, 4.15, 0.15)) - 0.9 * on(u, 8.2, 9.3, 0.15); bot.blink(t); bot.arms[1].rotation.z = 0.35 + 1.2 * on(u, 6.3, 7.1, 0.2); bot.head.rotation.x = -0.14 * on(u, 0.3, 6, 0.2);
      towers.forEach(({ w, rows }, i) => { const shake = i === 2 ? 0.035 * Math.sin(t * 34) * on(u, 4, 6.8, 0.2) : 0; w.rotation.z = shake; rows.forEach(([ok, bad], k) => { const hurt = cry * (i === 2 || k < 2 - i + (i === 0) ? 1 : 0), pulse = 0.85 + 0.25 * Math.sin(t * 8 + k); size(bad, hurt * pulse); size(ok, 1 - hurt); }); });
      size(dome, cry); size(calm, well); bell.rotation.z = 0.14 * Math.sin(t * 22) * cry * (1 - s(u, 1.5, 2)); wires.forEach(([bad, ok]) => { bad.visible = well < 0.5; ok.visible = !bad.visible; });
      size(ask, pop(s(u, 4.5, 4.85)) * (1 - s(u, 6.6, 6.8))); size(yes, pop(s(u, 5.5, 5.85)) * (1 - s(u, 7, 7.2)));
    };
  } },

  // Multi-Agent-Deep-Research: one question becomes three errands, a slip without proof is thrown away, the rest becomes a report
  team: { still: 7.2, fov: 24.5, look: [0.1, 1.4, 0], yaw: -0.08, build(g) {
    const X = [-2.5, 0, 2.3], tone = [C.coral, C.mint, C.lilac];
    put(g, box(2.1, 0.85, 1.2, C.ink, 0.14), 0, 0.42, -2.1); const boss = robot(C.cobalt); put(g, boss.g, 0, 0.85, -2.1); boss.g.scale.setScalar(0.95);
    const crew = X.map((x, i) => { const d = put(g, group(), x, 0, 0); put(d, box(1.7, 0.7, 0.8, C.white, 0.14), 0, 0.35, 0.35); range(3).forEach((k) => { put(d, box(0.62, 0.14, 0.44, [C.cobalt, C.butter, C.coral][(k + i) % 3], 0.04), 0.46, 0.78 + k * 0.145, 0.35).rotation.y = 0.16 * (k - 1); }); const r = robot(tone[i]); put(d, r.g, -0.25, 0.1, -0.5); r.g.scale.setScalar(0.72); return r; });
    const task = put(g, page(0.7, 0.9, { lines: 4, color: C.butter })), tasks = X.map(() => put(g, page(0.5, 0.62, { lines: 3, color: C.butter }))), slips = X.map(() => put(g, page(0.5, 0.62, { lines: 3, mark: 1 }))), no = put(slips[2], cross(0.42), 0, 0, 0.12);
    const bin = put(g, mesh(new T.CylinderGeometry(0.44, 0.34, 0.7, 30, 1, true), C.grey, { side: T.DoubleSide }), 3.5, 0.35, 1.3); bin.receiveShadow = false;
    const report = put(g, page(1.15, 1.5, { lines: 7, mark: 3 }), 0, 0.95, 1.75), seal = put(report, check(0.5), 0.42, -0.5, 0.14); report.rotation.x = -0.12;
    return (t) => {
      const u = t % 9; size(task, pop(s(u, 0.2, 0.6)) * (1 - s(u, 1.15, 1.35))); task.position.set(0.95, 2.35, -1.5);
      tasks.forEach((m, i) => { const k = s(u, 1.2 + i * 0.12, 2 + i * 0.12); m.position.set(lerp(0.95, X[i] - 0.25, k), lerp(2.35, 0.95, k) + 0.9 * arc(k), lerp(-1.5, 0.35, k)); m.rotation.x = -0.9 * k; size(m, s(u, 1.15, 1.3) * (1 - s(u, 3.4, 3.6))); });
      slips.forEach((m, i) => { const up = s(u, 3.5 + i * 0.1, 4 + i * 0.1), go = s(u, 5 + i * 0.1, 5.8 + i * 0.1), lost = i === 2; m.position.set(lerp(X[i] - 0.25, lost ? 3.5 : 0, go), lerp(1, 2.05, up) * (1 - go) + (lost ? 0.35 : 1.1) * go + 0.5 * arc(go), lerp(0.4, lost ? 1.3 : 1.6, go)); m.rotation.z = lost ? 2.4 * go : 0; size(m, pop(s(u, 3.45, 3.75)) * (1 - s(u, 5.75 + i * 0.1, 5.95 + i * 0.1) * 1)); }); size(no, pop(s(u, 4.3, 4.6)));
      size(report, pop(s(u, 5.85, 6.35)) * (1 - s(u, 8.5, 8.8))); size(seal, pop(s(u, 6.8, 7.1)));
      crew.forEach((r, i) => { const busy = on(u, 2.1, 3.5, 0.2); r.head.rotation.x = 0.35 * busy; r.head.rotation.y = busy * 0.3 * Math.sin(t * 3 + i * 2); r.arms.forEach((a) => { a.rotation.z = a.side * (0.15 + 0.5 * on(u, 3.6, 5, 0.2)); }); r.blink(t + i); });
      boss.blink(t + 1); boss.arms.forEach((a) => { a.rotation.z = a.side * (0.15 + (a.side > 0 ? 1.5 : 0.2) * on(u, 0.3, 1.9, 0.25)); }); boss.head.rotation.y = 0.35 * Math.sin(t * 0.9) * on(u, 2, 8, 0.3);
    };
  } },

  // PR-Review-Agent: a suspicion is only a guess; the machine runs the code, and a red lamp makes it a comment
  review: { still: 6.1, fov: 23, look: [0, 1.5, 0], yaw: -0.12, build(g) {
    const sheet = put(g, page(1.9, 2.5, { lines: 9, title: false, mark: 5 }), -2.75, 1.45, -0.3); sheet.rotation.y = 0.22; put(g, box(1.6, 0.2, 0.9, C.ink, 0.08), -2.75, 0.1, -0.3);
    const bug = put(sheet, group(), 0.45, -0.42, 0.16); put(bug, ball(0.17, C.red)).scale.set(1.25, 0.9, 0.7); put(bug, ball(0.1, C.ink), 0.2, 0, 0.02); for (const k of [-0.1, 0, 0.1]) put(bug, box(0.03, 0.42, 0.03, C.ink, 0.01), k, 0, -0.02);
    const glassy = put(g, group()); const hoop = put(glassy, ring(0.5, 0.07, C.ink)); hoop.castShadow = true; const lens = put(glassy, cyl(0.48, 0.03, glass({ color: 0x8cc4ff, opacity: 0.3 }))); lens.rotation.x = Math.PI / 2; put(glassy, box(0.14, 0.75, 0.14, C.coral, 0.05), 0.48, -0.66, 0).rotation.z = 0.62;
    const lab = put(g, group(), 0.75, 0, -0.35); put(lab, box(2.1, 1.7, 1.5, C.cobalt, 0.24), 0, 0.85, 0); put(lab, plate('RUN', 1.15, 0.5, C.white, { size: 0.31, d: 0.1 }), 0, 0.62, 0.78); put(lab, box(1.3, 0.14, 0.7, C.ink, 0.05), 0, 1.7, 0.1);
    const lights = [C.grey, C.red].map((c, i) => put(lab, ball(0.19, c, i ? { emissive: c, emissiveIntensity: 0.7 } : {}), 0.72, 1.24, 0.72)), dots = range(3).map((i) => put(lab, box(0.16, 0.1, 0.06, C.sky, 0.03), -0.72 + i * 0.24, 1.24, 0.76));
    const guess = put(g, bubble('?', 0.95, 0.74, C.butter, { size: 0.46 })), card = put(g, page(0.62, 0.78, { lines: 3, mark: 1 }));
    const note = put(g, group(), 2.95, 1.75, 0.1); put(note, slab(1.55, 1.05, C.white, { tail: true, r: 0.24, d: 0.16 })); put(note, face(1.4, 0.95, (x, w, h) => { text('390, not 0', 0.25)(x, w, h * 0.72); x.fillStyle = '#c9c8d8'; x.beginPath(); x.roundRect(w * 0.16, h * 0.62, w * 0.68, 0.1, 0.05); x.fill(); }), 0, 0, 0.12); const proof = put(note, check(0.4), 0.68, 0.5, 0.2);
    return (t) => {
      const u = t % 9, look = s(u, 0.2, 2); glassy.position.set(-3.2 + 0.85 * look + 0.12 * Math.sin(t * 2), lerp(2.35, 1.1, look), 0.35); bug.rotation.z = 0.25 * Math.sin(t * 5); bug.position.x = 0.4 + 0.12 * Math.sin(t * 1.3);
      const fly = s(u, 2.9, 3.7); guess.position.set(lerp(-2.1, -0.9, s(u, 1.9, 2.3)), 2.95, 0.3); size(guess, pop(s(u, 1.9, 2.25)) * (1 - s(u, 2.9, 3.1)));
      card.position.set(lerp(-0.9, 0.75, fly), lerp(2.75, 1.9, fly) + 0.45 * arc(fly) - 0.75 * s(u, 3.75, 4.2), lerp(0.3, -0.25, fly)); card.rotation.x = 0; size(card, pop(s(u, 2.9, 3.15)) * (1 - s(u, 4.1, 4.3)));
      const run = on(u, 4.2, 5.4, 0.1); lab.position.y = 0.03 * Math.abs(Math.sin(t * 18)) * run; lab.rotation.z = 0.012 * Math.sin(t * 30) * run; dots.forEach((d, i) => size(d, 0.6 + 0.6 * run * (Math.floor(t * 6) % 3 === i) + 0.4 * (1 - run))); const red = s(u, 5.4, 5.5) * (1 - s(u, 8.3, 8.6)); size(lights[1], red * (1 + 0.12 * Math.sin(t * 8))); size(lights[0], 1 - red);
      size(note, pop(s(u, 5.65, 6.05)) * (1 - s(u, 8.4, 8.7))); size(proof, pop(s(u, 6.3, 6.6)));
    };
  } },

  // Enterprise-Document-Intelligence: every invoice passes the gate that knows the contract; a wrong one is put aside
  invoices: { still: 6.3, fov: 25, look: [0, 1.42, 0], yaw: -0.12, build(g) {
    belt(g, 7.4, 0.62, 1.3);
    put(g, box(0.34, 2.9, 0.4, C.cobalt, 0.12), 0, 1.45, -0.95); put(g, box(0.34, 2.9, 0.4, C.cobalt, 0.12), 0, 1.45, 0.95).visible = false; const top = put(g, box(0.9, 0.5, 2, C.cobalt, 0.16), 0, 2.75, -0.1); put(g, box(0.1, 0.06, 1.5, C.ink, 0.02), 0, 2.48, 0);
    const beam = put(g, mesh(new T.BoxGeometry(0.06, 1.55, 1.3), new T.MeshStandardMaterial({ color: 0x25bd8d, transparent: true, opacity: 0.35, depthWrite: false })), 0, 1.6, 0), alarm = put(g, mesh(new T.BoxGeometry(0.06, 1.55, 1.3), new T.MeshStandardMaterial({ color: 0xe5264a, transparent: true, opacity: 0.45, depthWrite: false })), 0, 1.6, 0); beam.castShadow = alarm.castShadow = false;
    const pact = put(g, page(1.1, 1.4, { lines: 6, mark: 3, color: 0xfff3cf }), 1.35, 2.85, -1.05); pact.rotation.y = -0.15; put(pact, ball(0.13, C.coral), 0.35, -0.5, 0.06);
    const bill = (sum) => { const b = group(), p = put(b, page(1, 1.3, { lines: 5 })); put(p, face(0.9, 0.34, text(sum, 0.26)), 0, -0.42, 0.065); g.add(b); return b; }, bills = [bill('£240'), bill('£910'), bill('£65')], marks = bills.map((b, i) => put(b, i === 1 ? cross(0.5, C.red) : check(0.5), 0.36, 0.45, 0.16));
    const tray = put(g, group(), 2.45, 0, 1.55); put(tray, box(1.7, 0.16, 1.1, C.red, 0.06), 0, 0.12, 0); for (const z of [-0.52, 0.52]) put(tray, box(1.7, 0.4, 0.08, C.red, 0.03), 0, 0.3, z); put(tray, plate('HOLD', 1.05, 0.34, C.white, { size: 0.24, d: 0.05 }), 0, 0.32, 0.6);
    return (t) => {
      const u = t % 9; let bad = 0;
      bills.forEach((b, i) => { const a = 0.1 + i * 2.5, k = clamp((u - a) / 3.6), x = lerp(-4, 4, k), wrong = i === 1; let y = 1.42, z = 0, out = 0; if (wrong) { out = s(u, 5.15, 6); bad = on(u, 4.35, 5.4, 0.1); } const stop = wrong && u > 4.55 ? 0.35 : x; b.position.set(wrong ? lerp(stop, 2.45, out) : x, lerp(y, 0.62, out) + 0.9 * arc(out), lerp(z, 1.55, out)); b.rotation.set(-1.15 * out, 0.16, 0); size(b, s(k, 0, 0.05) * (wrong ? 1 - s(u, 8.3, 8.6) : 1 - s(k, 0.95, 1))); size(marks[i], pop(s(x, 0.25, 0.6) * (wrong ? s(u, 4.5, 4.8) : 1))); });
      beam.visible = bad < 0.3; alarm.visible = !beam.visible; beam.scale.y = alarm.scale.y = 0.96 + 0.04 * Math.sin(t * 9); top.position.y = 2.75 + 0.03 * bad * Math.sin(t * 40); pact.position.y = 2.85 + 0.05 * Math.sin(t * 1.4);
    };
  } },

  // for a record without a scene of its own: its two results as jars of marbles
  jars: { still: 3, build(g, bars) {
    const list = (bars?.length ? bars : [{ v: 0.3 }, { v: 0.8, mine: true }]).slice(0, 3), all = [];
    list.forEach((b, k) => { const x = (k - (list.length - 1) / 2) * 2.4, n = Math.round(b.v * 40); put(g, cyl(0.95, 0.2, C.ink), x, 0.1, 0); const j = put(g, mesh(new T.CylinderGeometry(0.88, 0.88, 3, 40, 1, true), glass({ side: T.DoubleSide })), x, 1.7, 0); j.castShadow = false;
      range(n).forEach((i) => { const l = Math.floor(i / 5), a = (i % 5) * 1.2566 + l * 0.63; all.push({ m: put(g, ball(0.27, b.mine ? C.cobalt : C.grey)), x: x + Math.cos(a) * 0.55, z: Math.sin(a) * 0.55, y: 0.48 + l * 0.33, d: i / 40 }); }); });
    return (t) => { const p = (t / 9) % 1; all.forEach((b) => { const k = clamp((p - b.d * 0.5) / 0.1); b.m.position.set(b.x, lerp(5, b.y, k * k), b.z); b.m.visible = k > 0 && p < 0.97; }); };
  } },

  // the first screen: questions run through three machines and come out sorted
  hero: { still: 7.35, fov: 22, eye: [0, 3.6, 17.5], look: [0, 2.85, 0], span: 11, pan: 9.7, yaw: 0, pins: { genai: [-5.2, 1.3, 0.4], ml: [-1.6, 0.72, 0.4] }, build(g) {
    const loop = range(13).map((i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI * 2; return [1.9 + Math.cos(a) * 1.02 + i * 0.045, 2.3 + Math.sin(a) * 1.02, -0.32 + i * 0.053]; });
    const path = curve([[-9, 5.3, 0], [-8.6, 4.6, 0], [-7.6, 4.1, 0], [-6.2, 3.55, 0], [-4.6, 2.85, 0], [-3, 2.35, 0], [-1.4, 1.85, 0], [0.2, 1.42, -0.25], ...loop, [3.9, 1.5, 0.2], [5, 1.5, 0], [6.3, 1.25, 0], [7.2, 0.98, 0], [8, 0.75, 0]]);
    path.arcLengthDivisions = 600;
    const rail = (side) => { const pts = range(241).map((i) => { const u = 0.022 + 0.968 * (i / 240), p = path.getPointAt(u), d = path.getTangentAt(u); return new T.Vector3(p.x + d.y * 0.16, p.y - d.x * 0.16, p.z + side * 0.16); }); g.add(tube(new T.CatmullRomCurve3(pts), 0.055, C.white, 420)); };
    rail(1); rail(-1);
    for (const u of [0.1, 0.2, 0.31, 0.42, 0.66, 0.8]) { const p = path.getPointAt(u); if (p.y > 0.6) { put(g, cyl(0.07, p.y - 0.25, C.ink), p.x, (p.y - 0.25) / 2, p.z - 0.02); put(g, cyl(0.26, 0.1, C.ink), p.x, 0.05, p.z); } }
    const hop = put(g, mesh(new T.CylinderGeometry(0.92, 0.36, 0.95, 40, 1, true), C.coral, { side: T.DoubleSide }), -8.68, 5.1, 0); hop.receiveShadow = false;
    const station = (x, y, color, label, w) => { const m = put(g, group(), x, y, 0); put(m, box(1.9, 1.5, 1.7, color, 0.3), 0, 0.12, 0); for (const k of [-0.93, 0.93]) put(m, box(0.12, 0.74, 0.86, C.ink, 0.05), k, k > 0 ? -0.3 : 0.28, 0).rotation.z = 0; put(m, plate(label, w, 0.5, C.white, { size: 0.29, d: 0.08 }), 0, 0.12, 0.92); put(g, box(0.5, y - 0.6, 0.7, C.white, 0.1), x, (y - 0.6) / 2, 0); return m; };
    const A = station(-5.2, 3.1, C.cobalt, 'GenAI', 1.3), B = station(-1.6, 1.95, C.mint, 'ML', 0.95), D = station(5.1, 1.52, C.lilac, 'Automation', 1.72);
    const say = range(3).map((i) => put(A, bubble(['Hi', '?', 'Ok'][i], 0.86, 0.6, [C.white, C.butter, C.white][i], { size: 0.32 })));
    const cols = range(4).map((i) => put(B, box(0.3, 1, 0.42, [C.coral, C.white, C.butter, C.cobalt][i], 0.07), -0.57 + i * 0.38, 0, 0));
    const gear = (r, n, color) => { const w = group(); const d = put(w, cyl(r, 0.3, color)); d.rotation.x = Math.PI / 2; range(n).forEach((i) => { const a = (i / n) * Math.PI * 2, k = put(w, box(0.2, 0.26, 0.28, color, 0.05), Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05), 0); k.rotation.z = a - Math.PI / 2; }); const h = put(w, cyl(r * 0.36, 0.34, C.white)); h.rotation.x = Math.PI / 2; return w; };
    const g1 = put(D, gear(0.56, 10, C.coral), -0.35, 1.42, 0), g2 = put(D, gear(0.38, 7, C.butter), 0.68, 1.32, 0);
    put(g, box(2.3, 0.24, 1.9, C.ink, 0.1), 8.6, 0.12, 0); const jar = put(g, mesh(new T.CylinderGeometry(0.86, 0.86, 1.5, 40, 1, true), glass({ side: T.DoubleSide, opacity: 0.3 })), 8.7, 0.98, 0); jar.castShadow = false;
    const tone = [C.coral, C.butter, C.cobalt, C.white, C.lilac]; range(14).forEach((i) => { const l = Math.floor(i / 5), a = (i % 5) * 1.2566 + l * 0.63; put(g, ball(0.25, tone[(i * 2) % 5]), 8.7 + Math.cos(a) * 0.53, 0.46 + l * 0.34, Math.sin(a) * 0.53); });
    const run = range(20).map((i) => put(g, ball(0.25, tone[i % 5], { roughness: 0.18 })));
    return (t) => {
      run.forEach((m, i) => { const u = (i / 20 + t / 26) % 1; m.position.copy(path.getPointAt(u)); });
      say.forEach((b, i) => { const u = (i / 3 + t / 5.5) % 1; b.position.set([-0.45, 0.4, 0][i], 1.1 + u * 1.5, 0.1); size(b, s(u, 0, 0.22) * (1 - s(u, 0.72, 1))); });
      cols.forEach((c, i) => { const h = 0.75 + 0.5 * Math.sin(t * 1.7 + i * 1.3); c.scale.y = h; c.position.y = 0.85 + h / 2; });
      g1.rotation.z = -t * 0.7; g2.rotation.z = (t * 0.7 * 10) / 7 + 0.2;
    };
  } },

  // Vitreno: messages arrive, a small seller packs them, orders leave
  shop: { still: 3.4, fov: 22, eye: [0, 3.9, 11.6], look: [0, 1.75, 0], build(g) {
    put(g, box(3.4, 1.05, 1.3, C.white, 0.16), 0, 0.53, 0.2); put(g, box(3.66, 0.16, 1.55, C.butter, 0.08), 0, 1.1, 0.2);
    for (const x of [-1.62, 1.62]) put(g, cyl(0.07, 3.3, C.white), x, 1.65, -0.62);
    range(9).forEach((i) => { const p = put(g, group(), -1.78 + i * 0.445, 3.36, 0.1), c = i % 2 ? C.white : C.red; const a = put(p, box(0.43, 0.1, 1.9, c, 0.03)); a.rotation.x = 0.24; const e = put(p, cyl(0.215, 0.1, c), 0, -0.3, 0.92); e.rotation.x = Math.PI / 2; put(p, box(0.43, 0.2, 0.1, c, 0.02), 0, -0.2, 0.92); });
    put(g, plate('Open', 0.9, 0.42, C.mint, { size: 0.26, fg: '#fff', d: 0.07 }), 0.95, 0.58, 0.92);
    const bot = robot(C.red); put(g, bot.g, 0, 0.62, -0.62);
    const ask = ['How much?', 'In blue?', 'Ship it?'].map((w, i) => put(g, bubble(w, 1.65, 0.64, [C.white, C.butter, C.sky][i], { size: 0.29 })));
    const parcel = () => { const p = group(); put(p, box(0.78, 0.6, 0.66, 0xf0b36a, 0.07)); put(p, box(0.8, 0.62, 0.14, C.red, 0.04)); put(p, check(0.26, C.white), 0, 0.02, 0.36); return p; };
    const out = range(3).map(() => put(g, parcel()));
    return (t) => {
      ask.forEach((b, i) => { const u = (i / 3 + t / 7) % 1, k = s(u, 0.1, 0.62); b.position.set(lerp(-2.75, -0.75, k), lerp(1.3 + i * 0.35, 2.1, k) + 0.9 * arc(k), 1.05); b.rotation.y = 0.25; size(b, pop(s(u, 0.02, 0.14)) * (1 - s(u, 0.55, 0.66))); });
      out.forEach((p, i) => { const u = (i / 3 + t / 7 + 0.33) % 1, k = s(u, 0.12, 0.7); p.position.set(lerp(0.7, 3, k), lerp(1.5, 0.32, s(k, 0.22, 0.5)) + 0.35 * arc(k * 2), lerp(0.4, 0.9, k)); p.rotation.y = 0.5 * k; size(p, pop(s(u, 0.02, 0.12)) * (1 - s(u, 0.84, 0.96))); });
      bot.blink(t); bot.head.rotation.y = 0.45 * Math.sin(t * 0.9); bot.arms.forEach((a) => (a.rotation.x = -1.1 - 0.35 * Math.sin(t * 5.4 + a.side))); bot.g.position.y = 0.62 + 0.03 * Math.sin(t * 5.4);
    };
  } },

  // the last screen: the worker waves
  wave: { still: 0.55, eye: [0, 2.6, 8.6], look: [0, 1.3, 0], build(g) {
    const bot = robot(C.coral); put(g, bot.g, 0, 0.28, 0); put(g, cyl(1.25, 0.28, C.white, 1.1), 0, 0.14, 0);
    const hi = put(g, bubble('Hello!', 1.5, 0.72, C.butter, { size: 0.36 }), 1.55, 2.6, 0.1);
    range(6).forEach((i) => put(g, ball([0.3, 0.22, 0.26][i % 3], [C.cobalt, C.butter, C.white, C.mint, C.lilac, C.cobalt][i]), [-2.4, -1.75, -2.05, 2.3, 1.75, 2.8][i], [0.3, 0.22, 0.26][i % 3], [0.4, 1, -0.5, 0.7, 1.2, -0.2][i]));
    return (t) => { bot.blink(t); bot.arms[1].rotation.z = 2.5 + 0.35 * Math.sin(t * 7); bot.arms[0].rotation.z = -0.12; bot.head.rotation.z = 0.08 * Math.sin(t * 1.8); hi.position.y = 2.6 + 0.07 * Math.sin(t * 1.6); size(hi, 1 + 0.03 * Math.sin(t * 3)); };
  } },
};

function tubeTo(g, a, b) {
  const p = new T.Vector3(...a), q = new T.Vector3(...b), m = cyl(0.045, p.distanceTo(q), C.ink);
  m.position.copy(p).lerp(q, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), q.sub(p).normalize()); g.add(m);
}
