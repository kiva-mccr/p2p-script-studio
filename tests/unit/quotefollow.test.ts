import { describe, expect, it } from 'vitest';
import { findQuotes, follow } from '../../src/lib/quotefollow';

const T = 'Every leaf is running a tiny factory.';
const at = findQuotes(T, ['tiny factory'])[0]!;
const words = (text: string, s: { start: number; end: number }) => text.slice(s.start, s.end);
const after = (next: string) => words(next, follow(at, T, next));

describe('a quote followed through typing (CM-4)', () => {
  it('is found in the box text, or not at all', () => {
    expect(words(T, at)).toBe('tiny factory');
    expect(findQuotes(T, ['gone', ''])).toEqual([null, null]);
  });
  it('moves with typing before it', () => {
    expect(after('Every green leaf is running a tiny factory.')).toBe('tiny factory');
    expect(after('Each leaf is running a tiny factory.')).toBe('tiny factory');
  });
  it('stays put with typing after it', () => expect(after('Every leaf is running a tiny factory. Wow.')).toBe('tiny factory'));
  it('stretches with typing inside or at its end', () => {
    expect(after('Every leaf is running a tiny sugar factory.')).toBe('tiny sugar factory');
    expect(after('Every leaf is running a tiny factory!.')).toBe('tiny factory!');
  });
  it('shrinks when part of it is deleted, and is empty when all of it is', () => {
    expect(after('Every leaf is running a factory.')).toBe('factory');
    const gone = follow(at, T, 'Every leaf is running a .');
    expect(gone.start).toBe(gone.end);
  });
  it('covers a change that runs over its start', () => expect(after('Every leaf is a mini factory.')).toBe('a mini factory'));
});
