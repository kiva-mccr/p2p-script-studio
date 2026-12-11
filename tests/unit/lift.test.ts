import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { HOLD, moved, SLACK, slotTo } from '../../src/lib/lift.svelte';

// AR-7c (lib/lift.svelte.md): where a carried thing lands in its list, and the stylesheet the library is not let add.
test('a thing carried over another takes its place, and the ones between move up or down by one', () => {
  expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  expect(moved(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c']);
  const list = ['a', 'b'];
  expect(moved(list, 0, 1)).not.toBe(list); // a new list: the old one is what Esc goes back to
  expect(list).toEqual(['a', 'b']);
});

test('nothing moves onto itself or from or to a place that is not there', () => {
  expect(moved(['a', 'b'], 1, 1)).toBeNull();
  expect(moved(['a', 'b'], -1, 1)).toBeNull();
  expect(moved(['a', 'b'], 0, 2)).toBeNull();
});

test('a hold is long enough not to happen by accident and short enough to wait for (the mock-up\'s 450 ms)', () => {
  expect(HOLD).toBe(450);
  expect(SLACK).toBe(6);
});

// The policy refuses the <style> tag dnd-kit would add (lib/csp.md), so its rules are served from src/lift.css. When the
// library changes them, this fails: copy the new ones between the two marks in lift.css.
test('lift.css holds the library\'s own drag styles, word for word', () => {
  const lib = readFileSync('node_modules/@dnd-kit/dom/index.js', 'utf8');
  const names: Record<string, string> = {};
  for (const [, name, value] of lib.matchAll(/^var (ATTR_PREFIX|CSS_PREFIX|DROPPING_ATTRIBUTE|ATTRIBUTE|PLACEHOLDER_ATTRIBUTE) = [`"](.*?)[`"];$/gm)) {
    names[name] = value.replace(/\$\{(\w+)\}/g, (_, n: string) => names[n]);
  }
  const rules = /var CSS_RULES = `([\s\S]*?)`\.replace/.exec(lib)![1].replace(/\$\{(\w+)\}/g, (_, n: string) => names[n]);
  const ours = /\/\* dnd-kit:start \*\/([\s\S]*?)\/\* dnd-kit:end \*\//.exec(readFileSync('src/lift.css', 'utf8'))![1];
  const flat = (css: string) => css.replace(/\s+/g, ' ').trim();
  expect(flat(rules)).toContain('[data-dnd-dragging]');
  expect(flat(ours)).toBe(flat(rules));
  // And the library has no other stylesheet this app's plugins (AutoScroller, Feedback) would add.
  expect(lib.match(/styleInjector\.register\(/g)).toHaveLength(3); // Cursor, Feedback, PreventSelection
});

test('a file put down in a gap of its own row lands there; the gaps either side of it leave it where it is', () => {
  expect(slotTo(2, 0)).toBe(0);
  expect(slotTo(0, 3)).toBe(2);
  expect(slotTo(1, 1)).toBeNull();
  expect(slotTo(1, 2)).toBeNull();
});
