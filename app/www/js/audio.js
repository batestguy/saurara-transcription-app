// Decode, split and package audio. Everything downstream is 16 kHz mono int16.
export const RATE = 16000;
const MAX_S = 30, MIN_S = 15, FRAME = RATE / 10;

export async function decodeTo16k(blob) {
  // decodeAudioData resamples to the context's rate.
  const ctx = new OfflineAudioContext(1, 1, RATE);
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  const channels = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const pcm = new Int16Array(buf.length);
  for (let i = 0; i < pcm.length; i++) {
    let v = 0;
    for (const ch of channels) v += ch[i];
    v = Math.max(-1, Math.min(1, v / channels.length));
    pcm[i] = Math.round(v * (v < 0 ? 32768 : 32767));   // the scaling Chrome uses when it decodes
  }
  return pcm;
}

// Cut points: pieces of at most 30 s, each cut at the quietest tenth of a second after the first 15 s.
export function split(pcm) {
  const pieces = [];
  let start = 0;
  while (pcm.length - start > MAX_S * RATE) {
    let best = Infinity, cut = start + MAX_S * RATE;
    for (let f = start + MIN_S * RATE; f + FRAME <= start + MAX_S * RATE; f += FRAME) {
      let energy = 0;
      for (let i = f; i < f + FRAME; i++) energy += pcm[i] * pcm[i];
      if (energy < best) { best = energy; cut = f + FRAME / 2; }
    }
    pieces.push([start, cut]);
    start = cut;
  }
  if (pcm.length > start) pieces.push([start, pcm.length]);
  return pieces;
}

function header(bytes) {
  const h = new DataView(new ArrayBuffer(44));
  const tag = (at, s) => [...s].forEach((c, i) => h.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF'); h.setUint32(4, 36 + bytes, true); tag(8, 'WAVEfmt ');
  h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, RATE, true); h.setUint32(28, RATE * 2, true);
  h.setUint16(32, 2, true); h.setUint16(34, 16, true);
  tag(36, 'data'); h.setUint32(40, bytes, true);
  return h;
}

export const toWav = (pcm) => new Blob([header(pcm.byteLength), pcm], { type: 'audio/wav' });

// One part of a stored recording, start and end in seconds. The rest is never read into memory.
export function clip(wav, start, end) {
  const at = (s) => 44 + 2 * Math.round(s * RATE);
  const sound = wav.slice(at(start), at(end));
  return new Blob([header(sound.size), sound], { type: 'audio/wav' });
}

export const pcmFromWav = async (wav) => new Int16Array(await wav.slice(44).arrayBuffer());
