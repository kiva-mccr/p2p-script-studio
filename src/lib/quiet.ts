// Background work that waits for the person (CR-5): `quiet()` answers once no key, press or wheel has come for a
// second, so work such as small picture copies is done between bursts of typing, never during one.
import { knob } from './knobs';

let last = 0; // when the person last typed, pressed or scrolled
let listening = false;

/** The person did something now (the window's keys, presses and wheel call it; tests too). */
export const touched = (at = Date.now()) => void (last = at);

function listen() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  for (const type of ['keydown', 'pointerdown', 'wheel']) window.addEventListener(type, () => touched(), { capture: true, passive: true });
}

/** Answers once the person has left the page alone for `ms` (at once if they already have), or `stop` aborts. */
export async function quiet(stop?: AbortSignal, ms = knob('quiet-for', 1000)): Promise<void> {
  listen();
  for (;;) {
    const left = last + ms - Date.now();
    if (left <= 0 || stop?.aborted) return;
    await new Promise((done) => setTimeout(done, left));
  }
}
