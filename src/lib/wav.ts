// The voice-over as a WAV (EX-11): 16-bit mono PCM, one take (`wav`) or the takes joined (`wavFile`, in the
// voice-over's worker, lib/voicefile.md). Imports nothing, so the worker carries no more than it needs.

// The .mp3's bit rate (lib/mp3.ts), here so the page can show it without pulling in the encoder.
export const KBPS = 128;

// Mono 16-bit PCM WAV.
export function wav(samples: Float32Array, rate: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + samples.length * 2);
  bytes.set(header(samples.length, rate));
  bytes.set(pcm(samples), 44);
  return bytes;
}

// The clips one after another as a WAV, with `gap` seconds of silence between them (not after the last). Made in the
// voice-over's worker (lib/voicefile.ts) in one go: a slice at a time, but never one big array of the whole file.
export function wavFile(clips: Float32Array[], rate: number, gap: number): Blob {
  const pause = new Uint8Array(Math.round(gap * rate) * 2);
  const length = clips.reduce((n, c) => n + c.length, 0) + (pause.length / 2) * Math.max(0, clips.length - 1);
  const parts: Uint8Array<ArrayBuffer>[] = [header(length, rate)];
  for (const [i, samples] of clips.entries()) {
    if (i && pause.length) parts.push(pause);
    for (let at = 0; at < samples.length; at += SLICE) parts.push(pcm(samples.subarray(at, at + SLICE)));
  }
  return new Blob(parts, { type: 'audio/wav' });
}

// Samples a slice (about 20 ms of work).
const SLICE = 1 << 20;

function header(length: number, rate: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44);
  const view = new DataView(bytes.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, length * 2, true);
  return bytes;
}

// The samples as 16-bit little-endian PCM.
function pcm(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(samples.length * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return bytes;
}
