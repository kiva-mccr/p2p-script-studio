import { expect, test } from 'vitest';
import { tidy } from '../../src/lib/acts';

// AR-7b: a thing's list as written, and as the menu shows it.
test('left-out actions go, and no line is first, last or twice running', () => {
  const run = () => {};
  const a = { name: 'Play from here', run };
  const b = { name: 'Delete row', run, danger: true };
  expect(tidy([false, '-', a, '-', undefined, null, '-', b, '-'])).toEqual([a, '-', b]);
  expect(tidy([false, '-', null])).toEqual([]);
});
