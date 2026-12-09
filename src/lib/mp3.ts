// The voice-over as an .mp3 (#237, board 86): the lined-up takes, one after another with `gap` seconds between, encoded
// by LAME 3.100 as WebAssembly (wasm-media-encoders, shipped with the app, so nothing leaves the computer). Run in
// voicefile.worker.ts; tests call it directly.
import { createMp3Encoder } from 'wasm-media-encoders';

export const KBPS = 128;
// LAME takes 1152 samples a frame; this many frames go in at once.
const CHUNK = 1152 * 32;

// After each chunk `between` is awaited (the worker pauses there to hear a newer setting); false stops it, giving null.
export async function encodeMp3(clips: Float32Array[], rate: number, gap: number, between = (): boolean | Promise<boolean> => true): Promise<Blob | null> {
  const encoder = await createMp3Encoder();
  encoder.configure({ sampleRate: rate, channels: 1, bitrate: KBPS });
  const parts: BlobPart[] = [];
  const add = (bytes: Uint8Array) => bytes.length && parts.push(bytes.slice()); // the encoder reuses its buffer
  const pause = new Float32Array(Math.round(gap * rate));
  for (const [i, samples] of clips.entries()) {
    for (const part of i && pause.length ? [pause, samples] : [samples]) {
      for (let at = 0; at < part.length; at += CHUNK) {
        add(encoder.encode([part.subarray(at, at + CHUNK)]));
        if (!(await between())) return null;
      }
    }
  }
  add(encoder.finalize());
  return new Blob(parts, { type: 'audio/mpeg' });
}
