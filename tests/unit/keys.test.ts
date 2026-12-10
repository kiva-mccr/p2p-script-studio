import { afterEach, beforeAll, expect, test } from 'vitest';
import type { keys as Keys } from '../../src/lib/keys';

// AR-6: one keyboard. The page's window is a stand-in that keeps keys.ts's two listeners, so a press goes through
// both phases as in the browser.
const listeners: { hear: (e: KeyboardEvent) => void; capture: boolean }[] = [];
let keys: typeof Keys;
beforeAll(async () => {
  (globalThis as { window?: unknown }).window = {
    addEventListener: (_: string, hear: (e: KeyboardEvent) => void, capture?: boolean) => listeners.push({ hear, capture: !!capture }),
  };
  ({ keys } = await import('../../src/lib/keys'));
});
const offs: (() => void)[] = [];
afterEach(() => offs.splice(0).forEach((off) => off()));
const on = (...args: Parameters<typeof Keys.on>) => offs.push(keys.on(...args));

type Mods = { shift?: boolean; ctrl?: boolean; alt?: boolean; meta?: boolean };
function press(key: string, mods: Mods = {}, code = '') {
  const held: Record<string, boolean | undefined> = { Shift: mods.shift, Control: mods.ctrl, Alt: mods.alt, Meta: mods.meta };
  let stopped = false;
  const e = {
    key, code, shiftKey: !!mods.shift, ctrlKey: !!mods.ctrl, altKey: !!mods.alt, metaKey: !!mods.meta, target: null,
    getModifierState: (m: string) => !!held[m], preventDefault() {}, stopPropagation: () => (stopped = true),
  } as unknown as KeyboardEvent;
  for (const phase of [true, false]) for (const l of listeners) if (l.capture === phase && !stopped) l.hear(e);
  return e;
}

test('one listener per phase, however many layers', () => {
  on({ Escape: () => true });
  on({ 'Ctrl+s': () => true });
  expect(listeners.map((l) => l.capture).sort()).toEqual([false, true]);
});

test('Esc closes only the window on top: a layer that takes a key keeps it from the layers below', () => {
  const heard: string[] = [];
  on({ Escape: () => void heard.push('page') });
  on({ Escape: () => (heard.push('menu'), false) }); // a closed menu passes it on
  const off = keys.on({ Escape: () => (heard.push('window'), true) });
  press('Escape');
  expect(heard).toEqual(['window']);
  off();
  heard.length = 0;
  press('Escape');
  expect(heard).toEqual(['menu', 'page']);
});

test('a handler that returns nothing passes the key on, as every listener heard every key before', () => {
  const heard: string[] = [];
  on({ '*': () => void heard.push('below') });
  on({ '*': async () => void heard.push('above') });
  press('a');
  expect(heard).toEqual(['above', 'below']);
});

test('Ctrl stands for ⌘ too; other modifiers must be as written', () => {
  let saved = 0;
  on({ 'Ctrl+s': () => (saved++, true) });
  press('s', { ctrl: true });
  press('s', { meta: true });
  press('S', { ctrl: true }); // caps lock
  press('s', { ctrl: true, shift: true });
  press('s', { ctrl: true, alt: true });
  press('s');
  expect(saved).toBe(3);
});

test('a key written alone hears it with any modifier, and Space by its character', () => {
  const heard: string[] = [];
  on({ Escape: () => void heard.push('esc'), Space: () => void heard.push('space') });
  press('Escape', { shift: true });
  press(' ');
  press(' ', {}, 'Space');
  expect(heard).toEqual(['esc', 'space', 'space']);
});

test('a capture layer is heard first, and stopping the key there keeps it from the rest', () => {
  const heard: string[] = [];
  on({ Space: () => void heard.push('page') });
  on({ Space: (e) => (heard.push('clip'), e.stopPropagation(), true) }, { capture: true });
  press(' ');
  expect(heard).toEqual(['clip']);
});

test('a screen kept alive while hidden is deaf: `within` its box', () => {
  const heard: string[] = [];
  const box = { isConnected: true, shown: true, checkVisibility() { return this.shown; } };
  on({ 'Ctrl+f': () => (heard.push('write'), true) }, { within: () => box as unknown as Element });
  on({ 'Ctrl+f': () => void heard.push('review') }); // the layer added last, but it passes the key on
  press('f', { ctrl: true });
  box.shown = false;
  press('f', { ctrl: true });
  expect(heard).toEqual(['review', 'write', 'review']);
});

test('watchers see every key, even one a layer took', () => {
  const seen: string[] = [];
  offs.push(keys.watch((e) => void seen.push(e.key), { capture: true }));
  on({ Escape: () => true }, { capture: true });
  press('Escape');
  press('x');
  expect(seen).toEqual(['Escape', 'x']);
});

test('a layer taken away mid-key is not heard', () => {
  const heard: string[] = [];
  const offLow = keys.on({ x: () => void heard.push('low') });
  on({ x: () => void (heard.push('high'), offLow()) });
  press('x');
  expect(heard).toEqual(['high']);
});
