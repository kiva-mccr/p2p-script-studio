import { describe, expect, it } from 'vitest';
import { snapPoints } from '../../src/lib/snaps';
import type { TimeBlock } from '../../src/lib/timeline';

describe('one snapping rule (step 5)', () => {
  it('rows’ edges, cut markers in sequences and collage places, a clip running on’s end, the end and the playhead; never words', () => {
    const blocks: TimeBlock[] = [
      { kind: 'row', id: 'a', start: 0, seconds: 4, take: false, collage: false, picks: ['x', 'y'], places: [], shots: [{ path: 'x', start: 0, seconds: 1.5 }, { path: 'y', start: 1.5, seconds: 2.5 }] },
      { kind: 'row', id: 'b', start: 4, seconds: 3, take: false, collage: true, picks: ['p', 'q', 'r'], shots: [], covered: { seconds: 1, path: 'v', from: 'a' },
        places: [[{ path: 'p', start: 0, seconds: 3 }], [{ path: 'q', start: 0, seconds: 2 }, { path: 'r', start: 2, seconds: 1 }]] },
    ];
    expect(snapPoints(blocks, 7, 5.5).sort((x, y) => x - y)).toEqual([0, 1.5, 4, 5, 5.5, 6, 7]);
    expect(snapPoints(blocks, 7, null)).not.toContain(5.5);
  });
});
