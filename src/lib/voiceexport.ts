// Voice-over out of the app (asked by the user, for their work): every row's take in row order, joined in one WAV
// file (the user's choice over a file per row). WAV because video editors don't take the browser's webm recordings.
import { rideAt, span } from './cleanup.svelte';
import { numbered } from './exported';
import type { Script } from './script';
import { subdir } from './dirs';
import { readFile, readText } from './read';
import { sensed } from './sense';

export type Clip = { row: number; samples: Float32Array; silent?: boolean };

// The takes of the rows that have one, in row order, decoded to mono at `rate`. Tests can pass their own decoder.
async function readClipsNow(dir: FileSystemDirectoryHandle, script: Script, rate: number, decode = decoder(rate)): Promise<Clip[]> {
  const clips: Clip[] = [];
  let voice: FileSystemDirectoryHandle;
  try {
    voice = await subdir(dir, 'voice');
  } catch {
    return clips;
  }
  for (const { row, n } of numbered(script)) {
    try {
      const file = await readFile(voice, `row-${row.id}.webm`);
      clips.push({ row: n, samples: cleaned(await decode(await file.arrayBuffer()), await readTake(voice, row.id), rate) });
    } catch {
      // No take for this row, or one that can't be read: left out.
    }
  }
  return clips;
}
export const readClips = sensed('build: read takes', readClipsNow);

// The take's notes (its crop and gain, AU-4), or none when they can't be read.
export async function readTake(voice: FileSystemDirectoryHandle, id: string) {
  try {
    return JSON.parse(await readText(voice, `row-${id}.json`));
  } catch {
    return {};
  }
}

// A take's samples cropped and evened out as set in Settings (AU-4, AU-11), like Play plays it.
export function cleaned(samples: Float32Array, take: { seconds?: number; from?: number; to?: number; gain?: number; ride?: number[] }, rate: number): Float32Array {
  const { from, to, gain, ride } = span({ ...take, seconds: Number(take.seconds) || 0 });
  const part = samples.subarray(Math.round(from * rate), to === null ? samples.length : Math.round(to * rate));
  if (gain === 1 && !ride) return part;
  const start = Math.round(from * rate) / rate;
  return part.map((v, i) => Math.max(-1, Math.min(1, v * gain * (ride ? rideAt(ride, start + i / rate) : 1))));
}

export function decoder(rate: number) {
  return async (data: ArrayBuffer): Promise<Float32Array> => {
    // An offline context decodes without needing a click or a sound device, and resamples to `rate`.
    const audio = await new OfflineAudioContext(1, 1, rate).decodeAudioData(data);
    const out = new Float32Array(audio.length);
    for (let c = 0; c < audio.numberOfChannels; c++) {
      const channel = audio.getChannelData(c);
      for (let i = 0; i < out.length; i++) out[i] += channel[i] / audio.numberOfChannels;
    }
    return out;
  };
}

// Every row in order (`seconds`: each row's read time, row 1 first): its take, or with `silence` quiet for its read
// time (EX-9). Otherwise a row with no take is left out, as is one with neither a take nor words.
export function lineUp(clips: Clip[], seconds: number[], rate: number, silence: boolean): Clip[] {
  if (!silence) return clips;
  return seconds.flatMap((s, i) => {
    const clip = clips.find((c) => c.row === i + 1);
    if (clip) return [clip];
    const length = Math.round(s * rate);
    return length > 0 ? [{ row: i + 1, samples: new Float32Array(length), silent: true }] : [];
  });
}

// Mono 16-bit PCM WAV.
export function wav(samples: Float32Array, rate: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + samples.length * 2);
  bytes.set(header(samples.length, rate));
  bytes.set(pcm(samples), 44);
  return bytes;
}

// The clips one after another as a WAV, with `gap` seconds of silence between them (not after the last). Made a
// slice at a time with a pause between slices, so the page never freezes (PF-6: 150 takes in one go held it for
// 0.7 s). Gives null if `stale()` turns true meanwhile.
async function wavFileNow(clips: Clip[], rate: number, gap: number, stale = () => false): Promise<Blob | null> {
  const pause = new Uint8Array(Math.round(gap * rate) * 2);
  const length = clips.reduce((n, c) => n + c.samples.length, 0) + (pause.length / 2) * Math.max(0, clips.length - 1);
  const parts: Uint8Array<ArrayBuffer>[] = [header(length, rate)];
  let since = 0;
  for (const [i, clip] of clips.entries()) {
    if (i && pause.length) parts.push(pause);
    for (let at = 0; at < clip.samples.length; at += SLICE) {
      const part = clip.samples.subarray(at, at + SLICE);
      parts.push(pcm(part));
      since += part.length;
      if (since < SLICE) continue;
      since = 0;
      await new Promise((r) => setTimeout(r));
      if (stale()) return null;
    }
  }
  return new Blob(parts, { type: 'audio/wav' });
}
export const wavFile = sensed('build: wav', wavFileNow, (clips) => ({ clips: clips.length }));

// About 20 ms of work between pauses.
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

// The clips as an .mp3 (#237), made in a worker (lib/mp3.ts). Gives null if `stale()` turns true meanwhile (the
// worker is stopped then).
function mp3FileNow(clips: Clip[], rate: number, gap: number, stale = () => false): Promise<Blob | null> {
  const worker = new Worker(new URL('./mp3.worker.ts', import.meta.url), { type: 'module' });
  return new Promise<Blob | null>((resolve, reject) => {
    const check = setInterval(() => stale() && done(null), 200);
    const done = (blob: Blob | null, error?: unknown) => {
      clearInterval(check);
      worker.terminate();
      if (error) reject(error);
      else resolve(blob);
    };
    worker.onmessage = (e: MessageEvent<Blob>) => done(e.data);
    worker.onerror = (e) => done(null, e.error ?? new Error(e.message));
    worker.postMessage({ clips: clips.map((c) => c.samples), rate, gap });
  });
}
export const mp3File = sensed('build: mp3', mp3FileNow, (clips) => ({ clips: clips.length }));
