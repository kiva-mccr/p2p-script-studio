import { afterEach, describe, expect, it } from 'vitest';
import { knob } from '../../src/lib/knobs';

// Test knobs (lib/knobs.ts, CU-2): a number kept in this browser's storage, else the real value.
describe('knob', () => {
  const kept = new Map<string, string>();
  const storage = { getItem: (k: string) => kept.get(k) ?? null };
  afterEach(() => (kept.clear(), Reflect.deleteProperty(globalThis, 'localStorage')));

  it('reads the number kept, 0 included, else the real value', () => {
    Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
    expect(knob('save-every', 30000)).toBe(30000);
    kept.set('save-every', '1500');
    expect(knob('save-every', 30000)).toBe(1500);
    kept.set('chapter-keep', '0');
    expect(knob('chapter-keep', 5)).toBe(0);
    kept.set('undo-for', '');
    expect(knob('undo-for', 5000)).toBe(5000);
    kept.set('undo-for', 'soon');
    expect(knob('undo-for', 5000)).toBe(5000);
  });

  it('gives the real value when storage is blocked', () => {
    Object.defineProperty(globalThis, 'localStorage', { get: () => { throw new Error('blocked'); }, configurable: true });
    expect(knob('save-every', 30000)).toBe(30000);
  });
});
