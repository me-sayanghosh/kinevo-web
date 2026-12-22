// usage: node stills.mjs <outdir> <port> t1 t2 ...  (renders single frames at the given times)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [out, port, ...times] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'st-'))}`, '--hide-scrollbars', '--force-device-scale-factor=1', '--use-angle=metal', '--enable-gpu', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let list; for (let i = 0; i < 100; i++) { try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); if (list.length) break; } catch {} await sleep(100); }
const ws = new WebSocket(list.find((p) => p.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const waiting = new Map(); const logs = [];
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') logs.push(JSON.stringify(m.params.exceptionDetails).slice(0, 1500)); if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.args.map((a) => a.value || a.description).join(' ').slice(0, 1500)); });
const send = (method, params = {}) => new Promise((r) => { const n = ++id; waiting.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); });
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Runtime.enable'); await send('Page.enable');
await send('Page.navigate', { url: `http://127.0.0.1:4193/index.html${process.env.Q || ''}` });
let ok = false;
for (let i = 0; i < 300; i++) { const r = await send('Runtime.evaluate', { expression: 'window.ready ? window.ready.then(() => 1, (e) => "E:" + e.message) : 0', awaitPromise: true, returnByValue: true }); const v = r.result?.result?.value; if (v === 1) { ok = true; break; } if (typeof v === 'string') { console.log(v); break; } await sleep(100); }
if (!ok) { console.log('not ready', logs.join('\n')); proc.kill(); process.exit(1); }
for (const t of times) {
  const r = await send('Runtime.evaluate', { expression: `(() => { try { render(${t}); return 'ok'; } catch (e) { return 'E:' + e.message + ' ' + e.stack; } })()`, returnByValue: true });
  if (r.result?.result?.value !== 'ok') { console.log(t, r.result?.result?.value); continue; }
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
  writeFileSync(join(out, `t${String(t).replace('.', '_')}.png`), Buffer.from(shot.result.data, 'base64'));
}
if (logs.length) console.log(logs.slice(0, 5).join('\n'));
ws.close(); proc.kill();
