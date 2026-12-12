import { beforeEach, describe, expect, it, vi } from 'vitest';
import { choices } from '../../src/lib/choices.svelte';
import { recall } from '../../src/lib/remember';

// AR-8b (lib/choices.svelte.md): a choice set in the Settings window reaches a reader on another screen at once, and
// is kept under the same key as before.
describe('choices', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  });

  it('keeps a choice under its own key, as `keep` does', () => {
    choices.set('prompter-mirror', '1');
    expect(recall('prompter-mirror')).toBe('1');
    expect(choices.get('prompter-mirror')).toBe('1');
    expect(choices.get('never-set')).toBe('');
  });

  it('counts every set, which is what readers follow (the screens themselves: settingslist.spec.ts)', () => {
    const before = choices.told;
    choices.set('assets-order', 'row');
    expect(choices.told).toBe(before + 1);
  });
});
