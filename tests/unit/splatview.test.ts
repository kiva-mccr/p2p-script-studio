import { describe, expect, it } from 'vitest';
import { dragged, eye, firstView, MOVES, readView, viewBetween, viewText, wrap, zoomed } from '../../src/lib/splatview';
import { inSlot, readEdit, withEdit } from '../../src/lib/clipedit';
import { fileKind, isSplat } from '../../src/lib/filekinds';

// GS-1: a Gaussian splat's view, kept in its edit on the Files line.
describe('a splat view', () => {
  it('is written and read back the same', () => {
    const v = { turn: 34, tilt: 18, away: 5.2, at: [0, 1, 0] as [number, number, number] };
    expect(viewText(v)).toBe('turn 34° tilt 18° away 5.2 at 0 1 0');
    expect(readView(viewText(v))).toEqual(v);
    expect(readView('turn 34 tilt 18 away 5.2 at 0 1 0')).toEqual(v); // the ° may be left out by hand
  });

  it('is tidied: the turn wrapped, the tilt kept off the poles, numbers rounded', () => {
    expect(viewText({ turn: -190, tilt: 120, away: 3.14159, at: [0.00012, -0.5, 2] })).toBe('turn 170° tilt 89° away 3.142 at 0 -0.5 2');
    expect(wrap(-180)).toBe(180);
    expect(wrap(540)).toBe(180);
  });

  it('refuses words that are not a view', () => {
    expect(readView('turn 34° tilt 18°')).toBeNull();
    expect(readView('turn 34° tilt 18° away 0 at 0 0 0')).toBeNull(); // no distance
    expect(readView('turn x tilt 18° away 2 at 0 0 0')).toBeNull();
  });

  it('puts the camera round the point it looks at', () => {
    const at: [number, number, number] = [1, 2, 3];
    const front = eye({ turn: 0, tilt: 0, away: 2, at });
    expect(front.map((n) => Math.round(n * 1000) / 1000)).toEqual([1, 2, 5]);
    const side = eye({ turn: 90, tilt: 0, away: 2, at });
    expect(side.map((n) => Math.round(n * 1000) / 1000)).toEqual([3, 2, 3]);
    const over = eye({ turn: 0, tilt: 89, away: 2, at });
    expect(over[1]).toBeGreaterThan(3.99);
  });

  it('opens from the front, a little above, far enough to see it all', () => {
    const v = firstView([0, 1, 0], 2);
    expect(v.turn).toBe(0);
    expect(v.tilt).toBe(15);
    expect(v.away).toBeGreaterThan(4);
    expect(v.at).toEqual([0, 1, 0]);
  });

  it('turns half way round across the stage\'s height, and comes a tenth nearer a step', () => {
    const v = { turn: 0, tilt: 0, away: 10, at: [0, 0, 0] as [number, number, number] };
    expect(dragged(v, -500, 0, 500).turn).toBe(180);
    expect(dragged(v, 0, 250, 500).tilt).toBe(89);
    expect(zoomed(v, 1).away).toBe(9);
    expect(zoomed(v, -1).away).toBeCloseTo(11.111, 3);
  });
});

describe('a splat on its Files line', () => {
  it('is a splat by its name', () => {
    for (const name of ['a.spz', 'a.sog', 'a.PLY', 'a.splat', 'a.ksplat']) expect(isSplat(name)).toBe(true);
    expect(fileKind('a.mp4')).toBe('video');
  });

  it('keeps its view in its edit, before a credit and the timeline mark', () => {
    const line = withEdit('assets/volcano.spz [@lab] (timeline)', { speed: 1, muted: false, reversed: false, view: { turn: -34, tilt: 18, away: 5.2, at: [0, 1, 0] } });
    expect(line).toBe('assets/volcano.spz (edit: view turn -34° tilt 18° away 5.2 at 0 1 0) [@lab] (timeline)');
    expect(readEdit(line)?.view).toEqual({ turn: -34, tilt: 18, away: 5.2, at: [0, 1, 0] });
    expect(withEdit(line, { speed: 1, muted: false, reversed: false })).toBe('assets/volcano.spz [@lab] (timeline)');
  });
});

describe('a camera move (GS-2)', () => {
  const start = { turn: 170, tilt: 0, away: 8, at: [0, 0, 0] as [number, number, number] };
  const end = { turn: -170, tilt: 40, away: 2, at: [0, 2, 0] as [number, number, number] };

  it('glides from the start to the end, eased, the turn the short way round', () => {
    expect(viewBetween(start, end, 0)).toEqual(start);
    const last = viewBetween(start, end, 1);
    expect(viewText(last)).toBe(viewText(end));
    const half = viewBetween(start, end, 0.5);
    expect(half.turn).toBeCloseTo(180, 5); // through 180°, not back through 0°
    expect(half.tilt).toBeCloseTo(20, 5);
    expect(half.away).toBeCloseTo(4, 5); // halfway by ratio: 8 → 4 → 2
    expect(viewBetween(start, end, 0.1).tilt).toBeLessThan(4); // eased in: slow at first
  });

  it('is kept after the view, only with one, and given its turn\'s seconds', () => {
    const line = withEdit('assets/v.spz', { speed: 1, muted: false, reversed: false, view: start, end });
    expect(line).toBe('assets/v.spz (edit: view turn 170° tilt 0° away 8 at 0 0 0, moving to turn -170° tilt 40° away 2 at 0 2 0)');
    const e = readEdit(line)!;
    expect(e.end).toEqual(end);
    expect(inSlot(e, 6)?.slot).toBe(6);
    expect(withEdit('assets/v.spz', { speed: 1, muted: false, reversed: false, end })).toBe('assets/v.spz'); // an end alone is no move
  });

  it('has the ready-made moves', () => {
    expect(MOVES['Turn around it'](start).turn).toBe(-100);
    expect(MOVES['Push in'](start).away).toBe(4.4);
    expect(MOVES['Rise over it'](start).tilt).toBe(40);
  });
});
