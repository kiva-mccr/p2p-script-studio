import { describe, expect, it } from 'vitest';
import { quoteFor, quoteFrom } from '../../src/lib/replyquote';
import { blankRow } from '../../src/lib/script';

const rows = [{ ...blankRow(), id: 'a1', dialogue: 'Every leaf is a **tiny** factory.' }, { ...blankRow(), id: 'b2', onScreen: 'Slow push-in on a leaf.' }];
const flat = (t: string) => t.replace(/\*\*/g, '');

describe('quoting the script in a reply (CM-7)', () => {
  it('quotes words found in a cell, with a link to its row and column', () => {
    expect(quoteFor('a tiny factory', rows, flat)).toBe('> a tiny factory\n> — [Row 1 · Dialogue](#row/a1)\n');
    expect(quoteFor(' push-in on\n', rows, flat)).toBe('> push-in on\n> — [Row 2 · On screen](#row/b2)\n');
  });
  it('leaves other words, and very short ones, as pasted', () => {
    expect(quoteFor('not in the script', rows, flat)).toBeNull();
    expect(quoteFor('a', rows, flat)).toBeNull();
  });
  it('reads the link line back', () => {
    expect(quoteFrom('> — [Row 2 · On screen](#row/b2)')).toEqual({ label: 'Row 2 · On screen', row: 'b2' });
    expect(quoteFrom('> just a quote')).toBeNull();
  });
});
