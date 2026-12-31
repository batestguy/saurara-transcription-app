// Films app/dev-server/preview/demo.html into .local/demo-video/saurara-demo.mp4. Needs Chrome, ffmpeg, the dev server (8765) and the
// helper in sample mode (8770). Run from the repo root: node app/dev-server/record-demo.mjs
// A separate, empty Chrome profile is used, so nobody's own recordings can appear in the film.
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const out = resolve('.local/demo-video'), frames = `${out}/frames`, port = 9333, wait = (ms) => new Promise((r) => setTimeout(r, ms));
rmSync(frames, { recursive: true, force: true }); rmSync(`${out}/profile`, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
const chrome = spawn(process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${out}/profile`,
  '--window-size=1920,1080', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
try {
  let page;
  for (let i = 0; i < 60 && !page; i++) { await wait(250); page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let n = 0; const waiting = new Map(), shots = [];
  const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++n, { ok, no }); ws.send(JSON.stringify({ id: n, method, params })); });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); return m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); }
    if (m.method === 'Page.screencastFrame') {
      send('Page.screencastFrameAck', { sessionId: m.params.sessionId });
      const file = `${String(shots.length).padStart(6, '0')}.jpg`; const shot = Buffer.from(m.params.data, 'base64');
      for (let go = 1; ; go++) try { writeFileSync(`${frames}/${file}`, shot); break; } catch (e) { if (go === 5) throw e; }   // Windows refuses now and then
      shots.push({ file, at: m.params.metadata.timestamp });
    }
  };
  await send('Page.enable'); await send('Emulation.setFocusEmulationEnabled', { enabled: true });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: `${out}/downloads`.replaceAll('/', '\\') });
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync('app/dev-server/preview/demo-phone.js', 'utf8') });   // runs in the app's frame too
  await send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1080 });
  await send('Page.navigate', { url: 'http://localhost:8765/preview/demo.html' });
  const ask = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value;
  let marks;
  for (const end = Date.now() + 420000; ;) {
    await wait(500); const failed = await ask('window.failed'); if (failed) throw new Error(failed);
    marks = await ask('window.marks') ?? []; if (marks.some((m) => m.kind === 'end')) break;
    if (Date.now() > end) throw new Error('The demo did not finish.');
  }
  await send('Page.stopScreencast'); console.log('drafts', await ask('window.drafts')); await send('Browser.close').catch(() => {});

  // Film time: real time, except that each wait between "fast" and "slow" is squeezed into `into` seconds.
  const all = (k) => marks.filter((m) => m.kind === k), t0 = all('start')[0].at, slows = all('slow'), waits = all('fast').map((m, i) => ({ from: m.at, to: slows[i].at, into: slows[i].into }));
  const film = (t) => waits.reduce((sum, w) => sum - (t <= w.from ? 0 : t >= w.to ? w.to - w.from - w.into : (t - w.from) * (1 - w.into / (w.to - w.from))), t - t0);
  const total = film(all('end')[0].at), used = shots.filter((s, i) => (shots[i + 1]?.at ?? Infinity) > t0 && film(s.at) < total);
  writeFileSync(`${out}/frames.txt`, used.map((s, i) => `file 'frames/${s.file}'\nduration ${Math.max(.001, (i + 1 < used.length ? film(used[i + 1].at) : total) - Math.max(0, film(s.at))).toFixed(4)}\n`).join('') + `file 'frames/${used.at(-1).file}'\n`);
  const sounds = marks.flatMap((m, i) => (m.kind === 'sound' ? [{ from: m.from, rate: m.rate ?? 1, at: film(m.at), long: marks.slice(i).find((x) => x.kind === 'quiet').at - m.at }] : []));
  const mix = sounds.map((s, i) => `[1:a]atrim=${s.from}:${s.from + s.long * s.rate},asetpts=PTS-STARTPTS,atempo=${s.rate},loudnorm=I=-18:TP=-2,aresample=48000,afade=t=out:st=${Math.max(0, s.long - .4)}:d=0.4,adelay=${Math.round(s.at * 1000)}[a${i}]`).join(';')
    + `;${sounds.map((_, i) => `[a${i}]`).join('')}amix=inputs=${sounds.length}:normalize=0,asetpts=N/SR/TB,apad[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${out}/frames.txt`, '-i', '.local/samples/demo-ha.wav', '-filter_complex', `[0:v]fps=30,format=yuv420p[v];${mix}`,
    '-map', '[v]', '-map', '[a]', '-t', total.toFixed(2), '-c:v', 'libx264', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-ar', '48000', '-b:a', '128k', '-movflags', '+faststart', `${out}/saurara-demo.mp4`], { stdio: 'inherit' });
  console.log(`${total.toFixed(1)} s, ${used.length} frames, shortened waits of ${waits.map((w) => (w.to - w.from).toFixed(1)).join(' and ')} s`, sounds);
} finally { chrome.kill(); }
