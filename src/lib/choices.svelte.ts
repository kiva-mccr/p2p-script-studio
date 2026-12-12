// A remembered choice read where it can change under the reader (AR-8b): the Settings window lists the choices of
// other screens, and one of those screens may be open behind it. `get` is `recall` that Svelte follows; `set` is
// `keep` that tells every reader.
import { keep, recall } from './remember';

let told = $state(0);

export const choices = {
  get(key: string): string {
    void told;
    return recall(key);
  },
  set(key: string, value: string): void {
    keep(key, value);
    told++;
  },
  /** Read in an `$effect` to run it again after any `set` (the side panels read their six keys again). */
  get told(): number {
    return told;
  },
};
