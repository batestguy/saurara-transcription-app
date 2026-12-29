// Free test: no DeepSeek, no internet. A stand-in answers on this computer.
//   node app/helper-online/test.mjs team     the online team and the measured Python team send and return the same
//   node app/helper-online/test.mjs doors    codes, limits and errors, against `wrangler dev` (see README)
//   node app/helper-online/test.mjs stand    only the stand-in, for trying the pages
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../../', import.meta.url)), what = process.argv[2];
let seen = [], mode = 'normal';
const stand = createServer((req, res) => {
  let raw = '';
  req.setEncoding('utf8').on('data', (d) => { raw += d; }).on('end', () => {
    const { messages: [sys, user], temperature, response_format } = JSON.parse(raw);
    seen.push(JSON.stringify([temperature, response_format, sys.content, user.content]));
    const f = JSON.parse(user.content), n = createHash('md5').update(user.content).digest()[0];   // answers differ, but always the same way
    const say = f.words ? { flagged: f.words.filter(([k]) => (k + n) % 3 === 0).map(([k, w], i) => (i % 3 ? { n: i % 2 ? k : `${k}`, suggest: i % 2 ? `${w}x` : '' } : k)) }
      : 'final_english' in f ? (n % 4 ? { ok: n % 2 === 0, issues: n % 2 ? ['“1963” is not certain', ''] : [] } : { nonsense: 1 })
        : 'hausa' in f ? { translation: `EN ${f.hausa} [unclear: ɓ]` } : 'text' in f ? { final: `EN ${f.text}` } : n % 5 ? { clean: `${f.transcript}.` } : { clean: ' ' };
    const task = 'final_english' in f ? 'check' : 'hausa' in f || 'text' in f ? 'main' : 'first';
    if (mode === 'down' || (mode === 'mute' && task === 'main')) { res.writeHead(400).end('{}'); return; }
    if (mode === 'shaky' && seen.length === 1) { res.writeHead(503).end('{}'); return; }
    const text = JSON.stringify(say);
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ id: 'x', object: 'chat.completion', created: 1, model: 'stand-in-1',
      choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: n % 7 ? text : `\`\`\`json\n${text}\n\`\`\`` } }],
      usage: { prompt_tokens: 1000, completion_tokens: 2000, total_tokens: 3000, prompt_cache_hit_tokens: 400, prompt_cache_miss_tokens: 600 } }));
  });
});
await new Promise((ok) => stand.listen(8791, '127.0.0.1', ok));

if (what === 'team') {
  const { team } = await import('./worker.mjs');
  const rows = ['ha', 'en'].flatMap((lang) => readFileSync(`${REPO}app/helper-online/test-lines.txt`, 'utf8').split('\n').filter((l) => l.startsWith(`${lang}\t`)).map((l) => [lang, l.slice(3)]));
  const py = spawn(`${REPO}.local/saurara-agent-spike/venv/Scripts/python.exe`, ['-c', `
import json, os, sys
os.environ["DEEPSEEK_API_KEY"] = "stand-in"
sys.path.insert(0, "evaluation/agent-spike")
import spike
llm = spike.DeepSeekLLM(spike.DEFAULT_MODEL, "http://127.0.0.1:8791", None, 60)
g = spike.build_graph(llm)
def one(row):
    lang, text = row
    r = g.invoke({"language": lang, "hyp": text, "draft_en": "", "calls": []})
    return {"text": r["final"], "issues": r["check"].get("issues", ["This part was not double-checked."]), "usd": round(sum(spike.row_cost(c["usage"], spike.DEFAULT_PRICES) for c in r["calls"]), 9)}
from concurrent.futures import ThreadPoolExecutor
out = list(ThreadPoolExecutor(6).map(one, json.loads(sys.stdin.buffer.read())))
sys.stdout.buffer.write(json.dumps(out).encode())`], { cwd: REPO, stdio: ['pipe', 'pipe', 'inherit'] });
  py.stdin.end(JSON.stringify(rows));
  let text = '';
  for await (const d of py.stdout.setEncoding('utf8')) text += d;
  const theirs = JSON.parse(text), asked = seen.sort();
  seen = [];
  const env = { DEEPSEEK_URL: 'http://127.0.0.1:8791', DEEPSEEK_API_KEY: 'stand-in' }, ours = await Promise.all(rows.map(async ([lang, line]) => { const r = await team(env, lang, line); return { text: r.text, issues: r.issues, usd: +r.usd.toFixed(9) }; }));
  const only = (a, b) => a.filter((m) => !b.includes(m)).map((m) => m.slice(-260));
  assert.deepEqual({ here: only(seen, asked), python: only(asked, seen), n: seen.length }, { here: [], python: [], n: asked.length });
  assert.deepEqual(ours, theirs);
  console.log(`team: ${rows.length} parts, ${asked.length} messages to DeepSeek identical, answers and cost identical`);
}

if (what === 'doors') {
  const codes = JSON.parse(process.env.TEST_CODES), base = 'http://127.0.0.1:8792';
  const post = async (path, code, body) => { const r = await fetch(base + path, { method: 'POST', headers: { Authorization: `Bearer ${code}`, Origin: 'https://localhost' }, body: body && JSON.stringify(body) });
    return { status: r.status, cors: r.headers.get('access-control-allow-origin'), body: r.status === 204 ? null : await r.json() }; };
  const part = { language: 'ha', text: 'bayan gina madatsar ruwa' };
  const pre = await fetch(`${base}/english`, { method: 'OPTIONS' });
  assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-headers'), /Authorization/);
  assert.equal((await fetch(`${base}/english`)).status, 405);
  for (const bad of ['', 'WRONGWRONG22', codes.off]) { assert.equal((await post('/check', bad)).status, 401); assert.equal((await post('/english', bad, part)).status, 401); }
  assert.equal(seen.length, 0, 'a wrong code must cost nothing');
  assert.equal((await post('/check', codes.good)).status, 204);
  assert.equal((await post('/check', codes.good.toLowerCase().match(/.{4}/g).join(' - '))).status, 204);   // typed loosely
  for (const wrong of [{ language: 'fr', text: 'x' }, { language: 'ha', text: ' ' }, { language: 'ha', text: 'a'.repeat(3001) }, { language: 'toString', text: 'x' }, 'x', null]) assert.equal((await post('/english', codes.good, wrong)).status, 400);
  assert.equal(seen.length, 0, 'a bad part must cost nothing');
  mode = 'shaky';
  const ok = await post('/english', codes.good, part);
  mode = 'normal';
  assert.equal(ok.status, 200); assert.equal(ok.cors, 'https://localhost'); assert.match(ok.body.text, /^EN /);
  assert.deepEqual(Object.keys(ok.body).sort(), ['issues', 'model', 'prompts', 'text']); assert.equal(seen.length, 5);   // 4 helpers + 1 second try
  mode = 'mute'; const mute = await post('/english', codes.good, part); mode = 'normal';
  assert.equal(mute.status, 502); assert.equal(mute.body.text, undefined);
  // 0.12 USD: holds of 0.05 let two in at the same moment, never a third
  const rush = await Promise.all(Array.from({ length: 10 }, () => post('/english', codes.small, part)));
  const let2 = rush.filter((r) => r.status === 200).length;
  assert.ok(let2 >= 2 && rush.every((r) => [200, 402].includes(r.status)), JSON.stringify(rush.map((r) => r.status)));
  let n = 0; while ((await post('/english', codes.small, part)).status === 200) n++;
  assert.equal((await post('/english', codes.small, part)).status, 402);
  const many = await Promise.all(Array.from({ length: 70 }, () => post('/english', codes.quick, part)));
  assert.ok(many.some((r) => r.status === 429) && many.filter((r) => r.status === 200).length <= 60, JSON.stringify(many.map((r) => r.status)));
  assert.equal((await post('/english', codes.quick, part)).status, 429);
  console.log(`doors: passed; small code got ${let2} at once, ${let2 + n} in all; rush of 70 gave ${many.filter((r) => r.status === 200).length} answers`);
}
if (what === 'stand') console.log('stand-in for DeepSeek on 8791');   // stays up, to try the pages against
else stand.close();
