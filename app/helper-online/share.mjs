// Corrected parts given for training: sound and text, sent only when the people recorded said yes to a second question.
// Kept in a private Hugging Face dataset. Every file there is a large-file (LFS) object, because only those can be deleted for good.
//
// POST /share/clip?share=<id>    one part's sound (WAV, at most 30 s)   -> {"sha"}
// POST /share/done               {"share", "language", "model", "consent", "parts": [{"sha", "start", "end", "text", "original"}]} -> 204
// POST /share/remove             {"share"}   -> 204, when the sound and the text are gone from the store and its history
//
// The database here holds only numbers: which code sent which share, and the fingerprint and size of each clip.
const MAX_CLIP = 44 + 30 * 32000, MAX_TEXT = 400_000, MAX_CLIPS = 2000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, SHA = /^[0-9a-f]{64}$/;

const sha256 = async (bytes) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
const JSON_LFS = 'application/vnd.git-lfs+json';

function store(env) {
  const root = env.HF_URL ?? 'https://huggingface.co', auth = { Authorization: `Bearer ${env.HF_TOKEN}` };
  const ask = async (path, body, type) => {
    const res = await fetch(root + path, { method: 'POST', body, headers: { ...auth, 'Content-Type': type, Accept: type === JSON_LFS ? type : 'application/json' }, signal: AbortSignal.timeout(60000) });
    if (!res.ok) throw new Error(`store ${res.status}`);
    return res;
  };
  return {
    // Puts bytes in the store. They belong to no file until commit().
    async put(bytes, sha) {
      const { objects: [o] } = await (await ask(`/datasets/${env.HF_DATASET}.git/info/lfs/objects/batch`,
        JSON.stringify({ operation: 'upload', transfers: ['basic'], hash_algo: 'sha256', objects: [{ oid: sha, size: bytes.byteLength }] }), JSON_LFS)).json();
      if (o.error) throw new Error('store refused');
      if (!o.actions?.upload) return;   // already there
      const sent = await fetch(o.actions.upload.href, { method: 'PUT', body: bytes, headers: o.actions.upload.header ?? {}, signal: AbortSignal.timeout(60000) });
      if (!sent.ok) throw new Error(`store put ${sent.status}`);
      if (o.actions.verify) await ask(new URL(o.actions.verify.href).pathname, JSON.stringify({ oid: sha, size: bytes.byteLength }), JSON_LFS);
    },
    commit: (summary, lines) => ask(`/api/datasets/${env.HF_DATASET}/commit/main`,
      [{ key: 'header', value: { summary, description: '' } }, ...lines].map((l) => JSON.stringify(l)).join('\n'), 'application/x-ndjson'),
    purge: (shas) => ask(`/api/datasets/${env.HF_DATASET}/lfs-files/batch`, JSON.stringify({ deletions: { sha: shas, rewriteHistory: true } }), 'application/json'),
  };
}

export async function share(path, request, env, code, Refused) {
  if (!env.HF_TOKEN || !env.HF_DATASET) throw new Refused(503, 'Sharing is not open yet.');
  const hf = store(env), db = env.DB;
  const failed = () => new Refused(502, 'It could not be sent. Try again.');
  const own = async (id) => {
    if (!UUID.test(id ?? '')) throw new Refused(400, 'This cannot be shared.');
    const row = await db.prepare('SELECT code, done FROM shares WHERE id = ?').bind(id).first();
    if (row && row.code !== code) throw new Refused(404, 'Not found.');   // one organisation can never touch another's
    return row;
  };
  const folder = (id) => `data/${code.slice(0, 12)}/${id}`;
  // Only what no other share uses: the same sound may have been sent twice.
  const alone = async (id) => (await db.prepare('SELECT sha FROM clips WHERE share = ?1 AND sha NOT IN (SELECT sha FROM clips WHERE share <> ?1)').bind(id).all()).results.map((r) => r.sha);

  if (path === '/share/clip') {
    const id = new URL(request.url).searchParams.get('share'), row = await own(id);
    if (row?.done) throw new Refused(409, 'This was already sent.');
    if (Number(request.headers.get('Content-Length') ?? 0) > MAX_CLIP) throw new Refused(400, 'This part is too long.');
    const bytes = await request.arrayBuffer(), start = new TextDecoder().decode(bytes.slice(0, 12));
    if (bytes.byteLength <= 44 || bytes.byteLength > MAX_CLIP || !/^RIFF[^]{4,}WAVE$/.test(start)) throw new Refused(400, 'This part is not a sound that can be shared.');
    const { total, mine } = await db.prepare('SELECT COALESCE(SUM(size), 0) AS total, COUNT(CASE WHEN share = ? THEN 1 END) AS mine FROM clips').bind(id).first();
    if (total + bytes.byteLength > Number(env.SHARE_MAX_GB) * 1e9 || mine >= MAX_CLIPS) throw new Refused(507, 'There is no more room for shared recordings. Tell JJMB Data Science Hub.');
    const sha = await sha256(bytes);
    // Written down first, so that nothing can lie in the store unknown to us.
    await db.batch([db.prepare('INSERT OR IGNORE INTO shares (id, code) VALUES (?, ?)').bind(id, code),
      db.prepare('INSERT OR IGNORE INTO clips (share, sha, size) VALUES (?, ?, ?)').bind(id, sha, bytes.byteLength)]);
    try { await hf.put(bytes, sha); } catch { throw failed(); }
    return Response.json({ sha });
  }

  const raw = await request.text();
  let body;
  try { body = JSON.parse(raw); } catch { body = null; }
  const id = body?.share, row = await own(id);

  if (path === '/share/done') {
    if (row?.done) return new Response(null, { status: 204 });
    const { parts, language, model, consent } = body, sizes = new Map((await db.prepare('SELECT sha, size FROM clips WHERE share = ?').bind(id).all()).results.map((r) => [r.sha, r.size]));
    const good = raw.length <= MAX_TEXT && ['ha', 'en'].includes(language) && consent?.given === true && typeof consent.at === 'string' && typeof consent.wording === 'string'
      && Array.isArray(parts) && parts.length && parts.every((p) => SHA.test(p?.sha) && sizes.has(p.sha) && typeof p.text === 'string' && p.text.trim() && typeof p.original === 'string' && p.end > p.start);
    if (!good) throw new Refused(400, 'This cannot be shared.');
    const file = (i) => `${folder(id)}/${String(i + 1).padStart(4, '0')}.wav`;
    const text = new TextEncoder().encode(JSON.stringify({ share: id, language, model: String(model ?? ''), consent: { given: true, at: consent.at, wording: consent.wording },
      parts: parts.map((p, i) => ({ file: file(i), start: Number(p.start), end: Number(p.end), text: p.text, original: p.original })) }));
    const sha = await sha256(text), lfs = (where, oid, size) => ({ key: 'lfsFile', value: { path: where, algo: 'sha256', oid, size } });
    await db.prepare('INSERT OR IGNORE INTO clips (share, sha, size) VALUES (?, ?, ?)').bind(id, sha, text.byteLength).run();
    try {
      await hf.put(text, sha);
      await hf.commit('Add a share', [...parts.map((p, i) => lfs(file(i), p.sha, sizes.get(p.sha))), lfs(`${folder(id)}/parts.json`, sha, text.byteLength)]);
    } catch { throw failed(); }
    await db.prepare('UPDATE shares SET done = 1 WHERE id = ?').bind(id).run();
    return new Response(null, { status: 204 });
  }

  if (path === '/share/remove') {
    if (!row) return new Response(null, { status: 204 });   // nothing of it is left
    try {
      if (row.done) {
        await hf.commit('Remove a share', [{ key: 'deletedFolder', value: { path: `${folder(id)}/` } }]);
        await db.prepare('UPDATE shares SET done = 0 WHERE id = ?').bind(id).run();   // so a second try does not remove the folder again
      }
      const shas = await alone(id);
      for (let i = 0; i < shas.length; i += 500) await hf.purge(shas.slice(i, i + 500));
    } catch { throw new Refused(502, 'It could not be deleted yet. Try again.'); }
    await db.batch([db.prepare('DELETE FROM clips WHERE share = ?').bind(id), db.prepare('DELETE FROM shares WHERE id = ?').bind(id)]);
    return new Response(null, { status: 204 });
  }
  throw new Refused(404, 'Not found.');
}
