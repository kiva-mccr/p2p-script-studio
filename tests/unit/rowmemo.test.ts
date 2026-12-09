import { describe, expect, it } from 'vitest';
import { perRow } from '../../src/lib/rowmemo';

describe('a result kept with its row', () => {
  it('is made once while what it was made from is the same, and again when that changes', () => {
    let made = 0;
    const words = perRow((row: { text: string }, by: number) => (made++, row.text.split(' ').length * by), (row, by) => [row.text, by]);
    const a = { text: 'one two three' }, b = { text: 'one' };
    expect([words(a, 1), words(b, 1), words(a, 1), words(b, 1)]).toEqual([3, 1, 3, 1]);
    expect(made).toBe(2);
    a.text = 'one two';
    expect([words(a, 1), words(b, 1)]).toEqual([2, 1]);
    expect(made).toBe(3); // only the row that changed
    expect(words(b, 2)).toBe(2); // something else it was made from changed
    expect(made).toBe(4);
  });

  it('tells a list replaced from the same list, and nothing from zero', () => {
    let made = 0;
    const count = perRow((row: { files: string[] }) => (made++, row.files.length), (row) => [row.files.join('\n')]);
    const row = { files: ['a.png'] };
    count(row);
    row.files.push('b.png'); // changed in place
    expect(count(row)).toBe(2);
    row.files = ['a.png', 'b.png']; // replaced by the same
    expect(count(row)).toBe(2);
    expect(made).toBe(2);
    const odd = perRow((_: object, v: unknown) => (made++, v), (_, v) => [v]);
    const o = {};
    expect([odd(o, NaN), odd(o, NaN), odd(o, 0), odd(o, undefined)]).toEqual([NaN, NaN, 0, undefined]);
    expect(made).toBe(5);
  });
});
