import { describe, expect, it } from 'vitest';
import { FROZEN, STALE, tracer, type Show } from '../../src/lib/pictures';

// A picture of one grey all over (RGBA cells, as the stage reads them).
const grey = (v: number) => new Uint8Array(16 * 9 * 4).map((_, i) => (i % 4 === 3 ? 255 : v));
const VIDEO: Show = { kind: 'video', moving: true, speed: 2 };
const PHOTO: Show = { kind: 'photo', moving: false };

function traced() {
  const got: { name: string; ms: number; data: Record<string, unknown> }[] = [];
  const t = tracer((name, ms, data) => got.push({ name, ms, data }));
  return { t, got, named: (name: string) => got.filter((r) => r.name === name) };
}

describe('picture sensors: the tracer', () => {
  it('says nothing of a video whose picture keeps changing, but gives its pace each second', () => {
    const { t, got, named } = traced();
    t.look(0, VIDEO);
    for (let i = 1; i <= 30; i++) t.sample(i * 40, grey(40 + i * 4), 0.5);
    t.look(1200, VIDEO);
    expect(named('picture: frozen')).toEqual([]);
    expect(named('picture: black')).toEqual([]);
    expect(got).toEqual([{ name: 'picture: pace', ms: 40, data: { kind: 'video', speed: 2, frames: 30, repeats: 0, cost: 0.5 } }]);
  });

  it('a moving picture that stands still is frozen for as long as it stood, its drawings repeats', () => {
    const { t, named } = traced();
    t.look(0, VIDEO);
    t.sample(40, grey(50), 0);
    for (let at = 80; at <= 600; at += 40) t.sample(at, grey(50), 0); // drawn again and again, the same
    t.sample(640, grey(90), 0);
    expect(named('picture: frozen')).toEqual([{ name: 'picture: frozen', ms: 600, data: { kind: 'video', speed: 2 } }]);
    t.look(1100, VIDEO);
    expect(named('picture: pace')[0].data).toMatchObject({ frames: 2, repeats: 14 });
    expect(named('picture: pace')[0].ms).toBe(600);
  });

  it('a video nothing draws any more is frozen until it stops moving, and a short stand is not', () => {
    const { t, named } = traced();
    t.look(0, VIDEO);
    t.sample(40, grey(50), 0);
    t.sample(40 + FROZEN - 10, grey(60), 0); // just under: no reading
    expect(named('picture: frozen')).toEqual([]);
    t.look(900, PHOTO); // it ended, or the script was paused
    expect(named('picture: frozen').map((r) => r.ms)).toEqual([900 - (30 + FROZEN)]);
  });

  it('a photo standing still is never frozen, and noise under the threshold is not a change', () => {
    const { t, got } = traced();
    t.look(0, PHOTO);
    for (let at = 0; at < 3000; at += 500) t.sample(at, grey(80 + (at % 1000 ? 1 : 0)), 0);
    t.end(3000);
    expect(got).toEqual([]);
  });

  it('a black picture is a reading for as long as it was black, by its type of content', () => {
    const { t, named } = traced();
    t.look(0, VIDEO);
    t.sample(0, grey(120), 0);
    t.sample(40, grey(11), 0); // the stage's ground and nothing over it
    t.sample(80, grey(0), 0);
    t.sample(120, grey(120), 0);
    expect(named('picture: black')).toEqual([{ name: 'picture: black', ms: 80, data: { kind: 'video', speed: 2 } }]);
    // Nothing on show: black is what there is.
    t.look(200, { kind: 'none', moving: false });
    t.sample(240, grey(0), 0);
    t.sample(400, grey(120), 0);
    expect(named('picture: black')).toHaveLength(1);
  });

  it('a cut is timed from when it was due to the pixels changing', () => {
    const { t, named } = traced();
    t.look(0, PHOTO);
    t.sample(0, grey(60), 0);
    t.cut(100);
    t.sample(110, grey(60), 0); // drawn, the old picture still
    t.sample(135, grey(200), 0);
    expect(named('picture: cut')).toEqual([{ name: 'picture: cut', ms: 35, data: { kind: 'photo', stale: false } }]);
  });

  it('a cut that never changes the picture is stale after a second', () => {
    const { t, named } = traced();
    t.look(0, PHOTO);
    t.sample(0, grey(60), 0);
    t.cut(100);
    t.sample(120, grey(60), 0);
    t.look(100 + STALE - 1, PHOTO);
    expect(named('picture: cut')).toEqual([]);
    t.look(100 + STALE + 20, PHOTO);
    expect(named('picture: cut')).toEqual([{ name: 'picture: cut', ms: STALE + 20, data: { kind: 'photo', stale: true } }]);
    t.sample(1500, grey(200), 0); // too late to count again
    expect(named('picture: cut')).toHaveLength(1);
  });
});
