// Saves one still picture per scene to posters/, for browsers without WebGL or with reduced motion.
// Needs Chrome, puppeteer-core and a server on the project folder: python3 -m http.server 4173
//   node tools/posters.mjs [out folder] [scene ...]
import { createRequire } from 'module';
import { execSync } from 'child_process';
import { mkdirSync, writeFileSync } from 'fs';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const [out = 'posters', ...only] = process.argv.slice(2), base = 'http://127.0.0.1:4173/', bg = process.env.BG;
const browser = await require('puppeteer-core').launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('ERROR', e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 300)));
await page.goto(base + 'README.md');
await page.setContent(`<base href="${base}"><style>@font-face{font-family:"Host Grotesk";src:url(fonts/host-grotesk.woff2);font-weight:300 800}</style><script type="importmap">{"imports":{"three":"${base}vendor/three.module.min.js"}}</script>`);
const names = await page.evaluate(async (b) => { await document.fonts.load('700 40px "Host Grotesk"'); window.st = await import(b + 'js/stage.js'); window.sc = (await import(b + 'js/scenes.js')).scenes; return Object.keys(sc); }, base);
mkdirSync(out, { recursive: true });
for (const n of only.length ? only : names) {
  const [w, h] = n === 'hero' ? [2000, 640] : [1200, 640];
  const times = (process.env.T ?? '').split(',').filter(Boolean).map(Number);
  for (const t of times.length ? times : [null]) {
    const url = await page.evaluate(({ n, w, h, t, bg }) => { const v = (window['v' + n] ??= st.make(n)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const k = performance.now(); st.draw(v, x, w, h, t ?? v.def.still); if (bg) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = bg; x.fillRect(0, 0, w, h); } return c.toDataURL('image/webp', 0.82); }, { n, w, h, t, bg });
    const buf = Buffer.from(url.split(',')[1], 'base64'), name = `${out}/${n}${t === null ? '' : '-' + t}.webp`;
    writeFileSync(name, buf); console.log(name, Math.round(buf.length / 1024) + ' KB');
  }
}
await browser.close();
