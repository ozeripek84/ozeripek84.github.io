// The parts box: every scene is built from these few shapes.
import * as T from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

export const C = {
  white: 0xfbfaff, ink: 0x25233d, cobalt: 0x2f5cff, coral: 0xff5b45, butter: 0xffc21f, mint: 0x25bd8d,
  lilac: 0xa98fff, sky: 0x8cc4ff, grey: 0xb4b5c4, red: 0xe5264a,
};

const mats = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) mats.set(key, new T.MeshStandardMaterial({ color, roughness: 0.42, ...o }));
  return mats.get(key);
}
export function mesh(geo, color, o) {
  const m = new T.Mesh(geo, color.isMaterial ? color : mat(color, o));
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const group = (...kids) => { const g = new T.Group(); if (kids.length) g.add(...kids); return g; };
export const put = (parent, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); parent.add(m); return m; };
export const box = (w, h, d, color, r = 0.12, o) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), color, o);
export const ball = (r, color, o) => mesh(new T.SphereGeometry(r, 30, 22), color, o);
export const cyl = (r, h, color, top = r, o) => mesh(new T.CylinderGeometry(top, r, h, 40), color, o);
export const ring = (r, thick, color, o) => mesh(new T.TorusGeometry(r, thick, 14, 48), color, o);
export const curve = (pts, closed = false) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), closed);
export const tube = (path, r, color, seg = 48, o) => mesh(new T.TubeGeometry(path instanceof T.Curve ? path : curve(path), seg, r, 10, false), color, o);
export const glass = (o = {}) => new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.08, clearcoat: 1, depthWrite: false, ...o });

function rounded(s, w, h, r, tail) {
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  if (tail) { s.lineTo(x + w * 0.2, y); s.lineTo(x + w * 0.16, y - 0.24); s.lineTo(x + w * 0.42, y); }
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function slab(w, h, color, { d = 0.1, r = 0.12, tail = false, ...o } = {}) {
  const geo = new T.ExtrudeGeometry(rounded(new T.Shape(), w, h, Math.min(r, h / 2), tail),
    { depth: d, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 10 });
  geo.translate(0, 0, -d / 2);
  return mesh(geo, color, o);
}

// a drawing on the front of something
export function face(w, h, draw, res = 150) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * res); c.height = Math.round(h * res);
  const x = c.getContext('2d');
  x.scale(res, res);
  draw(x, w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, roughness: 0.6 }));
  m.receiveShadow = true;
  return m;
}
export const text = (str, size, fg = '#25233d') => (x, w, h) => {
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `700 ${size}px "Host Grotesk", system-ui, sans-serif`;
  x.fillText(str, w / 2, h / 2 + size * 0.04);
};
export function plate(str, w, h, color, { size = h * 0.5, fg = '#25233d', ...o } = {}) {
  const s = slab(w, h, color, o);
  put(s, face(w, h, text(str, size, fg)), 0, 0, (o.d ?? 0.1) / 2 + 0.03);
  return s;
}
export const bubble = (str, w, h, color, o = {}) => plate(str, w, h, color, { tail: true, r: h * 0.38, d: 0.16, ...o });
export function page(w, h, { lines = 7, mark = -1, color = C.white, title = true } = {}) {
  const s = slab(w, h, color, { d: 0.05, r: 0.08 });
  put(s, face(w, h, (x) => {
    const step = (h - 0.36) / lines;
    for (let i = 0; i < lines; i++) {
      const long = w * (title && i === 0 ? 0.42 : [0.76, 0.7, 0.78, 0.6][i % 4]);
      x.fillStyle = i === mark ? '#ffc21f' : title && i === 0 ? '#25233d' : '#c9c8d8';
      x.beginPath(); x.roundRect(w * 0.11, 0.18 + i * step, long, step * 0.42, step * 0.2); x.fill();
    }
  }), 0, 0, 0.055);
  return s;
}
export function check(size, color = C.mint) {
  return tube([[-size * 0.5, 0, 0], [-size * 0.12, -size * 0.38, 0], [size * 0.6, size * 0.5, 0]].flatMap((p, i) => (i === 1 ? [p, p] : [p])), size * 0.13, color, 32);
}
export function cross(size, color = C.coral) {
  const a = box(size * 1.2, size * 0.24, size * 0.24, color, 0.05), b = a.clone();
  a.rotation.z = Math.PI / 4; b.rotation.z = -Math.PI / 4;
  return group(a, b);
}

// the little worker who shows up wherever something acts on its own
export function robot(color = C.butter) {
  const g = group();
  const body = put(g, box(0.86, 0.82, 0.68, color, 0.26), 0, 0.55, 0);
  const head = put(g, group(), 0, 1.36, 0);
  put(head, box(1.08, 0.8, 0.82, C.white, 0.28));
  put(head, box(0.84, 0.5, 0.1, C.ink, 0.16), 0, 0, 0.39);
  const eyes = [-0.19, 0.19].map((x) => put(head, ball(0.085, C.sky, { emissive: 0x8cc4ff, emissiveIntensity: 0.9 }), x, 0.01, 0.44));
  put(head, cyl(0.03, 0.24, C.ink), 0, 0.5, 0); put(head, ball(0.1, C.coral), 0, 0.66, 0);
  const arms = [-1, 1].map((s) => { const a = put(g, group(), s * 0.46, 0.78, 0); put(a, box(0.2, 0.56, 0.24, color, 0.1), s * 0.08, -0.22, 0); a.side = s; return a; });
  const blink = (t) => { const k = (t % 3.4) > 3.24 ? 0.12 : 1; eyes.forEach((e) => (e.scale.y = k)); };
  return { g, body, head, eyes, arms, blink };
}

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const s = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };
export const on = (t, a, b, e = 0.04) => s(t, a, a + e) * (1 - s(t, b - e, b));
export const pop = (k) => (k <= 0 ? 0.0001 : k >= 1 ? 1 : 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
export const arc = (k) => Math.sin(Math.PI * clamp(k));
export const range = (n) => [...Array(n).keys()];
export const size = (o, k) => { o.visible = k > 0.002; o.scale.setScalar(Math.max(k, 0.0001)); };
export { T };
