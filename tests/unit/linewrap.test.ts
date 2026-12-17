import { describe, expect, it } from 'vitest';
import { lineStarts } from '../../src/lib/linewrap';

describe('lineStarts (AS-31c: ↳ at the start of each wrapped line)', () => {
  it('gives nothing for one line, also with boxes of other heights', () => {
    expect(lineStarts([])).toEqual([]);
    expect(lineStarts([0, 0, 2, 1])).toEqual([]);
  });
  it('gives the top of every line after the first', () => {
    expect(lineStarts([0, 0, 60, 60, 120])).toEqual([60, 120]);
  });
  it('a box of its own line taller than the others starts one line only', () => {
    expect(lineStarts([0, 60, 61, 130])).toEqual([60, 130]);
  });
});
