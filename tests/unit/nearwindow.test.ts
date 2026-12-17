import { describe, expect, it } from 'vitest';
import { NearWindow } from '../../src/lib/nearwindow.svelte';
import { writeRows } from '../../src/lib/rowwindow.svelte';

// The one window behind the rows (lib/rowwindow) and the comment cards (lib/cardwindow): which are boxes at the start.
const make = () => new NearWindow({ attr: 'card', near: 1000, guess: 150, first: 2 });
const ids = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `c${from + i}`);

describe('NearWindow', () => {
  it('a short list draws everything', () => {
    const w = make();
    w.know(ids(3), 3);
    expect(ids(3).map(w.isFar)).toEqual([false, false, false]);
  });

  it('a long script opens with the 12 rows that fill the screen, the rest boxes until they come near (AR-10d)', () => {
    const rows = Array.from({ length: 240 }, (_, i) => `r${i + 1}`);
    writeRows.rowsAre(['', ...rows], true);
    expect(rows.filter((id) => !writeRows.isFar(id))).toEqual(rows.slice(0, 12));
  });

  it('nothing waits to be drawn until a box comes near (KP-54: reveal watches while some do)', () => {
    const w = make();
    w.know(ids(5), 3);
    expect(w.drawing()).toBe(false);
    w.pause(true);
    expect(w.drawing()).toBe(false);
  });

  it('a long list starts with only its first ones drawn, and a box guesses its height', () => {
    const w = make();
    w.know(ids(5), 3);
    expect(ids(5).map(w.isFar)).toEqual([false, false, true, true, true]);
    expect(w.heightOf('c4')).toBe(150);
  });

  it('draw makes a box its thing; one that comes later starts as a box, and one that left is forgotten', async () => {
    const w = make();
    w.know(ids(5), 3);
    await w.draw('c4');
    expect(w.isFar('c4')).toBe(false);
    w.know([...ids(5), 'new'], 3); // the list changed: what was drawn stays drawn
    expect(w.isFar('c4')).toBe(false);
    expect(w.isFar('new')).toBe(true);
    w.know(ids(4), 3);
    w.know([...ids(4), 'c4'], 3); // back again: as new
    expect(w.isFar('c4')).toBe(true);
  });

  it('the rows\' list: sections ("") are never boxes, draw takes a block\'s index, and a fresh list starts over', async () => {
    const w = make();
    w.are(['', 'a', 'b', '', 'c', 'd'], 3, true);
    expect(['a', 'b', 'c', 'd'].map(w.isFar)).toEqual([false, false, true, true]);
    await w.draw(4);
    expect(w.isFar('c')).toBe(false);
    w.are(['', 'a', 'b', '', 'c', 'd'], 3, false);
    expect(w.isFar('c')).toBe(false);
    w.are(['', 'a', 'b', '', 'c', 'd'], 3, true);
    expect(w.isFar('c')).toBe(true);
    w.are(['a', 'b'], 3, false);
    expect(w.isFar('b')).toBe(false);
  });
});
