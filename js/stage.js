// Draws every visible scene with one shared WebGL renderer and copies the frame into that scene's own canvas.
import { T, group } from './kit.js';
import { scenes } from './scenes.js';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const gl = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
gl.setPixelRatio(1);
gl.toneMapping = T.NeutralToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = T.PCFShadowMap;
const env = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
let W = 0, H = 0;

export function make(name, bars) {
  const def = scenes[name] ?? scenes.jars, scene = new T.Scene(), g = group();
  scene.environment = env; scene.environmentIntensity = 0.62;
  const span = def.span ?? 5.5, sun = new T.DirectionalLight(0xffffff, 2.3);
  sun.position.set(-3.5, 9, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(span > 6 ? 2048 : 1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -span, right: span, top: 6, bottom: -4, near: 1, far: 24 });
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(sun, floor, g);
  const cam = new T.PerspectiveCamera(def.fov ?? 24, 1, 1, 60); cam.position.set(...(def.eye ?? [0, 4.3, 11.4])); cam.lookAt(...(def.look ?? [0, 1.45, 0]));
  return { def, scene, cam, g, yaw: def.yaw ?? -0.2, update: def.build(g, bars) };
}

export function draw(v, ctx, w, h, t, tilt = 0) {
  if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); gl.setSize(W, H, false); }
  v.update(t); v.g.rotation.y = v.yaw + tilt;
  // a wide scene keeps its height and the camera travels along it; a narrow card steps back so nothing is cut
  if (v.def.pan) v.cam.position.x = -Math.max(0, v.def.pan - 3.35 * (w / h)) * Math.cos((t - v.def.still) * 0.16);
  v.cam.aspect = w / h; v.cam.zoom = Math.min(1, w / h / (v.def.span ? 0.1 : 1.62)); v.cam.updateProjectionMatrix();
  gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.setScissorTest(true); gl.clear(); gl.render(v.scene, v.cam);
  ctx.clearRect(0, 0, w, h); ctx.drawImage(gl.domElement, 0, H - h, w, h, 0, 0, w, h);
}

// Links that stand in the scene: each one is moved to the place on screen where its machine is drawn.
const at = new T.Vector3();
function pin(v) {
  for (const [name, place] of Object.entries(v.s.def.pins ?? {})) {
    const a = document.querySelector(`[data-pin="${name}"]`);
    if (!a) continue;
    at.set(...place); v.s.g.updateWorldMatrix(true, false); at.applyMatrix4(v.s.g.matrixWorld).project(v.s.cam);
    const x = ((at.x + 1) / 2) * v.el.clientWidth, y = v.el.offsetTop + ((1 - at.y) / 2) * v.el.clientHeight;
    a.hidden = x < 70 || x > v.el.clientWidth - 70;  // never cut in half at the edge of a phone
    a.style.transform = `translate(-50%, -50%) translate(${(v.el.offsetLeft + x).toFixed(1)}px, ${y.toFixed(1)}px)`;
  }
}

export async function start(boxes, button) {
  await document.fonts.load('700 40px "Host Grotesk"');
  const views = [...boxes].map((el) => ({ el, on: false, canvas: null }));
  let mx = 0, tilt = 0, clock = 0, last = 0, slow = 0, frame = 0, paused = false;
  const seen = new IntersectionObserver((es) => es.forEach((e) => { views.find((v) => v.el === e.target).on = e.isIntersecting; }), { rootMargin: '80px' });
  views.forEach((v) => seen.observe(v.el));
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; }, { passive: true });
  const paint = (v) => {
    if (!v.canvas) { v.canvas = document.createElement('canvas'); v.ctx = v.canvas.getContext('2d'); v.s = make(v.el.dataset.scene, JSON.parse(v.el.dataset.bars ?? '[]')); v.el.append(v.canvas); v.el.classList.add('is-live'); }
    const r = Math.min(devicePixelRatio, slow > 40 ? 1 : 1.75), w = Math.round(v.el.clientWidth * r), h = Math.round(v.el.clientHeight * r);
    if (!w || !h) return;
    if (v.canvas.width !== w || v.canvas.height !== h) { v.canvas.width = w; v.canvas.height = h; }
    draw(v.s, v.ctx, w, h, clock + v.s.def.still, tilt * (v.s.def.span ? 0.12 : 0.5));
    pin(v);
  };
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000); last = now; frame++;
    if (paused || document.hidden) return;
    clock += dt; tilt += (mx - tilt) * 0.06; slow = dt > 0.042 ? Math.min(80, slow + 1) : Math.max(0, slow - 0.5);
    views.forEach((v, i) => { if (v.on && (slow < 20 || (frame + i) % 2 === 0)) paint(v); });
  };
  requestAnimationFrame(tick);
  button.hidden = false;
  button.addEventListener('click', () => { paused = !paused; button.textContent = paused ? 'Play motion' : 'Pause motion'; });
}
