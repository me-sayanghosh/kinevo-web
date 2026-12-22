// Renders the composition frame by frame with headless Chrome.
const FPS = Number(process.env.FPS || 60);
// usage: node render.mjs <url> <outdir> <from> <to> [port]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [url, out, from, to, port = '9333'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = mkdtempSync(join(tmpdir(), 'promo-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--hide-scrollbars',
  '--force-device-scale-factor=1', '--use-angle=metal', '--enable-gpu', '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', '--disable-features=Translate', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list;
for (let i = 0; i < 100; i++) {
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch {}
  await sleep(100);
}
const ws = new WebSocket(list.find((p) => p.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });

await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url });
for (let i = 0; i < 200; i++) {
  const r = await send('Runtime.evaluate', { expression: 'window.ready ? window.ready.then(() => 1) : 0', awaitPromise: true, returnByValue: true });
  if (r.result?.result?.value === 1) break;
  await sleep(100);
}
await sleep(600);
const t0 = Date.now();
for (let f = +from; f < +to; f++) {
  await send('Runtime.evaluate', {
    expression: `(async () => { render(${f} / ${FPS}); const im = document.getElementById('reelimg'); if (im && !im.complete) await im.decode().catch(() => {}); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); })()`,
    awaitPromise: true,
  });
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
  writeFileSync(join(out, `f${String(f).padStart(5, '0')}.png`), Buffer.from(shot.result.data, 'base64'));
}
console.log(`frames ${from}-${to} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
ws.close();
proc.kill();
