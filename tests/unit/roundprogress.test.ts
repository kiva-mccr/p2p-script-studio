import { describe, expect, it } from 'vitest';
import { cheer, dealtWith, roundProgress } from '../../src/lib/roundprogress';
import type { Thread } from '../../src/lib/comments';

const t = (when: string, extra: Partial<Thread> = {}): Thread =>
  ({ comment: { v: 1, id: when, kind: 'comment', who: 'Ana', when, text: 'x' }, replies: [], resolved: false, ...extra }) as Thread;

describe('roundProgress', () => {
  it('counts only this round: made since the send, held ones too, not deleted', () => {
    const since = '2026-12-10T10:00:00Z';
    const all = [t('2026-12-09T09:00:00Z'), t('2026-12-10T11:00:00Z', { resolved: true }), t('2026-12-10T12:00:00Z'),
      t('2026-12-10T13:00:00Z', { held: { who: 'Sam', when: '2026-12-10T14:00:00Z' } }), t('2026-12-10T15:00:00Z', { deleted: true })];
    expect(roundProgress(all, since)).toEqual({ done: 1, held: 1, of: 3 });
  });
  it('counts a hold once: resolved wins, and taking it off hold makes it open again', () => {
    const since = '2026-12-10T10:00:00Z';
    const hold = { who: 'Sam', when: '2026-12-10T14:00:00Z' };
    expect(roundProgress([t('2026-12-10T11:00:00Z', { held: hold }), t('2026-12-10T12:00:00Z', { resolved: true, held: hold })], since))
      .toEqual({ done: 1, held: 1, of: 2 });
    expect(roundProgress([t('2026-12-10T11:00:00Z'), t('2026-12-10T12:00:00Z', { resolved: true })], since)).toEqual({ done: 1, held: 0, of: 2 });
  });
  it('is nothing with no send yet, or no comment since', () => {
    expect(roundProgress([t('2026-12-10T11:00:00Z')], '')).toBeNull();
    expect(roundProgress([t('2026-12-09T11:00:00Z')], '2026-12-10T10:00:00Z')).toBeNull();
  });
});

describe('cheer', () => {
  it('speaks at the start, halfway, one left and the end only', () => {
    expect([0, 1, 2, 3, 4, 5, 6].map((done) => cheer({ done, held: 0, of: 6 }))).toEqual(
      ['', 'Nice start.', '', 'Halfway there.', '', 'One left.', 'All resolved. Send it back for review when ready.']);
    expect(cheer({ done: 3, held: 0, of: 5 })).toBe('Halfway there.');
    expect(cheer({ done: 1, held: 0, of: 2 })).toBe('One left.');
  });
  it('a round with only holds left is done: "All dealt with"; a hold counts toward one left', () => {
    expect(dealtWith({ done: 67, held: 3, of: 70 })).toBe(true);
    expect(dealtWith({ done: 64, held: 3, of: 70 })).toBe(false);
    expect(cheer({ done: 67, held: 3, of: 70 })).toBe('All dealt with. Send it back for review when ready.');
    expect(cheer({ done: 66, held: 3, of: 70 })).toBe('One left.');
  });
});
