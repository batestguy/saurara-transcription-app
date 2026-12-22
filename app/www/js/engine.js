// The only file that knows where speech-to-text and the helper team run.
// Browser: app/dev-server/server.py on this computer. APK: the native plugin (not wired yet).
const isNative = () => !!window.Capacitor?.isNativePlatform?.();

export async function transcribe(pcm) {
  if (isNative()) throw new Error('Transcribing is not connected in the phone app yet.');
  let res;
  try {
    res = await fetch('/api/transcribe', { method: 'POST', headers: { 'X-Saurara': '1' }, body: pcm });
  } catch {
    throw new Error('The speech program on this computer is not running. Start it, then continue.');
  }
  if (!res.ok) throw new Error('The speech program could not process this part.');
  return res.json();   // { text, modelId }
}

// The DeepSeek helper team needs the owner-run server, which does not exist yet.
export const helpersReady = false;
