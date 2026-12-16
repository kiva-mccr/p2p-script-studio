// Write and Review take turns (RF-1, lib/turns.md).
import { describe, expect, it } from 'vitest';
import { closedTab, duringReview } from '../../src/lib/turns';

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

describe('duringReview (RF-1b)', () => {
  const text = (status: string, words = 'Hello.') => `---\ntitle: T\nstatus: ${status}\n---\n\n## 1 <!-- id: a -->\nDialogue:\n${words}\n`;
  it('is an edit whose text before and after is in review', () => {
    expect(duringReview({ kind: 'edit', text: text('in review', 'Hi.') }, { text: text('in review') })).toBe(true);
  });
  it('not the send itself, a draft, a review entry, the first version, or a status line in the script body', () => {
    expect(duringReview({ kind: 'edit', text: text('in review') }, { text: text('draft') })).toBe(false);
    expect(duringReview({ kind: 'review', text: text('in review') }, { text: text('in review') })).toBe(false);
    expect(duringReview({ kind: 'edit', text: text('in review') }, undefined)).toBe(false);
    expect(duringReview({ kind: 'edit', text: text('draft', 'status: in review') }, { text: text('draft', 'status: in review') })).toBe(false);
  });
});
