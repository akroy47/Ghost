// Usage:
//   node render.js --ch 00 --stills 1,5,12            -> stills/ch00-<t>.jpg
//   node render.js --ch 00 --fps 30 --out out/ch00.mp4 [--from 0 --to 10] [--w 1920 --h 1080]
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const ch = args.ch || '00';
const W = +(args.w || 1920), H = +(args.h || 1080), fps = +(args.fps || 30);
const ROOT = __dirname;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/web/index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('console', (m) => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', (e) => console.error('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/web/index.html?ch=${ch}&w=${W}&h=${H}`);
  await page.waitForFunction(() => window.__ready || window.__error, null, { timeout: 120000 });
  const err = await page.evaluate(() => window.__error);
  if (err) { console.error(err); process.exit(1); }
  const duration = await page.evaluate(() => window.__duration);

  const grab = async (t) => {
    const url = await page.evaluate((t) => window.renderAt(t, 0.93), t);
    return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
  };

  if (args.stills) {
    fs.mkdirSync(path.join(ROOT, 'stills'), { recursive: true });
    for (const s of args.stills.split(',').map(Number)) {
      const t0 = Date.now(); const buf = await grab(s);
      const f = path.join(ROOT, 'stills', `ch${ch}-${s.toFixed(2)}.jpg`); fs.writeFileSync(f, buf);
      console.log(f, `${Date.now() - t0}ms`);
    }
  } else {
    const from = +(args.from || 0), to = +(args.to || duration);
    const out = args.out || path.join(ROOT, 'out', `ch${ch}.mp4`);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round((to - from) * fps); const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      const buf = await grab(from + i / fps);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if (i % 60 === 0) { const el = (Date.now() - t0) / 1000; console.log(`frame ${i}/${n}  ${(el / Math.max(i, 1)).toFixed(3)}s/frame  eta ${((n - i) * el / Math.max(i, 1) / 60).toFixed(1)}min`); }
    }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    console.log('wrote', out);
  }
  await browser.close(); server.close();
})();
