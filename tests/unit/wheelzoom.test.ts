import { expect, test } from 'vitest';
import { PASS, STEP, wheelDoes } from '../../src/lib/wheelzoom';

// AR-7d: what a wheel over the timeline's tracks does.
const up = { deltaX: 0, deltaY: -100, shiftKey: false };
const down = { ...up, deltaY: 100 };

test('a plain wheel zooms, up in and down out, at most one step per STEP', () => {
  expect(wheelDoes(up, 10_000, -Infinity, -Infinity)).toBe('in');
  expect(wheelDoes(down, 10_000, -Infinity, -Infinity)).toBe('out');
  expect(wheelDoes(up, 10_000, -Infinity, 10_000 - STEP + 1)).toBe('wait');
  expect(wheelDoes(up, 10_000, -Infinity, 10_000 - STEP)).toBe('in');
});

test('Shift, a sideways swipe or no turn scroll the tracks; a wheel just used on the page carries on', () => {
  expect(wheelDoes({ ...up, shiftKey: true }, 10_000, -Infinity, -Infinity)).toBe('scroll');
  expect(wheelDoes({ deltaX: 80, deltaY: 10, shiftKey: false }, 10_000, -Infinity, -Infinity)).toBe('scroll');
  expect(wheelDoes({ deltaX: 0, deltaY: 0, shiftKey: false }, 10_000, -Infinity, -Infinity)).toBe('scroll');
  expect(wheelDoes(up, 10_000, 10_000 - PASS + 1, -Infinity)).toBe('page');
  expect(wheelDoes(up, 10_000, 10_000 - PASS, -Infinity)).toBe('in');
});
