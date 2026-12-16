// Write and Review take turns (RF-1, lib/turns.md).
import { describe, expect, it } from 'vitest';
import { closedTab } from '../../src/lib/turns';

describe('closedTab (RF-1)', () => {
  it('closes Write in review and Review in a draft', () => {
    expect(closedTab('in review', false)).toBe('write');
    expect(closedTab('draft', false)).toBe('review');
  });
  it('closes neither once approved or published, nor in the example', () => {
    expect(closedTab('approved', false)).toBe('');
    expect(closedTab('published', false)).toBe('');
    expect(closedTab('in review', true)).toBe('');
    expect(closedTab('draft', true)).toBe('');
  });
});
