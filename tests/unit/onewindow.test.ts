import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// CR-8: one window. A box over the dimmed page is a <Window>, so its backdrop, ×, Esc and look are in one place.
test('only Window draws a window over the dimmed page', () => {
  const own = ['Window.svelte', 'Teleprompter.svelte', 'LookBig.svelte']; // the teleprompter and See it big fill the screen: no box
  const found = readdirSync('src/screens')
    .filter((f) => f.endsWith('.svelte') && /aria-modal="true"|class="backdrop"/.test(readFileSync(`src/screens/${f}`, 'utf8')))
    .sort();
  expect(found, 'a new window uses <Window> (screens/Window.md)').toEqual(own.sort());
});

// Kiva's pick 2026-12-14: a window, and a file shown big over it, are drawn at the page's top level (lib/tobody.ts)
// wherever they are opened, so one opened in the timeline's drawer is not caught under its big preview and the top bar.
test('a window and the big view are drawn at the page\'s top level, in their layer from tokens.css', () => {
  for (const f of ['Window.svelte', 'LookBig.svelte']) {
    const s = readFileSync(`src/screens/${f}`, 'utf8');
    const wrap = s.indexOf('<div class="at-top">'), moved = s.indexOf('{@attach toBody}');
    expect(wrap, f).toBeGreaterThan(-1);
    expect(moved, f).toBeGreaterThan(wrap); // the moved box sits inside its wrapper (lib/tobody.md)
  }
  expect(readFileSync('src/screens/Window.svelte', 'utf8')).toContain('z-index: var(--z-window)');
  expect(readFileSync('src/screens/LookBig.svelte', 'utf8')).toContain('z-index: var(--z-look)');
});
