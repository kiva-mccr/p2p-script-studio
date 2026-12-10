import { describe, expect, it, vi } from 'vitest';
import { Deletes } from '../../src/lib/deletes';
import { Undo } from '../../src/lib/undo.svelte';

// Deletes in a row, undone one after another from the toast (lib/deletes.ts, split out of the Editor in CU-2). The
// toast and Ctrl+Z share one list of steps: the toast never keeps a copy of the script.
function setup() {
  const steps: object[] = [];
  const takenBack: object[] = [];
  const save = vi.fn();
  const undo = new Undo(60000);
  const deletes = new Deletes(undo, {
    top: () => steps.at(-1),
    stepBack: async () => steps.pop(),
    takeBack: (mark) => {
      takenBack.push(mark);
      steps.splice(steps.indexOf(mark), 1);
    },
    save,
  });
  // Write notes the step just after telling the Editor, as it does for real.
  const del = async (what: string) => {
    deletes.deleted(what);
    steps.push({ what });
    await Promise.resolve();
  };
  return { steps, takenBack, save, undo, del };
}

describe('Deletes', () => {
  it('undoes each delete in turn through the steps, newest first', async () => {
    const { steps, takenBack, save, undo, del } = setup();
    await del('Row 1 deleted.');
    await del('Row 2 deleted.');
    expect(save).toHaveBeenCalledTimes(2);
    expect(undo.shown?.what).toBe('Row 2 deleted.');
    await undo.take();
    expect(steps).toHaveLength(1);
    expect(undo.shown?.what).toBe('Row 1 deleted.');
    await undo.take();
    expect(steps).toHaveLength(0);
    expect(undo.shown).toBeNull();
    expect(takenBack).toEqual([]);
  });

  it('takes back only its own step, where it is, and ends the run, once something else was done', async () => {
    const { steps, takenBack, undo, del } = setup();
    await del('Row 1 deleted.');
    await del('Row 2 deleted.');
    const typed = { typed: true };
    steps.push(typed);
    await undo.take();
    expect(takenBack).toEqual([{ what: 'Row 2 deleted.' }]);
    expect(steps).toEqual([{ what: 'Row 1 deleted.' }, typed]);
    expect(undo.shown).toBeNull();
  });
});
