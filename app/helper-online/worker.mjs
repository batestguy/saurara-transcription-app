// The English helper as it runs online (Cloudflare Worker). The only online program that holds the DeepSeek key.
// The team, its order and its instructions are those measured in evaluation/agent-spike/spike.py; prompts.json is
// written from that file, and test.mjs checks that both send DeepSeek exactly the same words.
//
// POST /check    -> 204 when the access code is good
// POST /english  {"language": "ha"|"en", "text": one part of a transcript}
//   -> {"text", "issues", "model", "prompts"}   or {"error": words fit for the user}
// Both need "Authorization: Bearer <access code>". Codes are made with codes.mjs and kept only as hashes.
// POST /share/...  corrected parts given for training: see share.mjs
// /english stores and logs nothing that anyone said. Only /share keeps sound and text, in a private store, after a second yes.
import P from './prompts.json' with { type: 'json' };
import { share } from './share.mjs';

const MAX_CHARS = 3000;        // a part is at most 30 s of speech
const HOLD_USD = 0.05;         // set aside before each part; the dearest of 130 trial parts cost 0.021
const PER_MINUTE = 60;         // parts one access code may ask for in a minute
const APP = 'https://localhost';   // where the pages live inside the Android app
const PRICE = P.prices;        // USD per million tokens, peak list price, so the sum errs high

class Refused extends Error {
  constructor(status, words) { super(words); this.status = status; }
}

// ---------- the team
// As Python's json.dumps(ensure_ascii=False) writes it, so the helpers see what they saw in the trial.
const dumps = (v) => Array.isArray(v) ? `[${v.map(dumps).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}` : JSON.stringify(v);
const normalise = (text) => text.toLowerCase().replace(/ß/g, 'ss').replace(/\p{P}/gu, ' ').split(/\s+/).filter(Boolean);
const textOf = (reply, key) => (typeof reply?.[key] === 'string' && reply[key].trim() ? reply[key] : null);

function parse(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}

function flagged(raw, count) {
  const out = new Map();
  for (const x of Array.isArray(raw) ? raw : []) {
    const about = x && typeof x === 'object', n = String(about ? x.n : x).trim();
    if (/^[+-]?\d+$/.test(n) && +n >= 1 && +n <= count) out.set(+n - 1, about && typeof x.suggest === 'string' ? x.suggest : '');
  }
  return [...out].sort((a, b) => a[0] - b[0]);
}

async function ask(env, system, fields) {
  const body = JSON.stringify({ model: P.model, temperature: 0, response_format: { type: 'json_object' },
    messages: [{ role: 'system', content: system }, { role: 'user', content: dumps(fields) }] });
  for (let turn = 0; ; turn++) {
    let res;
    try {
      res = await fetch(`${env.DEEPSEEK_URL}/chat/completions`, { method: 'POST', body, signal: AbortSignal.timeout(120000),
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.DEEPSEEK_API_KEY}` } });
      if (res.ok) return await res.json();
    } catch (e) {
      if (e.name === 'TimeoutError') return { lost: true };   // DeepSeek may still charge for it
      res = null;
    }
    if (turn === 2 || (res && res.status < 500 && ![408, 409, 429].includes(res.status))) return null;
    await new Promise((ok) => setTimeout(ok, 500 * 2 ** turn));
  }
}

export async function team(env, language, hyp) {
  let usd = 0, model = P.model;
  const call = async (step, fields) => {
    const got = await ask(env, P.system[language][step], fields);
    if (got?.lost) usd += HOLD_USD / 2;
    if (!got || got.lost) return null;
    const u = got.usage ?? {}, hit = u.prompt_cache_hit_tokens ?? 0, miss = u.prompt_cache_miss_tokens ?? (u.prompt_tokens ?? 0) - hit;
    usd += (hit * PRICE.input_cache_hit + miss * PRICE.input_cache_miss + (u.completion_tokens ?? 0) * PRICE.output) / 1e6;
    model = got.model ?? model;
    return parse(got.choices?.[0]?.message?.content ?? '');
  };
  const list = normalise(hyp), ha = language === 'ha';
  const [tidy, found] = await Promise.all([call('cleanup', { transcript: hyp }), call('mistakes', { words: list.map((w, i) => [i + 1, w]) })]);
  const clean = textOf(tidy, 'clean') ?? hyp;
  // Hausa: the words only, because the finder's guesses were right 38% of the time.
  const doubts = flagged(found?.flagged, list.length).map(([k, guess]) => ha ? list[k] : guess ? { word: list[k], guess } : { word: list[k] });
  const final = ha ? textOf(await call('translate', { hausa: clean, doubtful_words: doubts, draft_english: '' }), 'translation')
    : textOf(await call('polish', { text: clean, doubtful_words: doubts }), 'final');
  if (!final) return { usd };   // never pass a fallback off as English
  const seen = await call('check', { transcript: hyp, doubtful_words: doubts, final_english: final });
  const issues = typeof seen?.ok !== 'boolean' ? ['This part was not double-checked.']
    : (Array.isArray(seen.issues) ? seen.issues : []).map((x) => (typeof x === 'string' ? x : dumps(x))).filter((x) => x.trim());
  return { usd, text: final, issues, model, prompts: P.version };
}

// ---------- who may use it, and how much it may spend
async function hash(code) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code.toUpperCase().replace(/[^A-Z0-9]/g, '')));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function known(request, env) {
  const id = await hash(request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '');
  const row = await env.DB.prepare('SELECT on_now FROM codes WHERE id = ?').bind(id).first();
  if (!row?.on_now) throw new Refused(401, 'This access code is not right.');
  return id;
}

// One statement, so parts asked for at the same moment cannot slip past a limit together.
async function hold(env, id) {
  const minute = Math.floor(Date.now() / 60000);
  const { meta } = await env.DB.prepare(`UPDATE codes SET spent = spent + ?1, asked = CASE WHEN minute = ?2 THEN asked + 1 ELSE 1 END, minute = ?2
    WHERE id = ?3 AND on_now = 1 AND spent + ?1 <= max_usd AND (SELECT SUM(spent) FROM codes) + ?1 <= ?4 AND NOT (minute = ?2 AND asked >= ?5)`)
    .bind(HOLD_USD, minute, id, Number(env.TOTAL_MAX_USD), PER_MINUTE).run();
  if (meta.changes) return;
  const row = await env.DB.prepare('SELECT minute, asked FROM codes WHERE id = ?').bind(id).first();
  if (row?.minute === minute && row.asked >= PER_MINUTE) throw new Refused(429, 'Too many at once. Wait a minute, then continue.');
  throw new Refused(402, 'The spending limit for English is used up.');
}

async function answer(request, env) {
  const id = await known(request, env), path = new URL(request.url).pathname;
  if (path === '/check') return new Response(null, { status: 204 });
  if (path.startsWith('/share/')) return share(path, request, env, id, Refused);
  if (path !== '/english') throw new Refused(404, 'Not found.');
  const raw = await request.text();
  let part;
  try { part = JSON.parse(raw); } catch { part = null; }
  const { language, text } = part ?? {};
  if (!Object.hasOwn(P.system, language) || typeof text !== 'string' || !text.trim() || text.length > MAX_CHARS) throw new Refused(400, 'This part is empty or too long.');
  await hold(env, id);
  let usd = HOLD_USD;   // if the team fails in a way nobody foresaw, the whole hold counts as spent
  try {
    const { usd: used, ...out } = await team(env, language, text);
    usd = used;
    if (!out.text) throw new Refused(502, 'The English helper did not answer. Try again.');
    return Response.json(out);
  } finally {
    await env.DB.prepare('UPDATE codes SET spent = spent + ? WHERE id = ?').bind(usd - HOLD_USD, id).run();
  }
}

export default {
  async fetch(request, env) {
    let res;
    try {
      if (request.method === 'OPTIONS') res = new Response(null, { status: 204 });
      else if (request.method !== 'POST') throw new Refused(405, 'Not allowed.');
      else if (Number(request.headers.get('Content-Length') ?? 0) > (new URL(request.url).pathname.startsWith('/share/') ? 1_000_000 : MAX_CHARS * 6 + 200)) throw new Refused(400, 'This part is too long.');
      else res = await answer(request, env);
    } catch (e) {
      const known = e instanceof Refused;
      res = Response.json({ error: known ? e.message : 'The English helper failed. Try again.' }, { status: known ? e.status : 500 });
    }
    for (const [k, v] of Object.entries({ 'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' })) res.headers.set(k, v);
    return res;
  },
};
