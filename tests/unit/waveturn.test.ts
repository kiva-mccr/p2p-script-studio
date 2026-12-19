import { expect, test } from 'vitest';
import { waveTurn } from '../../src/lib/waveturn';

test('two waveforms are worked out at once, the third waits for a turn, and freeing twice frees one turn', async () => {
  const first = await waveTurn();
  const second = await waveTurn();
  let third = false;
  const waiting = waveTurn().then((free) => { third = true; return free; });
  await Promise.resolve();
  expect(third).toBe(false);
  first();
  first();
  const free = await waiting;
  expect(third).toBe(true);
  let fourth = false;
  void waveTurn().then(() => (fourth = true));
  await Promise.resolve();
  expect(fourth).toBe(false); // freeing `first` twice gave only one turn back
  second();
  await Promise.resolve();
  await Promise.resolve();
  expect(fourth).toBe(true);
  free();
});
