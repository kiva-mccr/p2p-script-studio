// What every player shares (CR-8): a media element's true length, and the speeds a browser will play at.
// The player itself is screens/MediaPlayer.svelte; taking turns to sound is lib/onesound.ts.

// A media element's length in seconds, or 0. A recording made in the browser (webm) says Infinity until asked for a
// time past its end (lib/cliplength.md), so it is asked for one, waiting at most `wait` ms.
export async function mediaLength(v: HTMLMediaElement, wait = 3000): Promise<number> {
  if (!Number.isFinite(v.duration)) {
    const found = new Promise<void>((done) => v.addEventListener('durationchange', () => done(), { once: true }));
    v.currentTime = 1e9;
    await Promise.race([found, new Promise((done) => setTimeout(done, wait))]);
  }
  return Number.isFinite(v.duration) ? v.duration : 0;
}

// A speed the browser will play at: outside 1/16 to 16 `playbackRate` throws.
export const mediaRate = (rate: number): number => Math.min(16, Math.max(0.0625, rate));
// Whether an element can play at `rate` itself; past it (a clip uncapped to 1000×) the players step it on their clock.
export const playable = (rate: number): boolean => rate >= 0.0625 && rate <= 16;
