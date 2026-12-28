import { expect, it, vi } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { PastLessons } from '../../src/lib/pastlessons.svelte';
import { addHide, readHides } from '../../src/lib/prescreenhides';
import { blankRow } from '../../src/lib/script';
import { addScreening } from '../../src/lib/screening';

it('a Doesn’t apply pressed while the folder is still read keeps the notes and what was set aside before (audit 2026-12-28)', async () => {
  const root = await memFolder('pastlessons');
  const dir = await root.getDirectoryHandle('One', { create: true });
  const row = { ...blankRow(), id: 'r1', dialogue: 'A simple leaf.' };
  const note = (words: string) => ({ row: 'r1', words, note: 'Hm.', swap: '', lesson: '', path: '' });
  await addScreening(dir, [note('simple'), note('leaf')], 'Ana');
  await addHide(dir, 'old1', 'r1', 'Ana');
  const list = new PastLessons(() => ({ root, dir }), () => ({ title: 'One', rows: [row], threads: [], numbers: new Map([['r1', 1]]), older: false }));
  list.read();
  await vi.waitUntil(() => list.flags.length === 2);

  // A card is set aside while the next look at the folder is still going.
  await addHide(dir, 'old2', 'r1', 'Ben'); // new since the first look
  await addScreening(dir, [note('simple'), note('leaf'), note('a')], 'Ana', new Date(Date.now() + 1000));
  list.read();
  await list.hide(list.flags[0], 'Sam');
  await vi.waitUntil(() => list.flags.length === 3); // the newer answer is there
  expect((await readHides(dir)).size).toBe(3);
  await vi.waitUntil(async () => (await list.hide({ ...list.flags[0], id: 'old2', row: 'r1' }, 'Sam')) !== null && (await readHides(dir)).size === 3); // known as set aside: nothing written
});
