import { beforeAll, expect, test } from 'vitest';
import type { Docks as DocksClass } from '../../src/lib/docks.svelte';
import type { Folds as FoldsClass } from '../../src/lib/folds.svelte';

// DK-1: the side panels as tabs that dock left or right, and the columns Write folds beside an open side.
const kept = new Map<string, string>([['planning-open', '1'], ['side-tab', 'wiki'], ['side-left', 'wiki,planning,gone']]);
let Docks: typeof DocksClass, Folds: typeof FoldsClass;
beforeAll(async () => {
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } });
  ({ Docks } = await import('../../src/lib/docks.svelte'));
  ({ Folds } = await import('../../src/lib/folds.svelte'));
});

test('what was kept comes back: the sides, the right one open as before docking came, in the one order', () => {
  const docks = new Docks();
  docks.have = ['planning', 'comments', 'wiki'];
  expect(docks.tabs('left')).toEqual(['planning', 'wiki']); // never the order kept or dropped in
  expect(docks.tabs('right')).toEqual(['comments']);
  expect(docks.open).toEqual({ left: false, right: true });
  expect(docks.showing('right')).toBe('comments'); // its kept tab, the wiki, is on the other side now
  expect(docks.showing('left')).toBe('planning');
});

test('a tab moved is shown on its new side, in order; a side with no tab shows nothing and takes no room', () => {
  kept.clear();
  const docks = new Docks();
  docks.have = ['planning', 'comments', 'wiki'];
  expect(docks.tabs('right')).toEqual(['planning', 'comments', 'wiki']);
  expect([docks.showing('left'), docks.taken('left'), docks.taken('right')]).toEqual([null, 0, 34]);
  docks.move('wiki', 'left');
  docks.move('planning', 'left');
  expect(docks.tabs('left')).toEqual(['planning', 'wiki']);
  expect([docks.showing('left'), docks.open.left, docks.taken('left')]).toEqual(['planning', true, 380]);
  expect(kept.get('side-left')).toBe('planning,wiki');
  // KP-111: one panel open already leaves the script less room (the other side folded to its edge takes 34 px).
  expect(docks.room(1024)).toBe(1024 - 380 - 34 - 32);
  docks.show('comments');
  expect(docks.room(1366)).toBe(1366 - 2 * 380 - 32);
  expect(kept.get('planning-open')).toBe('1');

  // Review has only Planning: the right side is empty there and takes no room.
  docks.have = ['planning'];
  expect([docks.tabs('right'), docks.room(1024)]).toEqual([[], 1024 - 380 - 32]);
  // A published script has no Planning: the left side shows its Wiki.
  docks.have = ['comments', 'wiki'];
  expect(docks.showing('left')).toBe('wiki');

  docks.have = ['planning', 'comments', 'wiki'];
  docks.grow('left');
  expect(kept.get('side-wide')).toBe('left');
  docks.fold('left');
  expect([docks.open.left, docks.wide.left, kept.get('side-wide')]).toEqual([false, false, '']);
  docks.fold('right');
  expect(docks.room(1024)).toBeNull(); // no panel open: nothing is squeezed
  docks.show('comments');
  docks.move('planning', 'right');
  docks.move('wiki', 'right');
  expect([docks.tabs('left'), docks.tabs('right')]).toEqual([[], ['planning', 'comments', 'wiki']]);
});

test('a moved tab takes on the state of the side it lands on (DK-2)', () => {
  kept.clear();
  const docks = new Docks();
  docks.have = ['planning', 'comments', 'wiki'];
  docks.move('comments', 'left'); // nothing there yet: it opens
  docks.show('planning');
  docks.fold('left');
  // An open panel's tab dropped on the folded side: it joins the edge, and that side stays folded.
  docks.move('planning', 'left');
  expect([docks.tabs('left'), docks.open.left, docks.open.right]).toEqual([['planning', 'comments'], false, true]);
  expect(kept.get('side-left')).toBe('planning,comments');
  // And the other way: a folded tab dropped on the open side is shown there.
  docks.move('comments', 'right');
  expect([docks.tabs('right'), docks.open.right, docks.showing('right'), docks.open.left]).toEqual([['comments', 'wiki'], true, 'comments', false]);
  // Put down on its own folded side, nothing opens.
  docks.move('planning', 'left');
  expect(docks.open.left).toBe(false);
});

test("the tour's step puts a side back as it was", () => {
  kept.clear();
  const docks = new Docks();
  docks.have = ['planning', 'comments', 'wiki'];
  const was = docks.snap(docks.side('wiki'));
  docks.show('wiki');
  expect([docks.open.right, docks.showing('right'), docks.last]).toEqual([true, 'wiki', 'wiki']);
  docks.put(was);
  expect([docks.open.right, docks.showing('right')]).toEqual([false, 'planning']);
});

test('squeezed, columns fold for now in order, never the last one open, and nothing is kept', () => {
  kept.clear();
  const folds = new Folds('write-folded');
  folds.squeeze(900);
  expect([[...folds.folded], folds.least]).toEqual([[], 860]);
  folds.squeeze(700);
  expect([[...folds.folded], folds.least]).toEqual([['files'], 620]);
  folds.squeeze(472);
  expect([[...folds.folded], folds.least]).toEqual([['files', 'screen'], 400]);
  expect(folds.shut).toBe(2);
  // Opened by hand it stays open while squeezed, and the table asks for its room again.
  folds.open('screen');
  expect([[...folds.folded], folds.least]).toEqual([['files'], 620]);
  expect(kept.get('write-folded')).toBeUndefined();
  // Room again: all open, and the next squeeze starts afresh.
  folds.squeeze(null);
  expect([...folds.folded]).toEqual([]);
  folds.squeeze(600);
  expect([...folds.folded]).toEqual(['files', 'screen']);

  // The person's own folds stay theirs: with Dialogue and On screen folded away, Images & files is the last one open.
  folds.squeeze(null);
  folds.toggle('dialogue');
  folds.toggle('screen');
  folds.squeeze(472);
  expect([...folds.folded].sort()).toEqual(['dialogue', 'screen']); // no Speaker column since UI-4
  expect(kept.get('write-folded')).toBe('dialogue,screen');
});
