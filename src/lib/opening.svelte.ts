// A sensor for a screen, tab, panel or window opening (lib/sense.ts `opening`): call `opens` as the component starts.
// It times from the click that opened it until `ready()` is true and the next frame is drawn. Closed first, the
// reading says `left`.
import { untrack } from 'svelte';
import { afterFrame, opening, sensors } from './sense';

export function opens(name: string, ready: () => boolean = () => true, from?: number): void {
  if (!sensors.isOn) return;
  const done = opening(name, from);
  $effect(() => {
    if (ready()) untrack(() => afterFrame(() => done()));
  });
  $effect(() => () => done({ left: true }));
}

// For something that stays mounted and opens inside (Feedback's panel, the tour's steps): each time `when()` turns
// true (or what it reads changes while true), a reading from the click until the next frame is drawn.
export function shows(name: string, when: () => boolean): void {
  $effect(() => {
    // Looked at each time, not once at the start: it can stay mounted from before the sensors were turned on.
    if (!when() || !sensors.isOn) return;
    untrack(() => {
      const done = opening(name);
      afterFrame(() => done());
    });
  });
}
