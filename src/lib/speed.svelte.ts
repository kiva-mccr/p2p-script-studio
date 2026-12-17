// Playback speed (AU-15, mock-up agreed by the user, 2026-12-07): one speed for the one player, set on the
// timeline's bar (a slider with stops, or a typed value) and kept in this browser.
import { keep, recall } from './remember';

export const STOPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4]; // the slider's stops, evenly spaced on it
const MIN = STOPS[0];
const MAX = STOPS.at(-1)!;
const KEY = 'play-speed';
const MUTED = 'play-muted';

// rate: what plays now. shown: what the top bar's badge shows, which waits while the slider is held, so the badge
// doesn't come and go as the slider is dragged through 1× (the user's ask).
const start = readRate(recall(KEY));
// muted (the user's ask, 2026-12-16, pick "All sound"): the script's sound off while it plays, set on the timeline's
// preview and kept in this browser like the speed. Only the takes' players follow it; the MP4 export never does.
export const playback = $state({ rate: typeof start === 'number' ? start : 1, shown: typeof start === 'number' ? start : 1, muted: recall(MUTED) === '1' });

// A typed speed: a number from `min` to `max` (the script's 0.25 to 4 unless told: a clip's are wider), with or without
// the ×, kept to two places (two figures under 0.1). Else why not, to show.
export function readRate(text: string, min = MIN, max = MAX): number | string {
  const clean = text.replace(/[×x\s]/gi, '');
  const n = Number(clean);
  if (!clean || !Number.isFinite(n)) return 'Type a speed as a number, like 1.5.';
  if (n < min || n > max) return `Speeds go from ${rateText(min)} to ${rateText(max)}.`;
  return n < 0.1 ? Number(n.toPrecision(2)) : Math.round(n * 100) / 100;
}

// Always two places (1.00×, 1.25×), so the value never changes width (the user's pick A).
// Under 0.1× (a clip's, uncapped), two figures, as it is written (0.067×), so typing it back changes nothing.
export const rateText = (rate: number) => `${rate < 0.1 ? Number(rate.toPrecision(2)) : rate.toFixed(2)}×`;

// Set the speed; `held` (the slider still held) leaves the badge as it was until `release`.
export function setRate(rate: number, held = false): void {
  playback.rate = rate;
  if (!held) release();
}

export function release(): void {
  playback.shown = playback.rate;
  keep(KEY, playback.rate === 1 ? '' : String(playback.rate));
}

/** Sound off or on again while the script plays, kept for the next visit. */
export function setMuted(muted: boolean): void {
  playback.muted = muted;
  keep(MUTED, muted ? '1' : '');
}

// Where a speed sits on the slider (0 to 8, a stop at each whole number; a typed speed between two stops sits
// between them), and the stop nearest a place on it.
export function placeOf(rate: number): number {
  const i = STOPS.findIndex((s) => s >= rate);
  if (i < 0) return STOPS.length - 1; // faster than the last stop (a clip's typed speed): at the end
  if (i === 0) return 0;
  return i - 1 + (rate - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]);
}

export const stopAt = (place: number) => STOPS[Math.min(STOPS.length - 1, Math.max(0, Math.round(place)))];
