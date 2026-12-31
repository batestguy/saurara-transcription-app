// The only file that knows what the app runs on.
// Browser: app/dev-server/server.py on this computer. Phone: SherpaTranscribePlugin.kt.
const native = !!window.Capacitor?.isNativePlatform?.();
const phone = (method, options) => window.Capacitor.nativePromise('SherpaTranscribe', method, options);

const base64 = (pcm) => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => no(r.error);
  r.readAsDataURL(new Blob([pcm]));
});

// On a phone, recording runs outside the page, so it goes on with the screen off, and straight to a file, so it
// survives a crash. note comes back with the sound. In a browser this is null and the page records by itself.
export const recorder = native ? {
  start: (note) => phone('startRecording', { note: JSON.stringify(note) }),
  state: () => phone('recordingState', {}),
  // Switches the microphone off, or on again in the same recording.
  pause: (on) => phone('pauseRecording', { on }),
  // Ends a recording that is still going. Returns { pcm, note }, or null when there is none.
  async take() {
    const { bytes, note } = await phone('recorded', {});
    if (!bytes) return null;
    const all = new Uint8Array(bytes);
    for (let from = 0; from < bytes;) {
      const text = atob((await phone('recordedPiece', { from })).pcm);
      if (!text) throw new Error('The recording could not be read.');
      for (let i = 0; i < text.length; i++) all[from + i] = text.charCodeAt(i);
      from += text.length;
    }
    return { pcm: new Int16Array(all.buffer), note: JSON.parse(note) };
  },
  forget: () => phone('forgetRecording', {}),
} : null;

// pcm: 16 kHz mono int16, at most 30 s. Returns { text, modelId }.
export async function transcribe(pcm) {
  if (native) return phone('transcribe', { pcm: await base64(pcm) });
  let res;
  try {
    res = await fetch('/api/transcribe', { method: 'POST', headers: { 'X-Saurara': '1' }, body: pcm });
  } catch {
    throw new Error('The speech program on this computer is not running. Start it, then continue.');
  }
  if (!res.ok) throw new Error('The speech program could not process this part.');
  return res.json();
}

// text: one part of a transcript. Returns { text, issues, model, prompts }. Goes through our own helper
// server, which holds the DeepSeek key: a key inside an app can be taken out by anyone who has the app.
// On a phone that server is online (app/helper-online) and asks for the access code given to the NGO.
const HELPER = 'https://saurara-helper.lafiya-pwa.workers.dev';   // app/helper-online/, online since 29 Dec 2026
const CODE = 'saurara-code';
const offline = () => new Error('No connection. Try again when you have internet.');
const online = (path, code, body) => fetch(HELPER + path, { method: 'POST', body, headers: { Authorization: `Bearer ${code}` } })
  .catch(() => { throw offline(); });
const forgetCode = () => localStorage.removeItem(CODE);   // switched off or changed: the page asks for it again

export const needsCode = () => native && !localStorage.getItem(CODE);
// Asks the server whether the code is good, and keeps it on this phone if so.
export async function useCode(code) {
  const res = await online('/check', code);
  if (res.status === 401) return false;
  if (!res.ok) throw new Error('The English helper did not answer. Try again.');
  localStorage.setItem(CODE, code);
  return true;
}

export async function english(language, text) {
  const part = JSON.stringify({ language, text });
  const res = await (native ? online('/english', localStorage.getItem(CODE), part)
    : fetch('/api/english', { method: 'POST', headers: { 'X-Saurara': '1' }, body: part }).catch(() => { throw offline(); }));
  if (native && res.status === 401) forgetCode();
  const body = await res.json().catch(() => { throw new Error('The English helper did not answer. Try again.'); });
  if (!res.ok) throw new Error(body.error);
  return body;
}

// Corrected parts given for training, through the same server to a private store. Only on a phone, and only when the user sends them.
export const canShare = native;
async function sharing(path, body) {
  const res = await online(path, localStorage.getItem(CODE), body);
  if (res.status === 401) forgetCode();
  if (res.ok) return res.status === 204 ? null : res.json();
  throw new Error((await res.json().catch(() => null))?.error ?? 'It could not be sent. Try again.');
}
export const shareClip = async (share, wav) => (await sharing(`/share/clip?share=${share}`, wav)).sha;
export const shareDone = (all) => sharing('/share/done', JSON.stringify(all));
export const unshare = (share) => sharing('/share/remove', JSON.stringify({ share }));

// False when the user backs out of the phone's save screen. A browser does not say.
export async function saveText(name, text) {
  if (native) return (await phone('saveText', { name, text })).saved;
  download(name, new Blob([text], { type: 'text/plain;charset=utf-8' }));
  return true;
}
function download(name, blob) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// The phone's own list of places to send a file: WhatsApp, email and so on. Only text goes this way, never sound.
const asFile = (name, text) => ({ files: [new File([text], name, { type: 'text/plain' })] });
export const canSend = native || !!navigator.canShare?.(asFile('a.txt', 'a'));
export async function sendText(name, text) {
  if (native) return phone('shareText', { name, text });
  await navigator.share(asFile(name, text)).catch((e) => { if (e.name !== 'AbortError') throw new Error('It could not be sent. Download it instead.'); });
}
// The copy made for sending goes when the recording is deleted.
export const forgetSent = () => { if (native) phone('forgetShared', {}).catch(() => {}); };

// Saves a sound file where the user chooses. On a phone it goes over in pieces, so a long one never fills the memory.
// False when the user backs out. told(share) hears how far it is, from 0 to 1.
const PIECE = 960000;
let saving = false;
export async function saveSound(name, wav, told) {
  if (!native) { download(name, wav); return true; }
  if (saving) throw new Error('Another recording is still being saved. Try again when it is done.');
  saving = true;
  try {
    if (!(await phone('openSound', { name })).saved) return false;
    try {
      for (let from = 0; from < wav.size; from += PIECE) {
        told(from / wav.size);
        await phone('soundPiece', { wav: await base64(wav.slice(from, from + PIECE)) });
      }
      await phone('closeSound', { whole: true });
    } catch (e) {
      await phone('closeSound', { whole: false }).catch(() => {});   // takes away the unfinished file
      throw e;
    }
    return true;
  } finally { saving = false; }
}

// Holds the phone's screen on while anything still needs it.
let holds = 0;
export function keepAwake(on) {
  holds += on ? 1 : -1;
  if (native) phone('keepAwake', { on: holds > 0 }).catch(() => {});
}
