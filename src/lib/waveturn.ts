// At most two sounds' waveforms worked out at once: each is read whole and decoded (the fresh-eyes review of AS-16d:
// a grid of music beds on the network drive all decoding together). Shared by every waveform wavesurfer.js draws.
const AT_ONCE = 2;
let running = 0;
const waiting: (() => void)[] = [];

/** Waits for a free turn to work out a waveform; the function it gives frees the turn (once, however often called). */
export function waveTurn(): Promise<() => void> {
  return new Promise((go) => {
    const start = () => {
      running++;
      let freed = false;
      go(() => {
        if (freed) return;
        freed = true;
        running--;
        waiting.shift()?.();
      });
    };
    if (running < AT_ONCE) start();
    else waiting.push(start);
  });
}
