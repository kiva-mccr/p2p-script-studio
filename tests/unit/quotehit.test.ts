import { describe, expect, it } from 'vitest';
import { nextOf } from '../../src/lib/quotehit';

describe('nextOf', () => {
  it('goes to the first when none of them is being read', () => {
    expect(nextOf(['a', 'b'], '')).toBe('a');
    expect(nextOf(['a', 'b'], 'x')).toBe('a');
  });
  it('goes round the comments that share the words', () => {
    expect(nextOf(['a', 'b'], 'a')).toBe('b');
    expect(nextOf(['a', 'b'], 'b')).toBe('a');
    expect(nextOf(['a'], 'a')).toBe('a');
  });
  it('gives nothing for no comments', () => {
    expect(nextOf([], '')).toBe('');
  });
});
