import { describe, expect, it } from 'vitest';
import { frameMoment, frameName } from '../../src/lib/framegrab';

describe('a frame of the preview, named by its moment (DR-2)', () => {
  it('names the row and the seconds into it, to a tenth', () => {
    expect(frameName(3, 2.44)).toBe('frame 2.4 s into row 3.png');
    expect(frameName(12, 0)).toBe('frame 0 s into row 12.png');
    expect(frameName(1, -0.01)).toBe('frame 0 s into row 1.png');
  });
  it('reads the moment back, also from a second file of the name in one comment', () => {
    expect(frameMoment(frameName(3, 2.44))).toBe(2.4);
    expect(frameMoment('frame 15 s into row 3 2.png')).toBe(15);
    expect(frameMoment('Frame 0 s into row 1.PNG')).toBe(0);
  });
  it('is no moment for any other file', () => {
    for (const name of ['leaf.png', 'frame.png', 'frame 2.4 s into row 3 sketch.png', 'my frame 2 s into row 3.png', 'frame 2.4 s into row 3.jpg', 'frame x s into row 3.png']) expect(frameMoment(name)).toBeNull();
  });
});
