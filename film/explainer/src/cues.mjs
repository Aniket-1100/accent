// Reads the sound cues from the film's GSAP timeline labels (window.__cueTimes() in index.html) and writes src/cues.json.
// src/audio.py places every sound on these times, so the sound follows the picture by construction.
// Usage (from the project): node src/cues.mjs [chromePath]
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.argv[2] || process.env.HYPERFRAMES_BROWSER_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.css': 'text/css' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); });
}).listen(0);
const port = srv.address().port, dbg = 9500 + Math.floor(Math.random() * 400);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cues-'));
const ch = spawn(chrome, ['--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank']);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let tabs;
for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${dbg}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch {} await sleep(250); }
const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => (ws.onopen = r));
let id = 0; const pend = {};
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) { pend[d.id](d); delete pend[d.id]; } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.result.value;
await send('Page.navigate', { url: `http://127.0.0.1:${port}/index.html` });
let cues = null;
for (let i = 0; i < 80 && !cues; i++) { await sleep(250); cues = await ev(`window.__timelines && window.__timelines.main && window.__cueTimes ? window.__cueTimes() : null`); }
const fmt = await ev('window.__layout && window.__layout.format');
ch.kill(); srv.close();
if (!cues) { console.error('no cues'); process.exit(1); }
cues.sort((a, b) => a.t - b.t);
const out = path.join(root, 'src', `cues-${fmt}.json`);
fs.writeFileSync(out, JSON.stringify({ format: fmt, fps: 30, duration: 15, cues }, null, 1));
const count = cues.reduce((m, c) => ((m[c.type] = (m[c.type] || 0) + 1), m), {});
console.log('wrote', path.relative(root, out), cues.length, 'cues', JSON.stringify(count));
process.exit(0);
