import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, double } from '../../src/lib/clicks';

// A click as the helper reads it: how many presses it is, and whether the page held it back.
const press = (detail: number) => {
  const e = { detail, defaultPrevented: false, preventDefault: () => void (e.defaultPrevented = true) };
  return e as unknown as MouseEvent;
};

describe('one click or two (AR-7)', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('a click acts after the wait for a second one, and is the page\'s to hold back', () => {
    const act = vi.fn();
    const e = press(1);
    click(e, act);
    expect(e.defaultPrevented).toBe(true);
    vi.advanceTimersByTime(200);
    expect(act).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(act).toHaveBeenCalledTimes(1);
  });

  it('a double-click edits and the click\'s job never runs', () => {
    const act = vi.fn();
    const edit = vi.fn();
    click(press(1), act);
    click(press(2), act);
    double(press(2), edit);
    vi.advanceTimersByTime(1000);
    expect(act).not.toHaveBeenCalled();
    expect(edit).toHaveBeenCalledTimes(1);
  });

  it('a click from the keyboard acts at once', () => {
    const act = vi.fn();
    click(press(0), act);
    expect(act).toHaveBeenCalledTimes(1);
  });

  it('a slow double-click, after the click already did its job, does nothing more', () => {
    const act = vi.fn();
    const edit = vi.fn();
    click(press(1), act);
    vi.advanceTimersByTime(400);
    expect(act).toHaveBeenCalledTimes(1);
    double(press(2), edit);
    expect(edit).not.toHaveBeenCalled();
    click(press(1), act); // a later double-click of its own edits
    click(press(2), act);
    double(press(2), edit);
    expect(edit).toHaveBeenCalledTimes(1);
  });
});
