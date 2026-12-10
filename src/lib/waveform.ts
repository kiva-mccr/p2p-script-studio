// A take's waveform for the storyboard timeline (SB-1): its loudest moments in a few hundred bars, cropped as it
// plays (lib/voiceexport.ts cleaned), made once per take and kept for the visit.
import { decoder, cleaned } from './voiceexport';
import { takeFile, type Take } from './voice.svelte';
import { eachAtOnce } from './atonce';
import { sensed } from './sense';

const RATE = 8000; // enough to see speech, quick to decode
const made = new Map<string, Promise<number[] | null>>();

// Two takes are read and decoded at a time (AR-5): all at once, forty takes kept a slow laptop busy for 9 s.
const waiting: (() => Promise<void>)[] = [];
let working = false;
async function work() {
  if (working) return;
  working = true;
  while (waiting.length) await eachAtOnce(waiting.splice(0), (job) => job(), 2);
  working = false;
}

// Up to `bars` peaks from 0 to 1, or null when the take can't be read (still syncing).
function waveformNow(dir: FileSystemDirectoryHandle, id: string, take: Take, bars = 200): Promise<number[] | null> {
  const key = `${id}:${take.at}:${take.from ?? ''}:${take.to ?? ''}:${take.ride?.length ?? ''}`;
  let peaks = made.get(key);
  if (!peaks) {
    peaks = new Promise((done) => {
      waiting.push(async () =>
        done(await takeFile(dir, id)
          .then(async (file) => peaksOf(cleaned(await decoder(RATE)(await file.arrayBuffer()), take, RATE), bars))
          .catch(() => null)));
    });
    made.set(key, peaks);
    void work();
  }
  return peaks;
}
export const waveform = sensed('timeline: waveform', waveformNow);

// The loudest sample in each of `bars` equal parts, scaled so the loudest part is 1.
export function peaksOf(samples: Float32Array, bars: number): number[] {
  const n = Math.max(1, Math.min(bars, samples.length));
  const size = samples.length / n;
  const peaks: number[] = [];
  for (let b = 0; b < n; b++) {
    let top = 0;
    for (let i = Math.floor(b * size); i < Math.floor((b + 1) * size); i++) top = Math.max(top, Math.abs(samples[i]));
    peaks.push(top);
  }
  const loudest = Math.max(...peaks, 1e-6);
  return peaks.map((p) => p / loudest);
}

// An SVG path of vertical bars in a 100 × 40 box, the middle at 20.
export function wavePath(peaks: number[]): string {
  return peaks
    .map((p, i) => {
      const x = (((i + 0.5) / peaks.length) * 100).toFixed(2);
      const h = Math.max(0.6, p * 18).toFixed(1);
      return `M${x} ${(20 - +h).toFixed(1)}V${(20 + +h).toFixed(1)}`;
    })
    .join('');
}
