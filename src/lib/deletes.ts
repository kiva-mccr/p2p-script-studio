import type { Undo } from './undo.svelte';

// Deletes in a row of them, each undone in turn from the Undo toast (the user, 2026-12-04; split out of the Editor,
// CU-2). Each delete is kept with its Ctrl+Z step as a mark (`top`, lib/steps.ts). Undo takes that step back through
// the steps (`stepBack`) and offers the one before it, but only while each is the next step back; if anything else was
// done between, it puts the blocks back as they were (`restore`) and the run ends.
type Entry<T> = { what: string; blocks: T; mark?: object };

export class Deletes<T> {
  #run: Entry<T>[] = [];

  constructor(
    private readonly undo: Undo,
    private readonly o: {
      top: () => object | undefined; // the newest Ctrl+Z step
      stepBack: () => Promise<unknown>; // Ctrl+Z
      restore: (blocks: T) => void; // the blocks as they were, without the steps
      save: () => void;
      ready?: () => boolean; // false once there's no script to put back into
    },
  ) {}

  // A delete was just made: offered at once; its step is noted by the caller just after, so its mark is read then.
  deleted(blocks: T, what: string) {
    const was = this.o.top();
    const entry: Entry<T> = { what, blocks };
    this.#run = [...this.#run.slice(-299), entry];
    this.#offer(entry);
    queueMicrotask(() => {
      const top = this.o.top();
      if (top !== was) entry.mark = top;
      this.o.save();
    });
  }

  #offer(entry: Entry<T>) {
    this.undo.offer({ what: entry.what, back: async () => {
      if (this.o.ready && !this.o.ready()) return;
      this.#run = this.#run.filter((d) => d !== entry);
      if (entry.mark && this.o.top() === entry.mark) {
        await this.o.stepBack();
        const before = this.#run.at(-1);
        if (before?.mark && this.o.top() === before.mark) this.#offer(before);
        else this.#run = [];
      } else {
        // Something else was done since (or the step was already undone): the blocks as they were.
        this.#run = [];
        this.o.restore(entry.blocks);
      }
      this.o.save();
    } });
  }
}
