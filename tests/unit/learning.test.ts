import { expect, test } from 'vitest';
import { dayOf, faded, learnt, opened, used, UNUSED, USES } from '../../src/lib/learning';

// HP-6: Learning mode's sums, with the user's numbers: a sign fades after 3 uses and returns after two months unused.
test('the numbers are the ones the user picked', () => {
  expect([USES, UNUSED]).toEqual([3, 60]);
  expect(dayOf(Date.UTC(1970, 0, 3, 5))).toBe(2);
});

test('nothing kept, or something unreadable, is a fresh start', () => {
  expect(learnt('')).toEqual({ uses: {} });
  expect(learnt('not json')).toEqual({ uses: {} });
  expect(learnt('null')).toEqual({ uses: {} });
  expect(learnt('{"first":5,"last":9}')).toEqual({ first: 5, last: 9, uses: {} });
});

test('a sign fades at the third use of its gesture, and only that one', () => {
  let now = opened(learnt(''), 100);
  expect(now).toEqual({ first: 100, last: 100, uses: {} });
  now = used(now, 'dots', 100)!;
  now = used(now, 'dots', 100)!;
  now = used(now, 'grip', 100)!;
  expect(faded(now)).toEqual([]);
  now = used(now, 'dots', 101)!;
  expect(now.uses).toEqual({ dots: [3, 101], grip: [1, 100] });
  expect(faded(now)).toEqual(['dots']);
});

test('a known gesture used again the same day leaves nothing to keep; on a later day its day moves on', () => {
  const now: ReturnType<typeof learnt> = { first: 1, last: 100, uses: { dots: [3, 100] } };
  expect(used(now, 'dots', 100)).toBeNull();
  expect(used(now, 'dots', 130)!.uses.dots).toEqual([3, 130]);
});

test('an open keeps the first day; a gesture unused for two months is forgotten, so its sign returns and needs three uses again', () => {
  const was: ReturnType<typeof learnt> = { first: 1, last: 100, uses: { dots: [3, 100], grip: [3, 141] } };
  expect(faded(opened(was, 159))).toEqual(['dots', 'grip']);
  const back = opened(was, 160);
  expect(back).toEqual({ first: 1, last: 160, uses: { grip: [3, 141] } });
  expect(faded(back)).toEqual(['grip']);
  expect(faded(used(back, 'dots', 160)!)).toEqual(['grip']);
});
