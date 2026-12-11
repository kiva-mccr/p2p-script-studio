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
