import { describe, expect, it, vi } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { Saving } from '../../src/lib/saving.svelte';

// KP-34: the opening's look for others' changes runs in line with saves. Typed while a slow folder still opened, a
// save ran beside it, both reached History at once, and one edit got two entries (1 run in 20 with the CPU slowed).
let held: Promise<void> | null = null;
let reached = false;
let broken = false; // the next change file read throws, as a malformed one could
vi.mock('../../src/lib/changefiles', async (original) => {
  const real = await original<typeof import('../../src/lib/changefiles')>();
  return {
    ...real,
    // The first listing (the opening's) waits for the test; the test reads the real one.
    listChanges: async (dir: FileSystemDirectoryHandle) => {
      const wait = held;
      held = null;
      if (wait) (reached = true), await wait;
      return broken ? ['20260101T000000000Z_bad.json'] : real.listChanges(dir);
    },
    readChange: async (dir: FileSystemDirectoryHandle, name: string) => {
      if (broken) throw ((broken = false), new Error('unreadable'));
      return real.readChange(dir, name);
    },
  };
});
const { listChanges } = await vi.importActual<typeof import('../../src/lib/changefiles')>('../../src/lib/changefiles');

describe('opening and saving (KP-34)', () => {
  it('a save made while the script still opens waits for the opening to finish', async () => {
    const root = await memFolder('Shared');
    const dir = await root.getDirectoryHandle('Episode', { create: true });
    const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await w.write('---\ntitle: T\n---\n');
    await w.close();
    const file = new Saving(root, () => 'Sam', () => {}, () => {});
    let open!: () => void;
    held = new Promise((r) => (open = r));
    const opening = file.open(['Episode']);
    await vi.waitFor(() => expect(reached).toBe(true));
    file.script!.intro = 'Typed while the script still opened.';
    file.edited();
    const saving = file.save();
    await new Promise((r) => setTimeout(r, 50));
    expect(await listChanges(dir)).toEqual([]); // not written beside the opening
    open();
    await Promise.all([opening, saving]);
    expect(await listChanges(dir)).toHaveLength(1);
    expect(file.status).toBe('saved');
    expect(file.shared).toContain('Typed while the script still opened.');
  });

  it('a sync that throws is not the end of saving: the saves after it still run', async () => {
    const root = await memFolder('Shared');
    const dir = await root.getDirectoryHandle('Episode', { create: true });
    const w = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await w.write('---\ntitle: T\n---\n');
    await w.close();
    const file = new Saving(root, () => 'Sam', () => {}, () => {});
    await file.open(['Episode']);
    broken = true;
    await expect(file.sync()).rejects.toThrow('unreadable');
    file.script!.intro = 'Typed after the failed sync.';
    file.edited();
    await file.save();
    expect(await listChanges(dir)).toHaveLength(1);
    expect(file.status).toBe('saved');
  });
});
