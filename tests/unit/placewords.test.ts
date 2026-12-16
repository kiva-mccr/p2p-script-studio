import { describe, expect, it } from 'vitest';
import { assignCuts, readPlace } from '../../src/lib/placewords';
import { changeChoices, readChoices, writeChoices } from '../../src/lib/timeline';
import { parseScript, rows } from '../../src/lib/script';

// Step 6 (AS-30e): the `place` words, read beside the old ones, written only for a row that changes.
const row = (files: string[], timeline: string, dialogue = 'The river runs to the sea and rain falls again') =>
  rows(parseScript(`# T\n\n## 1 <!-- id: a1 -->\nDialogue: ${dialogue}\nFiles:\n${files.map((f) => `- ${f}`).join('\n')}\n\nTimeline: ${timeline}\n`))[0];

describe('the place words (step 6)', () => {
  it('reads Kiva’s example: a collage of two places, one turning at a time, and clips on top in turn', () => {
    const c = readChoices('lasts 6 s, place shares: river.mp4, place shares: cloud.mp4 then rain.mp4 at 2.5 s, place on top at 64% 6% size 30%: sun.mp4 from 1 s for 3 s then arrow.png at 4.5 s');
    expect(c.collage).toBe(true);
    expect(c.lasts).toBe(6);
    expect(c.same).toEqual(['rain.mp4']);
    expect(c.at).toEqual([2.5]);
    expect(c.insets).toEqual([
      { path: 'sun.mp4', from: 1, for: 3, corner: 'bottom right', size: 'medium', box: { x: 64, y: 6, w: 30 } },
      { path: 'arrow.png', from: 4.5, for: null, corner: 'bottom right', size: 'medium', box: { x: 64, y: 6, w: 30 } },
    ]);
    expect(c.rest).toEqual([]);
  });

  it('reads the corners, a place set by hand, cuts on a word, quoted paths, run-on and stops', () => {
    expect(readPlace('place on top left small: "a, b.mp4" over run-on stops')).toEqual({ kind: 'top', clips: [{ path: 'a, b.mp4', from: 0, for: null, corner: 'top left', size: 'small', over: true, stops: true }] });
    expect(readPlace('place on bottom right: x.png')).toMatchObject({ clips: [{ corner: 'bottom right', size: 'medium' }] });
    expect(readPlace('place shares at 0% 25% size 50%: a.png')).toEqual({ kind: 'shares', box: { x: 0, y: 25, w: 50 }, clips: [{ path: 'a.png' }] });
    expect(readPlace('place fills: a.png then b.png at "the leaf" then c.png')).toEqual({ kind: 'fills', clips: [{ path: 'a.png' }, { path: 'b.png', cut: 'the leaf' }, { path: 'c.png' }] });
    expect(readPlace('place under: a.png')).toBeNull();
    expect(readChoices('place fills: a.png then b.png at "leaf"').cuts).toEqual(['leaf']);
  });

  it('says which cut starts each picture only where the words alone can', () => {
    expect(assignCuts(3, ['leaf'], [])).toEqual([undefined, 'leaf', undefined]);
    expect(assignCuts(3, [], [4, 2])).toEqual([undefined, 2, 4]);
    expect(assignCuts(3, ['leaf'], [2])).toBeNull();
    expect(assignCuts(3, [], [2])).toBeNull();
  });

  it('writes a changed row in the place words, and reads them back the same', () => {
    const files = ['assets/river.mp4', 'assets/cloud.mp4', 'assets/rain.mp4', 'assets/sun.mp4 (timeline)'];
    const r = row(files, 'collage, same place assets/rain.mp4, cuts at 2.5 s, inset assets/sun.mp4 from 1 s for 3 s at 64% 6% size 30%');
    const line = changeChoices(r, (c) => (c.lasts = 6));
    expect(line).toBe('lasts 6 s, place shares: assets/river.mp4, place shares: assets/cloud.mp4 then assets/rain.mp4 at 2.5 s, place on top at 64% 6% size 30%: assets/sun.mp4 from 1 s for 3 s');
    expect(writeChoices(readChoices(line))).toBe(writeChoices({ ...readChoices(r.timeline), lasts: 6 }));
    // A sequence with cuts on words lists its turns; with none, it says nothing (the default).
    expect(changeChoices(row(['a.png', 'b.png', 'c.png'], 'cuts at "sea"'), () => {})).toBe('place fills: a.png then b.png at "sea" then c.png');
    expect(changeChoices(row(['a.png', 'b.png'], 'clip runs'), (c) => (c.clip = 'stops'))).toBe('');
    // Word and time cuts mixed: the take puts them in order, so they keep the old part.
    expect(changeChoices(row(['a.png', 'b.png', 'c.png'], 'cuts at "sea" 1 s'), () => {})).toBe('cuts at "sea" 1 s');
  });

  it('keeps what the places can’t say: a left-out picture’s mark, a box on a picture that no longer starts a place', () => {
    const r = row(['a.png', 'b.png', 'c.png'], 'collage, without b.png, same place b.png, "c.png" at 0% 0% size 30%, same place c.png');
    const line = changeChoices(r, () => {});
    expect(line).toBe('without b.png, same place b.png, "c.png" at 0% 0% size 30%, place shares: a.png then c.png');
    const c = readChoices(line);
    expect([c.collage, c.without, [...c.same].sort(), c.boxes]).toEqual([true, ['b.png'], ['b.png', 'c.png'], { 'c.png': { x: 0, y: 0, w: 30 } }]);
  });
});
