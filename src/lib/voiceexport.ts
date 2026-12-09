// Voice-over out of the app (asked by the user, for their work): every row's take in row order, joined in one WAV
// file (the user's choice over a file per row). WAV because video editors don't take the browser's webm recordings.
import { rideAt, span } from './cleanup.svelte';
import { eachAtOnce } from './atonce';
import { numbered } from './exported';
import type { Script } from './script';
import { subdir } from './dirs';
import { readFile, readText } from './read';
import { sensed } from './sense';

// A take decoded (`samples`), and a row as the page keeps it once its take is in the worker (lib/voicefile.md): its
// length in samples and its waveform's 60 bars, or `silent` for its read time.
export type Take = { row: number; samples: Float32Array };
export type Clip = { row: number; length: number; peaks: number[]; silent?: boolean };

// The takes of the rows that have one, in row order, decoded to mono at `rate`, each handed to `keep` as it is decoded
// (four at a time: one by one, 300 took 9 s). Tests can pass their own decoder.
async function readClipsNow<T>(dir: FileSystemDirectoryHandle, script: Script, rate: number, keep: (take: Take) => T, decode = decoder(rate)): Promise<T[]> {
  let voice: FileSystemDirectoryHandle;
  try {
    voice = await subdir(dir, 'voice');
  } catch {
    return [];
  }
  const kept = await eachAtOnce(numbered(script), async ({ row, n }) => {
    try {
      const file = await readFile(voice, `row-${row.id}.webm`);
      return [keep({ row: n, samples: cleaned(await decode(await file.arrayBuffer()), await readTake(voice, row.id), rate) })];
    } catch {
      return []; // No take for this row, or one that can't be read: left out.
    }
  }, AT_ONCE);
  return kept.flat();
}
export const readClips = sensed('build: read takes', readClipsNow) as typeof readClipsNow;

// Takes decoded at once: 300 took 4.3 s one at a time, 2.0 s two at a time, 1.2 s four, no better at eight.
const AT_ONCE = 4;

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
  const byRow = new Map(clips.map((c) => [c.row, c]));
  return seconds.flatMap((s, i) => {
    const clip = byRow.get(i + 1);
    if (clip) return [clip];
    const length = Math.round(s * rate);
    return length > 0 ? [{ row: i + 1, length, peaks: [], silent: true }] : [];
  });
}
