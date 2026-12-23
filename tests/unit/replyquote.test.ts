import { describe, expect, it } from 'vitest';
import { flatQuotes, linkFor, linkWords, peekAt, quoteFor, quoteFrom, rowLinkParts } from '../../src/lib/replyquote';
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

describe('pasted row words as a link in the sentence (RL-1)', () => {
  it('makes words from one line a link to their row, and several lines a quote', () => {
    expect(linkFor(' a tiny factory\n', rows, flat)).toBe('[a tiny factory](#row/a1)');
    expect(linkFor('push-in on', rows, flat)).toBe('[push-in on](#row/b2)');
    expect(linkFor('not in the script', rows, flat)).toBeNull();
    expect(linkFor('ab', rows, flat)).toBeNull();
    const two = [{ ...blankRow(), id: 'c3', dialogue: 'First line\nsecond line' }];
    expect(linkFor('First line\nsecond line', two, (t) => t)).toBe('> First line\n> second line\n> — [Row 1 · Dialogue](#row/c3)\n');
  });
  it('escapes brackets in the words and reads them back', () => {
    const odd = [{ ...blankRow(), id: 'd4', dialogue: 'See [figure 2] now' }];
    const link = linkFor('[figure 2]', odd, (t) => t)!;
    expect(link).toBe('[\\[figure 2\\]](#row/d4)');
    expect(rowLinkParts(`Look at ${link}.`)).toEqual(['Look at ', { words: '[figure 2]', row: 'd4' }, '.']);
  });
  it('cuts a line into words and links, leaving other links alone', () => {
    expect(rowLinkParts('Slow [a tiny factory](#row/a1) and [x](https://e.org)')).toEqual(['Slow ', { words: 'a tiny factory', row: 'a1' }, ' and [x](https://e.org)']);
    expect(rowLinkParts('plain')).toEqual(['plain']);
    expect(rowLinkParts('')).toEqual(['']);
    expect(linkWords('Slow [a tiny factory](#row/a1) down')).toBe('Slow a tiny factory down');
  });
  it('peeks at a row by its id, null once it is gone', () => {
    expect(peekAt(rows, 'b2', flat)).toEqual({ n: 2, cells: [{ name: 'Dialogue', words: '' }, { name: 'On screen', words: 'Slow push-in on a leaf.' }, { name: 'Images & files', words: '' }] });
    expect(peekAt(rows, 'zz', flat)).toBeNull();
  });
});

describe('a quote in one line (KP-100)', () => {
  it('drops the > marks and keeps the row as its words', () => {
    expect(flatQuotes('> the words\n> — [Row 3 · Dialogue](#row/k3f9a)\nToo vague?')).toBe('the words\n— Row 3 · Dialogue\nToo vague?');
    expect(flatQuotes('No quote > here')).toBe('No quote > here');
  });
});
