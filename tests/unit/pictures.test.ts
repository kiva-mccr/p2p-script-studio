import { describe, expect, it } from 'vitest';
import { budget, FROZEN, SELDOM, STALE, tracer, type Show } from '../../src/lib/pictures';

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
    expect(got.filter((r) => r.name !== 'picture: stand')).toEqual([{ name: 'picture: pace', ms: 40, data: { kind: 'video', speed: 2, frames: 30, repeats: 0, faint: 0, unread: 0, cost: 0.5, lag: 0 } }]);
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

  it('quiet footage, its changes under the threshold, is not frozen: only the very same picture is', () => {
    const { t, named } = traced();
    t.look(0, VIDEO);
    for (let i = 0; i <= 20; i++) t.sample(i * 40, grey(80 + (i % 2)), 0);
    t.look(1100, VIDEO);
    expect(named('picture: frozen')).toEqual([]);
    expect(named('picture: pace')[0].data).toMatchObject({ frames: 1, faint: 20, repeats: 0 });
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

  it('PB-18: a video set going by Play stands from then until its first new picture', () => {
    const { t, named } = traced();
    t.look(0, { kind: 'video', moving: false });
    t.sample(10, grey(50), 0); // paused on its frame
    t.look(100, VIDEO); // Play
    t.sample(120, grey(50), 0); // drawn again, the same
    t.sample(350, grey(60), 0);
    t.sample(390, grey(70), 0);
    expect(named('picture: stand')).toEqual([{ name: 'picture: stand', ms: 250, data: { kind: 'video', speed: 2, after: 'play' } }]);
  });

  it('PB-18: after a cut to a moving video, the stand is timed from the cut picture to the next new one', () => {
    const { t, named } = traced();
    t.look(0, VIDEO);
    t.sample(0, grey(40), 0);
    t.sample(40, grey(44), 0);
    const first = named('picture: stand').length;
    t.cut(1000);
    t.sample(1010, grey(200), 0); // the cut
    t.sample(1050, grey(200), 0); // drawn again, the same
    t.sample(1190, grey(205), 0);
    expect(named('picture: stand').slice(first)).toEqual([{ name: 'picture: stand', ms: 180, data: { kind: 'video', speed: 2, after: 'cut' } }]);
  });

  it('PB-18: a video set moving just after its cut is timed from the cut; one stopped before it moves gives none', () => {
    const { t, named } = traced();
    t.look(0, PHOTO);
    t.sample(0, grey(40), 0);
    t.cut(100);
    t.sample(110, grey(200), 0); // the cut, a paused video's first frame
    t.look(130, VIDEO); // then it plays
    t.sample(320, grey(210), 0);
    expect(named('picture: stand')).toEqual([{ name: 'picture: stand', ms: 210, data: { kind: 'video', speed: 2, after: 'cut' } }]);
    t.look(2000, { kind: 'video', moving: false });
    t.look(2100, VIDEO);
    t.look(2200, PHOTO); // paused again before a new picture came
    t.sample(2300, grey(90), 0);
    expect(named('picture: stand')).toHaveLength(1);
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

  it('cells that come late (read back a frame or two after the drawing) are placed by when they were drawn', () => {
    const { t, named } = traced();
    t.look(0, PHOTO);
    t.sample(0, grey(60), 0);
    t.cut(100, 105);
    t.sample(101, grey(90), 0); // drawn before the cut's first drawing, come after: still the picture before
    expect(named('picture: cut')).toEqual([]);
    t.sample(112, grey(90), 0); // the same picture: nothing changed yet
    t.sample(130, grey(200), 0);
    expect(named('picture: cut')).toEqual([{ name: 'picture: cut', ms: 30, data: { kind: 'photo', stale: false } }]);
    // A look later than a reading's own time never makes a time run backwards.
    t.look(1000, VIDEO);
    t.sample(990, grey(10), 0);
    expect(named('picture: frozen')).toEqual([]);
  });

  it('one picture of a collage: its own readings carry its place, and only whether it moves', () => {
    const got: { name: string; ms: number; data: Record<string, unknown> }[] = [];
    const t = tracer((name, ms, data) => got.push({ name, ms, data }), true);
    const part: Show = { kind: 'collage', moving: true, part: 3, speed: 0.5 };
    t.look(0, part);
    t.sample(0, grey(0), 1, 20); // black, and no reading for it
    t.sample(40, grey(1), 1, 20); // faint: under the threshold, but not standing still
    t.sample(80, grey(2), 1, 20);
    t.sample(120, grey(2), 1, 20); // the same picture again
    t.sample(500, grey(90), 1, 20);
    t.look(1100, part);
    expect(got).toEqual([
      { name: 'picture: frozen', ms: 420, data: { kind: 'collage', speed: 0.5, part: 3 } },
      { name: 'picture: pace', ms: 420, data: { kind: 'collage', speed: 0.5, part: 3, frames: 2, repeats: 1, faint: 2, unread: 0, cost: 1, lag: 20 } },
    ]);
  });

  it('counts the drawings left unread in the pace', () => {
    const { t, named } = traced();
    t.look(0, VIDEO);
    t.sample(0, grey(10), 12, 80);
    t.unread();
    t.unread();
    t.sample(120, grey(90), 12, 80);
    t.look(1100, VIDEO);
    expect(named('picture: pace')[0].data).toMatchObject({ frames: 2, unread: 2, cost: 12 });
    t.look(1200, PHOTO);
    t.unread(); // a still picture's drawings are not counted
    t.look(1300, VIDEO);
    t.sample(1310, grey(20), 1);
    t.look(2400, VIDEO);
    expect(named('picture: pace').at(-1)!.data).toMatchObject({ unread: 0 });
  });
});

describe('budget (PB-17d)', () => {
  it('reads every drawing while a reading is cheap', () => {
    const b = budget();
    b.cost(1); // a tenth of the time: 10 ms apart, and drawings are 16.7 ms apart
    expect([0, 16.7, 33.4, 50].map((t) => b.due(t))).toEqual([true, true, true, true]);
  });

  it('reads less often the dearer a reading is, never more seldom than SELDOM', () => {
    const b = budget();
    b.cost(5);
    expect([0, 16, 33, 50, 66, 83, 100].map((t) => b.due(t))).toEqual([true, false, false, true, false, false, true]);
    for (let i = 0; i < 20; i++) b.cost(40); // 400 ms apart would hide a stall
    expect(b.due(100 + SELDOM - 1)).toBe(false);
    expect(b.due(100 + SELDOM)).toBe(true);
    for (let i = 0; i < 40; i++) b.cost(0.5); // cheap again: every drawing
    expect(b.due(100 + SELDOM + 10)).toBe(true);
  });

  it('reads every drawing for a moment after a cut', () => {
    const b = budget();
    b.cost(17);
    expect(b.due(0)).toBe(true);
    expect(b.due(20)).toBe(false);
    b.cut(30);
    expect([40, 60, 329].map((t) => b.due(t))).toEqual([true, true, true]);
    expect(b.due(340)).toBe(false);
  });
});
