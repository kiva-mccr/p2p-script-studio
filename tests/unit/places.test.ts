// Clip unification step 3 (Kiva's go 2026-12-16): a collage's ready-made layouts, places set by hand, the words for
// them on the Timeline line, the boxes every drawing uses, and layouts saved in the shared folder.
import { describe, expect, it } from 'vitest';
import { collageBoxes, layoutsFor, placeCells, placedBoxes } from '../../src/lib/collage';
import { savedLayouts, saveLayout } from '../../src/lib/layouts';
import { memFolder } from '../../src/lib/memfolder';
import { parseScript } from '../../src/lib/script';
import { layout, readChoices, writeChoices } from '../../src/lib/timeline';

describe('collage layouts (step 3)', () => {
  it('two and three places have ready-made layouts, the app’s own first for the frame’s shape; none past three', () => {
    expect(layoutsFor(2, false).map((l) => l.name)).toEqual(['Side by side', 'Top and bottom', 'Big and small', 'Two thirds, one third', 'Full and corner', 'Overlapping', 'Corners', 'Centre pair']);
    expect(layoutsFor(2, true)[0].name).toBe('Top and bottom');
    expect(layoutsFor(3, false).map((l) => l.name)).toEqual(['Three columns', 'Three rows', 'Big and two small', 'One on top, two below', 'Diagonal']);
    expect(layoutsFor(3, true)[0].name).toBe('Three rows');
    expect(layoutsFor(4, false)).toEqual([]);
    for (const n of [2, 3]) for (const l of layoutsFor(n, false)) {
      expect(l.cells).toHaveLength(n);
      for (const c of l.cells) expect(Math.max(c.x + c.w, c.y + (c.h ?? c.w))).toBeLessThanOrEqual(100.1);
    }
  });

  it('a place set by hand takes its box; the others keep the layout’s', () => {
    const cells = placeCells(2, 'big and small', [undefined, { x: 10, y: 20, w: 30 }], false);
    expect(cells[0]).toMatchObject({ x: 0, y: 0, w: 70, name: 'Big' });
    expect(cells[1]).toMatchObject({ x: 10, y: 20, w: 30, name: 'By hand' });
    expect(placeCells(4, undefined, [], false).map((c) => [c.x, c.y, c.w, c.h])).toEqual([[0, 0, 50, 50], [50, 0, 50, 50], [0, 50, 50, 50], [50, 50, 50, 50]]);
    // The app's own cells are exactly the boxes a collage was always drawn in, wide or upright.
    for (const up of [false, true]) for (const n of [2, 3, 5]) expect(placedBoxes(n, undefined, [{ x: 0, y: 0, w: 10 }], up)!.slice(1)).toEqual(collageBoxes(n, up).slice(1).map((b) => expect.objectContaining({ x: expect.closeTo(b.x, 5), y: expect.closeTo(b.y, 5), w: expect.closeTo(b.w, 5), h: expect.closeTo(b.h, 5) })));
  });

  it('a collage with no layout named and none set by hand is drawn as before; else each place in its box, frame-shaped', () => {
    expect(placedBoxes(2, undefined, [undefined, undefined], false)).toBeUndefined();
    expect(placedBoxes(2, 'corners', [], false)).toEqual([{ x: 0.02, y: 0.02, w: 0.48, h: 0.48 }, { x: 0.5, y: 0.5, w: 0.48, h: 0.48 }]);
  });
});

describe('the words for it on the Timeline line (step 3)', () => {
  it('reads and writes a layout and places set by hand; a path with a comma is quoted', () => {
    const line = 'collage big and small, same place assets/c.png, "assets/a.mp4" at 10% 20% size 30%, "assets/b, two.png" at 0% 0% size 50%';
    const c = readChoices(line);
    expect(c.collage).toBe(true);
    expect(c.layout).toBe('big and small');
    expect(c.boxes).toEqual({ 'assets/a.mp4': { x: 10, y: 20, w: 30 }, 'assets/b, two.png': { x: 0, y: 0, w: 50 } });
    expect(c.rest).toEqual([]);
    expect(writeChoices(c)).toBe(line);
    // Every place by hand, past three places: `collage by hand`.
    expect(writeChoices(readChoices('collage by hand, "a.png" at 0% 0% size 50%'))).toBe('collage by hand, "a.png" at 0% 0% size 50%');
    // Never read as a keyword: a picture named like one.
    expect(readChoices('collage, "collage of maps.png" at 0% 0% size 50%, "inset x.png" at 50% 0% size 50%').boxes).toEqual({ 'collage of maps.png': { x: 0, y: 0, w: 50 }, 'inset x.png': { x: 50, y: 0, w: 50 } });
    // Kept while the row is a sequence, for when it is a collage again.
    const seq = readChoices('collage corners, "a.png" at 0% 0% size 50%');
    seq.collage = false;
    expect(writeChoices(seq)).toBe('layout corners, "a.png" at 0% 0% size 50%');
    expect(writeChoices({ ...readChoices(writeChoices(seq)), collage: true })).toBe('collage corners, "a.png" at 0% 0% size 50%');
    expect(readChoices('collage').layout).toBeUndefined();
    // A box is kept inside the frame.
    expect(readChoices('collage, "a.png" at 90% 0% size 50%').boxes).toEqual({ 'a.png': { x: 50, y: 0, w: 50 } });
  });

  it('the timeline hands each place’s box to the preview and the exports', () => {
    const md = '# T\n\n## Row 1\nDialogue: Hello there.\nFiles:\n- assets/a.png\n- assets/b.png\n\nTimeline: collage corners, "assets/b.png" at 60% 5% size 30%\n';
    const blocks = layout(parseScript(md), () => ({ seconds: 4, take: false })).blocks;
    const b = blocks[0];
    expect(b.kind === 'row' && b.boxes).toEqual([{ x: 0.02, y: 0.02, w: 0.48, h: 0.48 }, { x: 0.6, y: 0.05, w: 0.3, h: 0.3 }]);
  });
});

describe('saved layouts in the shared folder (step 3)', () => {
  it('a save is a new file; a delete another, and Undo brings it back with the same id', async () => {
    const root = await memFolder(`layouts-${Math.random()}`);
    const cells = [{ x: 0, y: 0, w: 60, name: 'By hand' }, { x: 60, y: 10, w: 40, name: 'By hand' }];
    const kept = await saveLayout(root, { name: ' Mine ', cells }, 'Sam', false, new Date('2026-12-16T17:00:00Z'));
    expect(await savedLayouts(root)).toEqual([{ id: kept.id, name: 'Mine', cells }]);
    await saveLayout(root, kept, 'Sam', true, new Date('2026-12-16T17:01:00Z'));
    expect(await savedLayouts(root)).toEqual([]);
    await saveLayout(root, kept, 'Sam', false, new Date('2026-12-16T17:02:00Z'));
    expect((await savedLayouts(root)).map((l) => l.id)).toEqual([kept.id]);
  });
});
