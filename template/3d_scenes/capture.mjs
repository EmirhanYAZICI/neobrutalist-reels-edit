// Deterministic Playwright + ffmpeg capture for template/3d_scenes/
// Usage: node template/3d_scenes/capture.mjs --model ./model.glb --mode xray --badge "KESİT // 01" --title "ZIRH" --dur 8 --out ../public/3d/cutaway_01.mp4
import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };

const FPS = Number(opt('--fps', '30'));
const DUR = Number(opt('--dur', '8.0'));
const OUT = path.resolve(opt('--out', path.join(__dirname, 'out.mp4')));
const query = new URLSearchParams({
  model: opt('--model', ''),
  mode: opt('--mode', 'xray'),
  badge: opt('--badge', 'KESİT // 01'),
  title: opt('--title', 'YAPISAL ANALİZ'),
  dur: String(DUR),
}).toString();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.bin': 'application/octet-stream',
};

const server = http.createServer((req, res) => {
  const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
  const full = path.resolve(__dirname, rel);
  if (!full.startsWith(__dirname)) { res.writeHead(403); res.end('forbidden'); return; }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const { chromium } = await import('playwright');
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1040, height: 680 } });
await page.goto(`http://127.0.0.1:${port}/index.html?${query}`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.READY === true);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
const ff = spawn('ffmpeg', [
  '-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-c:v', 'libx264', '-crf', '15', '-pix_fmt', 'yuv420p', OUT,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const totalFrames = Math.round(DUR * FPS);
for (let f = 0; f < totalFrames; f++) {
  await page.evaluate((t) => window.render(t), f / FPS);
  const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
  ff.stdin.write(buf);
}
ff.stdin.end();
await new Promise((r) => ff.on('close', r));
await browser.close();
server.close();
console.log('Rendered:', OUT, totalFrames, 'frames');
