// A take's waveform for the storyboard timeline (SB-1): its loudest moment in every WAVE_STEP, cropped as it plays
// (lib/voiceexport.ts cleaned), drawn as evenly spaced bars however wide the take is on screen (`evenBars`). Drawn from the waveform kept in the take's JSON (AR-5c, `wave`); a take from
// before has its sound decoded once for the visit, until the take is measured again (VoiceOver.levelAll).
import { decoder, cleaned } from './voiceexport';
import { WAVE_STEP, cleaning, rideAt, span } from './cleanup.svelte';
import { takeFile, type Take } from './voice.svelte';
import { eachAtOnce } from './atonce';
import { sensed } from './sense';

const RATE = 8000; // enough to see speech, quick to decode
const FINE = Number.MAX_SAFE_INTEGER; // as many bars as steps: all the detail there is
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

// One peak from 0 to 1 per WAVE_STEP (40 a second), or null when the take can't be read (still syncing).
function waveformNow(dir: FileSystemDirectoryHandle, id: string, take: Take): Promise<number[] | null> {
  if (take.wave) return Promise.resolve(keptPeaks(take, FINE));
  const key = `${id}:${take.at}:${take.from ?? ''}:${take.to ?? ''}:${take.ride?.length ?? ''}`;
  let peaks = made.get(key);
  if (!peaks) {
    peaks = new Promise((done) => {
      waiting.push(async () =>
        done(await takeFile(dir, id)
          .then(async (file) => {
            const sound = cleaned(await decoder(RATE)(await file.arrayBuffer()), take, RATE);
            return peaksOf(sound, Math.ceil(sound.length / (RATE * WAVE_STEP)));
          })
          .catch(() => null)));
    });
    made.set(key, peaks);
    void work();
  }
  return peaks;
}
export const waveform = sensed('timeline: waveform', waveformNow);

// The peaks from a take's kept waveform, cropped and evened out as set in Settings, as `cleaned` does with the sound.
export function keptPeaks(take: Take, bars = 200, how = cleaning): number[] {
  const wave = take.wave ?? [];
  const { from, to, gain, ride } = span(take, how);
  const first = Math.min(wave.length - 1, Math.floor(from / WAVE_STEP + 1e-6));
  const end = to === null ? wave.length : Math.max(first + 1, Math.min(wave.length, Math.ceil(to / WAVE_STEP - 1e-6)));
  const part = new Float32Array(Math.max(0, end - first));
  for (let i = 0; i < part.length; i++) part[i] = Math.min(1, (wave[first + i] / 1000) * gain * rideAt(ride, (first + i + 0.5) * WAVE_STEP));
  return peaksOf(part, bars);
}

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

// The bars for a take `px` wide on screen: one every BAR_EVERY pixels, so every take looks alike at any length or zoom
// (Kiva 2026-12-14: 200 bars a take melted into a solid shape on a short take and thinned to lines on a long one).
// Fewer pixels than peaks: the loudest of each part; more (zoomed far in): each peak drawn as several bars.
export const BAR_EVERY = 3;
export function evenBars(peaks: number[], px: number): number[] {
  const n = Math.floor(px / BAR_EVERY);
  if (n < 1 || !peaks.length) return [];
  if (n <= peaks.length) return peaksOf(Float32Array.from(peaks), n);
  return Array.from({ length: n }, (_, i) => peaks[Math.floor((i * peaks.length) / n)]);
}
