import { beforeAll, expect, test } from 'vitest';
import type { helpers as Helpers } from '../../src/lib/helpers.svelte';

// AR-7: helpers are on until switched off; what is kept is the list switched off, and <html> gets no-<helper>.
const today = Math.floor(Date.now() / 864e5);
// HP-6: this person has joined versions three times, the last time today, and carried a file three times, long ago.
const kept = new Map<string, string>([['helpers-off', 'one-from-a-newer-app'],
  ['learning', JSON.stringify({ first: today - 200, last: today - 1, uses: { join: [3, today], 'drop-cells': [3, today - 61], 'wheel-zoom': [2, today] } })]]);
const classes = new Set<string>();
let helpers: typeof Helpers;
beforeAll(async () => {
  Object.assign(globalThis, {
    localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) },
    document: { documentElement: { classList: { toggle: (c: string, on: boolean) => (on ? classes.add(c) : classes.delete(c)) } } },
  });
  ({ helpers } = await import('../../src/lib/helpers.svelte'));
});

test('a helper is on until switched off, and a name this copy of the app does not know is carried along', () => {
  expect(helpers.on('pencils')).toBe(true);
  helpers.set('pencils', false);
  expect(helpers.on('pencils')).toBe(false);
  expect(kept.get('helpers-off')).toBe('one-from-a-newer-app pencils');
  expect(classes.has('no-pencils')).toBe(true);
  helpers.set('pencils', true);
  expect(helpers.on('pencils')).toBe(true);
  expect(kept.get('helpers-off')).toBe('one-from-a-newer-app');
  expect(classes.has('no-pencils')).toBe(false);
});

test('each helper has its own class: the file grip (AR-7c) is switched off without touching the pencils', () => {
  helpers.set('grip', false);
  expect(classes.has('no-grip')).toBe(true);
  expect(classes.has('no-pencils')).toBe(false);
  helpers.set('grip', true);
  expect(classes.has('no-grip')).toBe(false);
});

// HP-5: the speaker's ▾ starts off; for such a helper the ones switched on are kept, apart from the ones switched off.
test('a helper that starts off is off until switched on, kept in its own list', () => {
  expect(helpers.on('speaker-list')).toBe(false);
  expect(classes.has('no-speaker-list')).toBe(true);
  helpers.set('speaker-list', true);
  expect(helpers.on('speaker-list')).toBe(true);
  expect(kept.get('helpers-on')).toBe('speaker-list');
  expect(kept.get('helpers-off')).toBe('one-from-a-newer-app');
  expect(classes.has('no-speaker-list')).toBe(false);
  helpers.set('speaker-list', false);
  expect(helpers.on('speaker-list')).toBe(false);
  expect(kept.get('helpers-on')).toBe('');
});

// HP-6: Learning mode fades the sign of a helper whose gesture was known when the app opened; the switch stays as set.
test('Learning mode fades a known helper\'s sign, leaves its switch alone, and gives it back when switched off', () => {
  expect(helpers.switched('join')).toBe(true);
  expect(helpers.faded('join')).toBe(true);
  expect(helpers.on('join')).toBe(false);
  expect(classes.has('no-join')).toBe(true);
  helpers.set('learning', false);
  expect(helpers.faded('join')).toBe(false);
  expect(helpers.on('join')).toBe(true);
  expect(classes.has('no-join')).toBe(false);
  helpers.set('learning', true);
  expect(helpers.on('join')).toBe(false);
});

test('the open is noted and a gesture unused for two months forgotten; a use is counted, and fades nothing until the next open', () => {
  expect(helpers.on('drop-cells')).toBe(true);
  expect(JSON.parse(kept.get('learning')!)).toEqual({ first: today - 200, last: today, uses: { join: [3, today], 'wheel-zoom': [2, today] } });
  helpers.used('wheel-zoom');
  expect(JSON.parse(kept.get('learning')!).uses['wheel-zoom']).toEqual([3, today]);
  expect(helpers.on('wheel-zoom')).toBe(true);
});
