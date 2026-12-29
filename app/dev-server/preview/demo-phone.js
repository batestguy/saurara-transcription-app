// Plays the phone's part for the demo film, so that the app shows its phone pages (recorder, access code). record-demo.mjs puts it
// into the app's frame before the app starts. Never packaged. What is real: the speech model writes the draft from the public clips, and
// the English is a stored DeepSeek answer. What is played: the microphone "hears" the clips, and the access code is made up.
if (window.top !== window && location.pathname === '/') {
  const RATE = 16000, tape = fetch('/samples/demo-ha.wav').then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b, 44));
  const real = window.fetch.bind(window), film = window.film = { code: 'DEMOCODE2026', file: null };
  const base64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
  let from = 0, note = '{}';
  window.fetch = (url, options) => {
    if (!/workers\.dev/.test(url)) return real(url, options);
    if (url.endsWith('/check')) return Promise.resolve(new Response(null, { status: options.headers.Authorization === `Bearer ${film.code}` ? 204 : 401 }));
    return real('/api/english', { ...options, headers: { 'X-Saurara': '1' } });
  };
  const does = {
    keepAwake: () => ({}),
    startRecording: async (o) => { await tape; note = o.note; from = Date.now(); },
    recordingState: async () => {
      const all = await tape, seconds = Math.min((Date.now() - from) / 1000, all.length / 2 / RATE), at = Math.floor(seconds * RATE) * 2;
      const now = new DataView(all.buffer, 44 + Math.max(0, at - 6400), Math.min(at, 6400)); let sum = 0;
      for (let i = 0; i < now.byteLength; i += 2) sum += (now.getInt16(i, true) / 32768) ** 2;
      return { going: true, seconds, loud: Math.sqrt(sum / Math.max(1, now.byteLength / 2)), full: false };
    },
    recorded: async () => (from ? { bytes: (await tape).length, note } : { bytes: 0, note }),
    recordedPiece: async (o) => ({ pcm: base64((await tape).subarray(o.from, o.from + 960000)) }),
    forgetRecording: () => { from = 0; },
    transcribe: async (o) => (await real('/api/transcribe', { method: 'POST', headers: { 'X-Saurara': '1' }, body: Uint8Array.from(atob(o.pcm), (c) => c.charCodeAt(0)) })).json(),
    saveText: (o) => { film.file = o; return { saved: true }; },
  };
  window.Capacitor = { isNativePlatform: () => true, nativePromise: async (plugin, method, options) => does[method](options) };
}
