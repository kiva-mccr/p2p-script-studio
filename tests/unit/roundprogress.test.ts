import { describe, expect, it } from 'vitest';
import { cheer, roundProgress } from '../../src/lib/roundprogress';
import type { Thread } from '../../src/lib/comments';

const t = (when: string, extra: Partial<Thread> = {}): Thread =>
  ({ comment: { v: 1, id: when, kind: 'comment', who: 'Ana', when, text: 'x' }, replies: [], resolved: false, ...extra }) as Thread;

describe('roundProgress', () => {
  it('counts only this round: made since the send, not held, not deleted', () => {
    const since = '2026-12-10T10:00:00Z';
    const all = [t('2026-12-09T09:00:00Z'), t('2026-12-10T11:00:00Z', { resolved: true }), t('2026-12-10T12:00:00Z'),
      t('2026-12-10T13:00:00Z', { held: { who: 'Sam', when: '2026-12-10T14:00:00Z' } }), t('2026-12-10T15:00:00Z', { deleted: true })];
    expect(roundProgress(all, since)).toEqual({ done: 1, of: 2 });
  });
  it('is nothing with no send yet, or no comment since', () => {
    expect(roundProgress([t('2026-12-10T11:00:00Z')], '')).toBeNull();
    expect(roundProgress([t('2026-12-09T11:00:00Z')], '2026-12-10T10:00:00Z')).toBeNull();
  });
});

describe('cheer', () => {
  it('speaks at the start, halfway, one left and the end only', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((done) => cheer({ done, of: 6 }))).toEqual(
      ['', 'Nice start.', '', 'Halfway there.', '', 'One left.', 'All resolved. Send it back for review when ready.']);
    expect(cheer({ done: 3, of: 5 })).toBe('Halfway there.');
    expect(cheer({ done: 1, of: 2 })).toBe('One left.');
  });
});
