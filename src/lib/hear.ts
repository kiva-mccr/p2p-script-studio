// Hearing a take's words (SB-8): Whisper, in a worker, says when each word of a take starts, so cuts on a word land
// where the word is really said. The model is downloaded once from Hugging Face and kept by the browser; no sound
// leaves the computer. One worker for the page, made the first time a take is heard.
import { decoder } from './voiceexport';
import type { Heard } from './timeline';
import { sense, sensed } from './sense';
import { watched } from './newversion';

export type { Heard };

let worker: Worker | null = null;
let busy: Promise<unknown> = Promise.resolve();

function ask(audio: Float32Array): Promise<Heard> {
  worker ??= watched(new Worker(new URL('./hear.worker.ts', import.meta.url), { type: 'module' }));
  const w = worker;
  return new Promise((resolve, reject) => {
    w.onmessage = (e: MessageEvent<{ type: 'heard'; words: Heard } | { type: 'error' }>) =>
      e.data.type === 'heard' ? resolve(e.data.words) : reject(new Error('hearing failed'));
    w.onerror = () => ((worker = null), reject(new Error('hearing failed')));
    w.postMessage({ audio }, [audio.buffer]);
  });
}

// The words of a take's sound. Tests stand in for the model with `window.studioHear` (tests/e2e/heard.spec.ts).
// The sensor (PB-16) times only the hearing itself, from when the worker is asked: the wait for it to finish another
// take or a piece of a video is "speech: take", around it, so a long line no longer reads as slow hearing.
// Its length is read before the sound is handed to the worker (its buffer moves there, and reads 0 long after, CR-12).
const heard = (audio: Float32Array) => {
  const seconds = Math.round(audio.length / 160) / 100;
  return sense('speech: word times', () => ask(audio), () => ({ seconds }));
};
async function hearNow(sound: Blob): Promise<Heard> {
  const fake = (window as unknown as { studioHear?: (sound: Blob) => Promise<Heard> }).studioHear;
  if (fake) return fake(sound);
  const audio = await decoder(16000)(await sound.arrayBuffer());
  const next = busy.then(() => heard(audio));
  busy = next.catch(() => {});
  return next;
}
export const hear = sensed('speech: take', hearNow, (sound) => ({ bytes: sound.size }));

// A whole video's words (CC-1): its sound decoded once, then heard in pieces of about 30 s cut at the quietest
// moment near each piece's end (so no word is cut in two), one after another, saying how far it has got. Each word's
// time is from the video's start. `stopped` ends it early (the screen was left).
async function hearVideoNow(video: Blob, progress: (done: number) => void, stopped: () => boolean): Promise<Heard> {
  const fake = (window as unknown as { studioHear?: (sound: Blob) => Promise<Heard> }).studioHear;
  if (fake) return fake(video);
  const RATE = 16000;
  const audio = await decoder(RATE)(await video.arrayBuffer());
  const words: Heard = [];
  for (const [from, to] of pieces(audio, RATE)) {
    if (stopped()) break;
    progress(from / audio.length);
    // In turn with takes being heard (one worker answers one at a time).
    const next = busy.then(() => ask(audio.slice(from, to)));
    busy = next.catch(() => {});
    const heard = await next;
    const at = from / RATE;
    const r = (t: number) => Math.round((t + at) * 100) / 100;
    for (const [word, start, end] of heard) words.push(end === undefined ? [word, r(start)] : [word, r(start), r(end)]);
  }
  progress(1);
  return words;
}
export const hearVideo = sensed('speech: hear video', hearVideoNow, (video) => ({ bytes: video.size }));

// Where to cut the sound: about every 30 s, at the quietest tenth of a second in the last 5 s before it.
export function pieces(audio: Float32Array, rate: number, each = 30): [number, number][] {
  const out: [number, number][] = [];
  const step = Math.round(rate / 10);
  for (let from = 0; from < audio.length; ) {
    let to = Math.min(audio.length, from + each * rate);
    if (to < audio.length) {
      const end = to;
      let quiet = Infinity;
      for (let at = end - 5 * rate; at + step <= end; at += step) {
        let sum = 0;
        for (let i = at; i < at + step; i++) sum += audio[i] * audio[i];
        if (sum < quiet) (quiet = sum), (to = at + Math.round(step / 2));
      }
    }
    out.push([from, to]);
    from = to;
  }
  return out;
}
