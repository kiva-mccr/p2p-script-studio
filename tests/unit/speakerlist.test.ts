import { expect, test } from 'vitest';
import { byLetter, shown } from '../../src/lib/speakerlist.svelte';

// AR-7d: a first letter picks the next speaker whose name starts with it, the narrator ('') named "Narrator".
const names = ['', 'Jo', 'Maya', 'Milo', 'dr. Ruiz'];

test('a first letter picks the next speaker with it, round again on the same letter', () => {
  expect(byLetter(names, '', 'm')).toBe('Maya');
  expect(byLetter(names, 'Maya', 'M')).toBe('Milo');
  expect(byLetter(names, 'Milo', 'm')).toBe('Maya');
  expect(byLetter(names, 'Jo', 'n')).toBe('');
  expect(byLetter(names, '', 'D')).toBe('dr. Ruiz');
  expect(byLetter(names, 'Jo', 'j')).toBe('Jo'); // the only one: stays
  expect(byLetter(names, 'Jo', 'z')).toBeNull();
  expect(byLetter(names, 'Gone', 'm')).toBe('Maya'); // a name no longer in the credits: from the top
  expect(shown('')).toBe('Narrator');
});
