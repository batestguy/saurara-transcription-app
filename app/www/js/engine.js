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
export async function english(language, text) {
  if (native) throw new Error('English is not connected on the phone yet.');   // no server address yet (STATE.md)
  let res;
  try {
    res = await fetch('/api/english', { method: 'POST', headers: { 'X-Saurara': '1' }, body: JSON.stringify({ language, text }) });
  } catch {
    throw new Error('No connection. Try again when you have internet.');
  }
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}

// False when the user backs out of the phone's save screen. A browser does not say.
export async function saveText(name, text) {
  if (native) return (await phone('saveText', { name, text })).saved;
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

// Holds the phone's screen on while anything still needs it.
let holds = 0;
export function keepAwake(on) {
  holds += on ? 1 : -1;
  if (native) phone('keepAwake', { on: holds > 0 }).catch(() => {});
}

// Android gives an app in the background only silence from the microphone.
export const deafWhenHidden = native;
