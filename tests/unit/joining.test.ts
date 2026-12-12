import { describe, expect, it } from 'vitest';
import example from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { pickKey, joined, moveBase, offers, pieces, taken, toggleLit, type Picks } from '../../src/lib/joining';
import { giveIds, parseScript, rows, writeScript } from '../../src/lib/script';

const base = parseScript(example);
const ana = parseScript(example.replace('Slow push-in on a sunlit leaf.', 'Wide shot.').replace('They turn it into sugar', 'They make sugar'));
const leo = parseScript(example.replace('Slow push-in on a sunlit leaf.', 'Wide shot.'));

describe('lit dots', () => {
  it('a click lights a dot or turns a lit one off, and the last one stays lit', () => {
    expect(toggleLit([4], 2)).toEqual([4, 2]);
    expect(toggleLit([4, 2], 2)).toEqual([4]);
    expect(toggleLit([4, 2], 4)).toEqual([2]); // the base turned off: the next lit is the base
    expect(toggleLit([4], 4)).toEqual([4]);
  });
  it('the ring dropped on a dot makes it the base: the old base goes dark, the others stay', () => {
    expect(moveBase([4, 2, 7], 9)).toEqual([9, 2, 7]);
    expect(moveBase([4, 2, 7], 7)).toEqual([7, 2]);
  });
});

describe('offers', () => {
  it('lays out every different text a cell has, the base first, with who holds it', () => {
    const list = offers([base, ana, leo]);
    expect(list.filter((r) => r.differs).map((r) => r.n)).toEqual([1, 4]);
    expect(list[0].cells.onScreen).toEqual([{ text: 'Slow push-in on a sunlit leaf.', from: [0] }, { text: 'Wide shot.', from: [1, 2] }]);
    expect(list[0].cells.dialogue).toHaveLength(1);
    expect(list[3].cells.dialogue.map((o) => o.from)).toEqual([[0, 2], [1]]);
  });
  it('a version without the row offers nothing for it', () => {
    const short = parseScript(example.replace(/## 2 <!-- id: p8x2m -->[\s\S]*?(?=# Inside)/, ''));
    expect(offers([base, short])[1]).toMatchObject({ id: 'p8x2m', differs: false });
    expect(offers([short, base]).map((r) => r.id)).not.toContain('p8x2m'); // rows come from the base
  });
  it('a version holding a row id twice, given ids on load, offers each row once and the same in every version (KP-23)', () => {
    const twice = (text: string) => giveIds(parseScript(text.replace('<!-- id: t1q7c -->', '<!-- id: p8x2m -->')));
    const list = offers([twice(example), twice(example.replace('They turn it into sugar', 'They make sugar'))]);
    expect(new Set(list.map((r) => r.id)).size).toBe(list.length);
    expect(list.filter((r) => r.differs).map((r) => r.n)).toEqual([4]);
    expect(list[2].cells.dialogue).toHaveLength(1); // row 3, the copy, is the same row in both
  });
  it('mending only repeats leaves a row with no id empty, so it is still the same row in every version (KP-23)', () => {
    const noId = (text: string) => giveIds(parseScript(text.replace(' <!-- id: t1q7c -->', '')), true);
    const list = offers([noId(example), noId(example.replace('leaf to cell to chloroplast', 'cell to chloroplast'))]);
    expect(list[2]).toMatchObject({ id: '', differs: true });
  });
});

describe('pieces', () => {
  it('marks the words another version adds and drops', () => {
    expect(pieces('Plants make their own food.', 'Plants make their own food, out of light.')).toEqual([
      { text: 'Plants make their own', is: 'same' }, { text: 'food, out of light.', is: 'added' }, { text: 'food.', is: 'dropped' },
    ]);
    expect(pieces('same words', 'same words')).toEqual([{ text: 'same words', is: 'same' }]);
  });
  it('marks whole lines for a Files cell', () => {
    expect(pieces('a.png\nb.mp4', 'a.png\nc.mp3', '\n')).toEqual([{ text: 'a.png', is: 'same' }, { text: 'c.mp3', is: 'added' }, { text: 'b.mp4', is: 'dropped' }]);
  });
});

describe('taken and joined', () => {
  const list = offers([base, ana]);
  const picks: Picks = { [pickKey('k3f9a', 'onScreen')]: { text: 'Wide shot.', from: ['ana'] } };
  it('a pick counts while a version that offered it is lit, and comes back when it is lit again', () => {
    expect(taken(list, picks, ['base', 'ana'])).toEqual([{ row: 'k3f9a', n: 1, cell: 'onScreen', text: 'Wide shot.' }]);
    expect(taken(offers([base, leo]), picks, ['base', 'leo'])).toEqual([]); // the same words, but not from the dot picked
    expect(taken(offers([base]), picks, ['base'])).toEqual([]);
  });
  it('a join is the base with the taken cells, and nothing else moved', () => {
    const made = joined(base, taken(list, picks, ['base', 'ana']));
    expect(rows(made)[0].onScreen).toBe('Wide shot.');
    expect(writeScript(made)).toBe(example.replace('Slow push-in on a sunlit leaf.', 'Wide shot.'));
    expect(rows(base)[0].onScreen).toBe('Slow push-in on a sunlit leaf.'); // the base is not changed
  });
  it('a Files cell is taken whole', () => {
    const other = structuredClone(base);
    rows(other)[0].files = ['assets/new.png', 'assets/other.png'];
    const l = offers([base, other]);
    const p: Picks = { [pickKey('k3f9a', 'files')]: { text: l[0].cells.files[1].text, from: ['o'] } };
    expect(rows(joined(base, taken(l, p, ['b', 'o'])))[0].files).toEqual(['assets/new.png', 'assets/other.png']);
  });
});
