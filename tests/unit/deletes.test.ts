import { describe, expect, it, vi } from 'vitest';
import { Deletes } from '../../src/lib/deletes';
import { Undo } from '../../src/lib/undo.svelte';

// Deletes in a row, undone one after another from the toast (lib/deletes.ts, split out of the Editor in CU-2).
function setup() {
  const steps: object[] = [];
  const restored: string[] = [];
  const save = vi.fn();
  const undo = new Undo(60000);
  const deletes = new Deletes<string>(undo, {
    top: () => steps.at(-1),
    stepBack: async () => steps.pop(),
    restore: (blocks) => restored.push(blocks),
    save,
  });
  // Write notes the step just after telling the Editor, as it does for real.
  const del = async (blocks: string, what: string) => {
    deletes.deleted(blocks, what);
    steps.push({ what });
    await Promise.resolve();
  };
  return { steps, restored, save, undo, del };
}

describe('Deletes', () => {
  it('undoes each delete in turn through the steps, newest first', async () => {
    const { steps, restored, save, undo, del } = setup();
    await del('a', 'Row 1 deleted.');
    await del('b', 'Row 2 deleted.');
    expect(save).toHaveBeenCalledTimes(2);
    expect(undo.shown?.what).toBe('Row 2 deleted.');
    await undo.take();
    expect(steps).toHaveLength(1);
    expect(undo.shown?.what).toBe('Row 1 deleted.');
    await undo.take();
    expect(steps).toHaveLength(0);
    expect(undo.shown).toBeNull();
    expect(restored).toEqual([]);
  });

  it('puts the blocks back as they were, and ends the run, once something else was done', async () => {
    const { steps, restored, undo, del } = setup();
    await del('a', 'Row 1 deleted.');
    await del('b', 'Row 2 deleted.');
    steps.push({ typed: true });
    await undo.take();
    expect(restored).toEqual(['b']);
    expect(undo.shown).toBeNull();
  });
});
