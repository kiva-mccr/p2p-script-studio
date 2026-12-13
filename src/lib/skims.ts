import { stillsAt } from './frames';
import { knob } from './knobs';

// A video's skim stills in Reuse a file (AS-14b, Kiva's go 2026-12-12), kept while the app is open so a second skim, or
// the window opened again, needs no new work. The moment under the pointer is asked for first, alone, and shows as
// soon as it comes; the others follow in one ask. Before, all ten came together, 1.5 to 2 s after the pointer arrived,
// and were dropped when the window closed.

// `failed`: its first still couldn't be made (no worker): it is no longer kept, so the next ask tries again (KP-28).
export type Skim = { stills: (ImageBitmap | null | undefined)[]; changed: Set<() => void>; failed?: boolean };

// The last KEEP videos skimmed, oldest dropped first (a still is at most 480 px wide: about 0.5 MB, 5 MB a video).
// Tests make it smaller through `skims-keep` in this browser's storage.
const KEEP = knob('skims-keep', 24);
const kept = new Map<string, Skim>();

/** The skim of a video (`key`: its place, size and date), made the first time from `file`; `first` the moment wanted now.
 * Ask each time it is wanted, never keep it: a skim dropped for newer ones has its stills closed (KP-28). */
export function skimOf(key: string, file: Blob, seconds: number, count: number, width: number, first: number): Skim {
  const had = kept.get(key);
  if (had) {
    kept.delete(key); // to the end: the newest
    kept.set(key, had);
    return had;
  }
  const skim: Skim = { stills: Array.from({ length: count }, () => undefined), changed: new Set() };
  kept.set(key, skim);
  for (const [old, gone] of kept) {
    if (kept.size <= KEEP) break;
    kept.delete(old);
    gone.stills.forEach((s) => s?.close());
  }
  const times = Array.from({ length: count }, (_, i) => ((i + 0.5) / count) * seconds);
  const rest = times.map((_, i) => i).filter((i) => i !== first);
  const put = (i: number, still: ImageBitmap | null | undefined) => {
    if (kept.get(key) !== skim) return still?.close(); // dropped meanwhile
    skim.stills[i] = still ?? null;
    skim.changed.forEach((then) => then());
  };
  const failed = () => {
    if (kept.get(key) === skim) kept.delete(key);
    skim.failed = true;
  };
  void stillsAt(file, [times[first]], width)
    .then((got) => {
      if (!got) return failed(), null;
      put(first, got[0]);
      return stillsAt(file, rest.map((i) => times[i]), width);
    })
    .then((got) => rest.forEach((i, k) => put(i, got?.[k])));
  return skim;
}

/** The still nearest moment `i` that has come, or null while none has. */
export function nearest(skim: Skim, i: number): ImageBitmap | null {
  for (let d = 0; d < skim.stills.length; d++) {
    const still = skim.stills[i - d] ?? skim.stills[i + d];
    if (still) return still;
  }
  return null;
}
