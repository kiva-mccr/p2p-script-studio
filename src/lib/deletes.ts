import type { Undo } from './undo.svelte';

// Deletes in a row of them, each undone in turn from the Undo toast (the user, 2026-12-04; split out of the Editor,
// CU-2). Each delete is kept with its Ctrl+Z step as a mark (`top`, lib/steps.ts): the toast and Ctrl+Z share one list.
// While the mark is the newest step, Undo is Ctrl+Z (`stepBack`, so Ctrl+Y brings it again) and the delete before it is
// offered next; otherwise the step is taken back where it is (`takeBack`) and the run ends.
type Entry = { what: string; mark?: object };

export class Deletes {
  #run: Entry[] = [];

  constructor(
    private readonly undo: Undo,
    private readonly o: {
      top: () => object | undefined; // the newest Ctrl+Z step
      stepBack: () => Promise<unknown>; // Ctrl+Z
      takeBack: (mark: object) => void; // one step taken back where it is in the list
      save: () => void;
      ready?: () => boolean; // false once there's no script to put back into
    },
  ) {}

  // A delete was just made: offered at once; its step is noted by the caller just after, so its mark is read then.
  deleted(what: string) {
    const was = this.o.top();
    const entry: Entry = { what };
    this.#run = [...this.#run.slice(-299), entry];
    this.#offer(entry);
    queueMicrotask(() => {
      const top = this.o.top();
      if (top !== was) entry.mark = top;
      this.o.save();
    });
  }

  #offer(entry: Entry) {
    this.undo.offer({ what: entry.what, back: async () => {
      if (this.o.ready && !this.o.ready()) return;
      this.#run = this.#run.filter((d) => d !== entry);
      if (entry.mark && this.o.top() === entry.mark) {
        await this.o.stepBack();
        const before = this.#run.at(-1);
        if (before?.mark && this.o.top() === before.mark) this.#offer(before);
        else this.#run = [];
      } else {
        // Something else was done since (or the step was already undone): this step alone, where it is.
        this.#run = [];
        if (entry.mark) this.o.takeBack(entry.mark);
      }
      this.o.save();
    } });
  }
}
