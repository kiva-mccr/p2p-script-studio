import { describe, expect, it } from 'vitest';
import { linePath, markFrom, PEN, RING } from '../../src/lib/drawn';

describe('marks on Feedback’s picture (AP-78)', () => {
  it('a press that hardly moves is a ring, in the picture’s pixels', () => {
    expect(markFrom([[10, 10], [11, 12]], 2)).toEqual({ kind: 'ring', at: [10, 10], size: RING * 2 });
  });
  it('a drag is a line', () => {
    const m = markFrom([[0, 0], [5, 0], [40, 0]], 1);
    expect(m).toMatchObject({ kind: 'line', size: PEN });
    expect(linePath((m as { points: [number, number][] }).points, PEN)).toMatch(/^M.+Z$/);
  });
  it('nothing pressed, nothing drawn', () => {
    expect(markFrom([], 1)).toBeNull();
  });
});
