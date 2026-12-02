import { describe, expect, it } from 'vitest';
import { typesText } from '../../src/lib/selecting';

const key = (key: string, mods: Partial<KeyboardEvent> = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, isComposing: false, ...mods }) as KeyboardEvent;

describe('typesText (RV-31)', () => {
  it('counts letters, digits and signs, with or without Shift', () => {
    for (const k of ['a', 'Z', '7', '?', 'é']) expect(typesText(key(k))).toBe(true);
    expect(typesText(key('A', { shiftKey: true }))).toBe(true);
  });
  it('leaves out Space, named keys and shortcuts', () => {
    for (const k of [' ', 'Enter', 'Escape', 'ArrowLeft', 'Shift', 'Tab']) expect(typesText(key(k))).toBe(false);
    expect(typesText(key('c', { ctrlKey: true }))).toBe(false);
    expect(typesText(key('c', { metaKey: true }))).toBe(false);
    expect(typesText(key('n', { altKey: true }))).toBe(false);
  });
});
