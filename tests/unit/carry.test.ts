import { expect, test } from 'vitest';
import { Carry, takenOff, usedToo } from '../../src/lib/carry';

// AR-7c (lib/carry.md): what carrying does to a list and to a row's Files lines.
function list(start: string[]) {
  const state = { now: start, puts: 0 };
  const carry = new Carry<string>(() => state.now, (next) => ((state.now = next), state.puts++), (s) => s);
  return { state, carry };
}

test('a carried thing takes the place of what it is over, and put down it stays', () => {
  const { state, carry } = list(['a', 'b', 'c', 'd']);
  carry.begin();
  carry.over('a', 'b');
  carry.over('a', 'c');
  expect(state.now).toEqual(['b', 'c', 'a', 'd']);
  expect(carry.end(true)).toBe(true);
  expect(state.now).toEqual(['b', 'c', 'a', 'd']);
});

test('called off, it goes back to where it started, in the list as it is now', () => {
  const { state, carry } = list(['a', 'b', 'c', 'd']);
  carry.begin();
  carry.over('b', 'd');
  // Someone else's change is folded in under the carry: the list is replaced, with a new thing in it.
  state.now = ['a', 'c', 'd', 'b', 'e'];
  expect(carry.end(false)).toBe(true); // touched, so the script is told even though the order is the old one
  expect(state.now).toEqual(['a', 'b', 'c', 'd', 'e']); // b is home, and e was not lost
});

test('a carry that never moved anything changes nothing and needs no save', () => {
  const { state, carry } = list(['a', 'b']);
  carry.begin();
  carry.over('a', 'a');
  carry.over('a', 'gone');
  expect(carry.end(true)).toBe(false);
  expect(carry.end(false)).toBe(false);
  expect(state.puts).toBe(0);
});

test('a carry that never ended is forgotten when the next begins', () => {
  const { state, carry } = list(['a', 'b', 'c']);
  carry.over('a', 'c'); // its thing went away under it: no end
  carry.begin();
  carry.over('b', 'c');
  expect(carry.end(false)).toBe(true);
  expect(state.now).toEqual(['b', 'c', 'a']); // only this carry is undone: b back to where it started
});

test('a file taken off its row is that one line, never its twins', () => {
  expect(takenOff(['Rain sound', 'assets/a.png', 'Rain sound'], 2, 'Rain sound')).toEqual(['Rain sound', 'assets/a.png']);
  expect(takenOff(['assets/a.png', 'Rain sound'], 0, 'Rain sound')).toEqual(['assets/a.png']); // the lines moved meanwhile
  expect(takenOff(['assets/a.png'], 0, 'Rain sound')).toBeNull();
});

test('a file used in another row too is a file of its own there, and is never added twice', () => {
  expect(usedToo(['Rain sound'], 'assets/leaf.svg [@okafor] (timeline)')).toEqual(['Rain sound', 'assets/leaf.svg [@okafor]']);
  expect(usedToo(['assets/leaf.svg'], 'assets/leaf.svg (timeline)')).toBeNull();
});
