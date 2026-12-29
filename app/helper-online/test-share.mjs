// Free test of share.mjs: a pretend Hugging Face on this computer (8793), against `wrangler dev` (8792). Nothing leaves this computer.
//   node app/helper-online/test-share.mjs         codes, limits, failures, sending, deleting for good
//   node app/helper-online/test-share.mjs stand   only the stand-in, for trying the pages; GET /state shows what it holds
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const S = { objects: new Map(), files: new Map(), commits: 0, fail: '' };
const hub = createServer(async (req, res) => {
  const parts = []; for await (const d of req) parts.push(d);
  const raw = Buffer.concat(parts), url = req.url, end = (code, body) => res.writeHead(code, { 'Content-Type': 'application/json' }).end(body && JSON.stringify(body));
  if (url === '/state') return end(200, { objects: [...S.objects.keys()], files: Object.fromEntries(S.files), text: [...S.files].filter(([f]) => f.endsWith('.json')).map(([, o]) => JSON.parse(S.objects.get(o) ?? 'null')) });
  if (url.startsWith('/put/')) { if (S.fail === 'put') return end(500); assert.equal(req.headers.authorization, undefined, 'the token must not go to the file store'); const o = url.slice(5); if (sha(raw) !== o) return end(400); S.objects.set(o, raw); return end(200); }
  if (req.headers.authorization !== 'Bearer stand-in-token') return end(401);
  if (S.fail && url.includes(S.fail)) return end(500);
  if (url === '/datasets/jjmb/test.git/info/lfs/objects/batch') { const { objects: [o] } = JSON.parse(raw);
    return end(200, { transfer: 'basic', objects: [{ ...o, ...(S.objects.has(o.oid) ? {} : { actions: { upload: { href: `http://127.0.0.1:8793/put/${o.oid}`, header: {} }, verify: { href: 'http://127.0.0.1:8793/verify' } } }) }] }); }
  if (url === '/verify') { const v = JSON.parse(raw); return end(S.objects.get(v.oid)?.length === v.size ? 200 : 400); }
  if (url === '/api/datasets/jjmb/test/commit/main') { const [head, ...lines] = raw.toString().split('\n').map((l) => JSON.parse(l)); if (head.key !== 'header') return end(400);
    for (const { key, value } of lines) { if (key === 'lfsFile') { if (S.objects.get(value.oid)?.length !== value.size) return end(400); S.files.set(value.path, value.oid); }
      else if (key === 'deletedFolder') { const gone = [...S.files.keys()].filter((f) => f.startsWith(value.path)); if (!gone.length) return end(404); gone.forEach((f) => S.files.delete(f)); } else return end(400); }
    S.commits++; return end(200, {}); }
  if (url === '/api/datasets/jjmb/test/lfs-files/batch') { const { deletions } = JSON.parse(raw); assert.equal(deletions.rewriteHistory, true); deletions.sha.forEach((o) => S.objects.delete(o)); return end(200, {}); }
  end(404);
});
await new Promise((ok) => hub.listen(8793, '127.0.0.1', ok));
if (process.argv[2] === 'stand') console.log('stand-in for Hugging Face on 8793');
else {
  const codes = JSON.parse(process.env.TEST_CODES), base = 'http://127.0.0.1:8792';
  const post = async (path, code, body) => { const r = await fetch(base + path, { method: 'POST', body, headers: { Authorization: `Bearer ${code}`, Origin: 'https://localhost' } }); return { status: r.status, body: r.status === 204 ? null : await r.json() }; };
  const wav = (n, fill) => { const b = Buffer.alloc(44 + n, fill); b.write('RIFF', 0, 'latin1'); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8, 'latin1'); return b; };
  const clip = (id, code, b) => post(`/share/clip?share=${id}`, code, b);
  const consent = { given: true, at: '2026-12-29T18:00:00Z', wording: 'test' }, part = (s, i = 0) => ({ sha: s, start: i * 10, end: i * 10 + 9, text: `kalma ${i} ’ɗ`, original: `kalm ${i}` });
  const done = (id, code, parts, more = {}) => post('/share/done', code, JSON.stringify({ share: id, language: 'ha', model: 'm', consent, parts, ...more }));
  const remove = (id, code) => post('/share/remove', code, JSON.stringify({ share: id }));
  const a = randomUUID(), one = wav(960000, 1), two = wav(32000, 2);

  for (const bad of ['', 'WRONGWRONG22', codes.off]) for (const p of [`/share/clip?share=${a}`, '/share/done', '/share/remove']) assert.equal((await post(p, bad, 'x')).status, 401);
  for (const [id, b] of [['x', one], ['../../etc', one], [a, Buffer.from('not a sound at all, just some words that go on for a while')], [a, wav(960002, 1)], [a, Buffer.alloc(0)]]) assert.equal((await clip(id, codes.good, b)).status, 400);
  assert.equal(S.objects.size, 0);
  const r1 = await clip(a, codes.good, one), r2 = await clip(a, codes.good, two);
  assert.deepEqual([r1.body.sha, r2.body.sha], [sha(one), sha(two)]);
  assert.equal((await clip(a, codes.good, one)).status, 200);   // sent again after a lost answer
  assert.equal(S.files.size, 0, 'nothing is a file before the end');
  // the end: refused without a yes, with a clip never sent, without words, or by another organisation
  for (const bad of [[[part(sha(one))], { consent: { ...consent, given: false } }], [[part(sha(one))], { consent: undefined }], [[part('0'.repeat(64))]], [[{ ...part(sha(one)), text: ' ' }]], [[]], [[part(sha(one))], { language: 'fr' }]]) assert.equal((await done(a, codes.good, ...bad)).status, 400);
  for (const f of [clip(a, codes.quick, one), done(a, codes.quick, [part(sha(one))]), remove(a, codes.quick)]) assert.equal((await f).status, 404);
  S.fail = '/commit/'; assert.equal((await done(a, codes.good, [part(r1.body.sha), part(r2.body.sha, 1)])).status, 502); S.fail = '';
  assert.equal((await done(a, codes.good, [part(r1.body.sha), part(r2.body.sha, 1)])).status, 204);
  assert.equal((await done(a, codes.good, [part(r1.body.sha)])).status, 204);   // asked twice, kept once
  assert.equal(S.commits, 1); assert.equal(S.files.size, 3);
  const [json] = [...S.files].filter(([f]) => f.endsWith('parts.json')), kept = JSON.parse(S.objects.get(json[1]));
  assert.equal(kept.parts[1].text, 'kalma 1 ’ɗ'); assert.equal(kept.parts[1].original, 'kalm 1'); assert.equal(S.files.get(kept.parts[0].file), sha(one)); assert.equal(kept.consent.given, true);
  assert.doesNotMatch(json[0] + JSON.stringify(kept), new RegExp(codes.good));   // the code itself is nowhere
  assert.equal((await clip(a, codes.good, one)).status, 409);
  // another organisation sends the same sound; deleting the first share must leave the second whole
  const b = randomUUID(), rb = await clip(b, codes.quick, one); assert.equal((await done(b, codes.quick, [part(rb.body.sha)])).status, 204);
  S.fail = 'lfs-files'; assert.equal((await remove(a, codes.good)).status, 502); S.fail = '';   // half deleted, then asked again
  assert.equal((await remove(a, codes.good)).status, 204); assert.equal((await remove(a, codes.good)).status, 204);
  assert.ok(S.objects.has(sha(one)) && !S.objects.has(sha(two)) && !S.objects.has(json[1]), 'only the first share is gone'); assert.equal(S.files.size, 2);
  // stopped half way: what arrived can still be deleted
  const c = randomUUID(); await clip(c, codes.good, two); S.fail = 'put'; assert.equal((await clip(c, codes.good, wav(64000, 3))).status, 502); S.fail = '';
  assert.equal((await remove(c, codes.good)).status, 204); assert.equal((await remove(b, codes.quick)).status, 204);
  assert.deepEqual([S.objects.size, S.files.size], [0, 0], 'nothing is left');
  // the room left is respected (SHARE_MAX_GB is 0.002 in the test)
  const d = randomUUID(); const full = []; for (let i = 0; i < 3; i++) full.push((await clip(d, codes.good, wav(960000, 10 + i))).status);
  assert.deepEqual(full, [200, 200, 507]); await remove(d, codes.good); assert.equal(S.objects.size, 0);
  console.log('share: passed (codes, a second yes, other organisations, retries, limits, deleting for good)');
  hub.close();
}
