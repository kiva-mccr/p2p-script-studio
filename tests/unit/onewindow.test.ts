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
