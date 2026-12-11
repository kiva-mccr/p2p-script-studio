import { beforeAll, expect, test } from 'vitest';
import type { helpers as Helpers } from '../../src/lib/helpers.svelte';

// AR-7: helpers are on until switched off; what is kept is the list switched off, and <html> gets no-<helper>.
const kept = new Map<string, string>([['helpers-off', 'one-from-a-newer-app']]);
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
