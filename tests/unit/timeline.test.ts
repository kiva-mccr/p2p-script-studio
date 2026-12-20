import { describe, expect, it } from 'vitest';
import { parseScript, readFileRef, rows, timelineOnly, markTimelineOnly, writeScript, type Row } from '../../src/lib/script';
import { changeChoices, clipBars, clipEnds, coveredAt, cutPlace, cutPositions, cutTimes, cutWords, dialogueWords, estimateWords, fitZoom, heardWords, pace, paceWarning, stillOf, withStill, layout, picks, pictureFiles, placeShots, placeholderLength, placesOf, readChoices, shots, writeChoices, moveCut, cutLines } from '../../src/lib/timeline';

const source = `# Intro

## 1 <!-- id: aaaaa -->
Dialogue:
It needs sunlight, water, and carbon dioxide.

On screen:
Icons slide in.

Files:
- assets/icon-sun.png
- assets/icon-water.png (timeline)
- assets/icon-co2.png (timeline)
- assets/notes.pdf

Timeline: cuts at "water" "carbon", then hold 2 s

## 2 <!-- id: bbbbb -->
Dialogue:
Inside each cell.

On screen:
Zoom in.

Files:
- assets/cell.png
- assets/chloroplast.jpg (timeline)

Timeline: collage, then placeholder 3 s "Drone shot over a field"
`;

describe('the Timeline line in script.md', () => {
  it('reads and writes back exactly', () => {
    const script = parseScript(source);
    expect(rows(script)[0].timeline).toBe('cuts at "water" "carbon", then hold 2 s');
    expect(writeScript(script)).toBe(source);
  });

  it('is left out of a row that has none', () => {
    const script = parseScript(source);
    rows(script)[0].timeline = '';
    expect(writeScript(script)).not.toContain('Timeline: cuts');
  });

  it('a dialogue line starting with Timeline: is written with a backslash', () => {
    const script = parseScript(source);
    rows(script)[1].dialogue = 'Timeline: the history of leaves.';
    const again = parseScript(writeScript(script));
    expect(rows(again)[1].dialogue).toBe('Timeline: the history of leaves.');
    expect(rows(again)[1].timeline).toBe('collage, then placeholder 3 s "Drone shot over a field"');
  });

  it('marks files only for the timeline, and reads them without the mark', () => {
    expect(timelineOnly('assets/icon-water.png (timeline)')).toBe(true);
    expect(timelineOnly('assets/icon-water.png')).toBe(false);
    expect(markTimelineOnly('assets/a.png')).toBe('assets/a.png (timeline)');
    expect(markTimelineOnly('assets/a.png (timeline)')).toBe('assets/a.png (timeline)');
    expect(readFileRef('assets/icon-water.png (timeline)')).toEqual({ kind: 'path', label: 'icon-water.png', target: 'assets/icon-water.png' });
  });
});

describe('readChoices and writeChoices', () => {
  it('reads every part', () => {
    expect(readChoices('collage, without assets/old.png, cuts at "water" "carbon", then placeholder 3 s "A, b"')).toEqual({
      collage: true, without: ['assets/old.png'], same: [], cuts: ['water', 'carbon'], after: { kind: 'placeholder', seconds: 3, label: 'A, b' }, clip: 'stops', lasts: null, insets: [], rest: [],
    });
    expect(readChoices('').after).toBeNull();
    expect(readChoices('then hold 1.5s').after).toEqual({ kind: 'hold', seconds: 1.5 });
  });

  it('keeps what it does not understand', () => {
    const c = readChoices('sequence, slow zoom');
    expect(c.rest).toEqual(['slow zoom']);
    expect(writeChoices(c)).toBe('slow zoom');
  });

  it('writes only what differs from the default', () => {
    expect(writeChoices(readChoices('sequence'))).toBe('');
    expect(writeChoices({ collage: false, without: [], same: [], cuts: ['say "hi"'], after: { kind: 'hold', seconds: 2.25 }, clip: 'stops', lasts: null, insets: [], rest: [] })).toBe('cuts at "say ”hi”", then hold 2.3 s');
  });

  it('writes a hand-typed place line as the app shows it: places by Files order, cuts in order (AS-30e review)', () => {
    const row = (line: string) => rows(parseScript(`# T\n\n## 1 <!-- id: r1 -->\nFiles:\n- a.png\n- b.png\n- c.png\n- d.png\n\nTimeline: ${line}\n`))[0];
    const same = (line: string) => { const r = row(line), again = { ...r, timeline: changeChoices(r, (c) => (c.lasts = 9)) }; expect(placesOf(pictureFiles(again).map((f) => f.path), readChoices(again.timeline).same, picks(again))).toEqual(placesOf(pictureFiles(r).map((f) => f.path), readChoices(r.timeline).same, picks(r))); return again.timeline; };
    expect(same('place shares: a.png then c.png, place shares: b.png')).toBe('lasts 9 s, place shares: a.png, place shares: b.png then c.png, place shares: d.png');
    expect(same('place fills: a.png then b.png then c.png at 2 s')).toBe('cuts at 2 s, lasts 9 s');
    // Two places taking turns: the cuts are kept, in the old words.
    expect(same('place shares: a.png then b.png at 2 s, place shares: c.png then d.png at 3 s')).toBe('cuts at 2 s 3 s, lasts 9 s, place shares: a.png then b.png, place shares: c.png then d.png');
  });

  it('changes one choice of a row', () => {
    const row = rows(parseScript(source))[1];
    expect(changeChoices(row, (c) => (c.after = null))).toBe('place shares: assets/cell.png, place shares: assets/chloroplast.jpg'); // step 6
  });
});

describe('pictures', () => {
  it('a row shows its image and video files, less the ones left out', () => {
    const row = rows(parseScript(source))[0];
    expect(pictureFiles(row).map((p) => [p.path, p.timelineOnly])).toEqual([
      ['assets/icon-sun.png', false], ['assets/icon-water.png', true], ['assets/icon-co2.png', true],
    ]);
    expect(picks({ ...row, timeline: 'without assets/icon-sun.png' })).toEqual(['assets/icon-water.png', 'assets/icon-co2.png']);
  });

  it('a sequence shares the time equally without word timings', () => {
    const c = readChoices('');
    expect(shots(['a', 'b', 'c', 'd'], 8, c, null).map((s) => [s.start, s.seconds])).toEqual([[0, 2], [2, 2], [4, 2], [6, 2]]);
  });

  it('cuts on a word from the take', () => {
    const words = [{ word: 'It', start: 0 }, { word: 'needs', start: 0.3 }, { word: 'sunlight,', start: 0.8 }, { word: 'water,', start: 1.6 }, { word: 'and', start: 2.2 }, { word: 'carbon', start: 2.5 }, { word: 'dioxide.', start: 3 }];
    expect(cutTimes(['water', 'carbon'], words)).toEqual([1.6, 2.5]);
    const c = readChoices('cuts at "water" "carbon"');
    expect(shots(['sun', 'water', 'co2'], 5, c, words).map((s) => [s.start, +s.seconds.toFixed(3)])).toEqual([[0, 1.6], [1.6, 0.9], [2.5, 2.5]]);
    // One cut for three pictures: the rest share what's left.
    const one = readChoices('cuts at "carbon"');
    expect(shots(['a', 'b', 'c'], 5, one, words).map((s) => s.start)).toEqual([0, 2.5, 3.75]);
  });

  it('AS-28: cuts at a time, beside cuts on a word or without any word timings', () => {
    const words = [{ word: 'It', start: 0 }, { word: 'needs', start: 0.3 }, { word: 'water,', start: 1.6 }, { word: 'and', start: 2.2 }, { word: 'carbon', start: 2.5 }];
    const c = readChoices('cuts at "carbon" 1 s');
    expect([c.cuts, c.at]).toEqual([['carbon'], [1]]);
    expect(writeChoices(c)).toBe('cuts at "carbon" 1 s');
    // In time order, whichever kind: 1 s, then "carbon" at 2.5 s.
    expect(shots(['a', 'b', 'c'], 5, c, words).map((s) => s.start)).toEqual([0, 1, 2.5]);
    // No word timings: the time still cuts; the rest share what's left.
    expect(shots(['a', 'b', 'c'], 5, readChoices('cuts at 2s'), null).map((s) => s.start)).toEqual([0, 2, 3.5]);
    // A time outside the row is no cut.
    expect(shots(['a', 'b'], 5, readChoices('cuts at 6 s'), null).map((s) => s.start)).toEqual([0, 2.5]);
  });

  it('AS-12: pictures that share a place in a collage take turns there, the others stay the whole row', () => {
    const c = readChoices('collage, same place assets/b.mp4, same place assets/c (1).mp4');
    expect(c.same).toEqual(['assets/b.mp4', 'assets/c (1).mp4']);
    expect(writeChoices(c)).toBe('collage, same place assets/b.mp4, same place assets/c (1).mp4');
    const paths = ['assets/leaf.png', 'assets/a.mp4', 'assets/b.mp4', 'assets/c (1).mp4'];
    expect(placesOf(paths, c.same)).toEqual([['assets/leaf.png'], ['assets/a.mp4', 'assets/b.mp4', 'assets/c (1).mp4']]);
    // One named first, or not in the row at all, shares nothing.
    expect(placesOf(['x', 'y'], ['x', 'gone'])).toEqual([['x'], ['y']]);
    expect(placeShots(placesOf(paths, c.same), 9, c, null).map((p) => p.map((s) => [s.path.slice(7, 8), s.start, s.seconds]))).toEqual([[['l', 0, 9]], [['a', 0, 3], ['b', 3, 3], ['c', 6, 3]]]);
    // The one place with turns cuts on a word, as a sequence does.
    const words = [{ word: 'Light', start: 0 }, { word: 'water', start: 2 }, { word: 'sugar', start: 7 }];
    const cut = readChoices('collage, same place b, same place c, cuts at "water" "sugar"');
    expect(placeShots(placesOf(['leaf', 'a', 'b', 'c'], cut.same), 9, cut, words)[1].map((s) => s.start)).toEqual([0, 2, 7]);
    // Two such places: whose cuts would they be? Each shares the time equally.
    const two = readChoices('collage, same place a, same place c, cuts at "water"');
    expect(cutPlace(placesOf(['leaf', 'a', 'b', 'c'], two.same))).toBeNull();
    expect(placeShots(placesOf(['leaf', 'a', 'b', 'c'], two.same), 8, two, words).map((p) => p.map((s) => s.start))).toEqual([[0, 4], [0, 4]]);
    // KP-14: places are counted over the shown pictures only, as the panel's line shows them: a picture left out
    // between two, the one after joins the one before (the + between them works), and its own mark waits for it.
    expect(placesOf(['leaf', 'a', 'b', 'c'], ['b', 'c'], ['leaf', 'b', 'c'])).toEqual([['leaf', 'b', 'c']]);
    expect(placesOf(['leaf', 'a', 'b'], ['b'], ['leaf', 'b'])).toEqual([['leaf', 'b']]);
    expect(placesOf(['leaf', 'a', 'b'], ['a'], ['leaf', 'b'])).toEqual([['leaf'], ['b']]);
    expect(placesOf(['leaf', 'a', 'b'], ['a'])).toEqual([['leaf', 'a'], ['b']]);
    expect(placesOf(['a', 'leaf', 'b'], ['leaf', 'b'], ['leaf', 'b'])).toEqual([['leaf', 'b']]);
    const script = parseScript('## 1 <!-- id: r1 -->\nDialogue:\nLight, water, sugar.\n\nFiles:\n- assets/leaf.png\n- assets/a.mp4\n- assets/b.mp4\n- assets/c.png\n\nTimeline: collage, without assets/a.mp4, same place assets/b.mp4\n');
    // The timeline (and so the preview and the exports, which draw its places) agrees: b takes turns with leaf.
    const laid = layout(script, () => ({ seconds: 6, take: false })).blocks[0];
    expect(laid.kind === 'row' && laid.collage && laid.places.map((p) => p.map((s) => [s.path, s.start]))).toEqual([[['assets/leaf.png', 0], ['assets/b.mp4', 3]], [['assets/c.png', 0]]]);
    // Every picture in one place is a sequence, cuts and all.
    const all = readChoices('collage, same place b, cuts at "water"');
    expect(shots(['a', 'b'], 8, all, words).map((s) => s.start)).toEqual([0, 2]);
  });

  it('estimates when each word is said, by letters, marks left out', () => {
    // Sun (3 letters), and (3), water (5): 11 letters over 6 seconds.
    const words = estimateWords('**Sun** and water', 6);
    expect(words.map((w) => w.word)).toEqual(['Sun', 'and', 'water']);
    expect(words.map((w) => w.start)).toEqual([0, expect.closeTo(18 / 11), expect.closeTo(36 / 11)]);
    expect(dialogueWords('It *needs* light.')).toEqual(['It', 'needs', 'light.']);
  });

  it('a layout cuts on the estimated words without a speech model', () => {
    const script = parseScript(source);
    const { blocks } = layout(script, () => ({ seconds: 5, take: true }));
    const first = blocks[0];
    expect(first.kind === 'row' && first.shots.map((s) => s.path)).toEqual(['assets/icon-sun.png', 'assets/icon-water.png', 'assets/icon-co2.png']);
    // "water" and "carbon" come about halfway and two thirds in.
    const starts = first.kind === 'row' ? first.shots.map((s) => +s.start.toFixed(2)) : [];
    expect(starts[0]).toBe(0);
    expect(starts[1]).toBeGreaterThan(2);
    expect(starts[2]).toBeGreaterThan(starts[1]);
  });

  it('finds the cut words in the dialogue', () => {
    expect(cutPositions(['Water', 'and', 'more', 'water', 'carbon'], ['water', 'water'])).toEqual([0, 3]);
  });

  it('a repeated word is saved with the words after it, so the cut stays on the one picked', () => {
    const words = ['The', 'sun', 'warms', 'the', 'sea', '—', 'and', 'the', 'sky.'];
    // The second "the" alone would be found as the first.
    expect(cutWords(words, [3])).toEqual(['the sea']);
    expect(cutPositions(words, ['the sea'])).toEqual([3]);
    expect(cutWords(words, [7])).toEqual(['the sky']);
    // After a cut on the second "the", the third needs no more words: matching starts after the previous cut.
    expect(cutWords(words, [3, 7])).toEqual(['the sea', 'the']);
    expect(cutPositions(words, cutWords(words, [3, 7]))).toEqual([3, 7]);
    // A word of only marks cuts on the next word; a phrase skips it.
    expect(cutWords(words, [5])).toEqual(['and']);
    expect(cutPositions(words, ['sea and'])).toEqual([4]);
    // A word said once stays one word, as before.
    expect(cutWords(words, [2])).toEqual(['warms']);
    // Timed the same way from the take.
    const timed = words.map((word, i) => ({ word, start: i }));
    expect(cutTimes(['the sky'], timed)).toEqual([7]);
  });
});

describe('layout', () => {
  it('lays out rows, holds and placeholders in time, with sections', () => {
    const script = parseScript(source);
    const length = (row: Row) => (row.id === 'aaaaa' ? { seconds: 5, take: true } : { seconds: 4, take: false });
    const { blocks, lanes, total } = layout(script, length);
    expect(blocks.map((b) => [b.kind, b.start, b.seconds])).toEqual([['row', 0, 5], ['hold', 5, 2], ['row', 7, 4], ['placeholder', 11, 3]]);
    expect(total).toBe(14);
    expect(lanes).toEqual([{ title: 'Intro', start: 0, seconds: 14, first: 'aaaaa' }]);
    const second = blocks[2];
    expect(second.kind === 'row' && second.collage).toBe(true);
    expect(blocks[3].kind !== 'row' && blocks[3].label).toBe('Drone shot over a field');
  });

  it('leaves out a row with no time but keeps its hold', () => {
    const { blocks } = layout(parseScript(source), () => ({ seconds: 0, take: false }));
    expect(blocks.map((b) => b.kind)).toEqual(['hold', 'placeholder']);
  });
});

describe('placeholderLength (SB-22)', () => {
  const r = (onScreen: string, files: string[] = [], timeline = ''): Row => ({ type: 'row', id: 'r', speaker: '', dialogue: '', onScreen, files, timeline, note: '', more: '' });
  const none = () => undefined;
  it('skips a row with nothing to show', () => {
    expect(placeholderLength(r(''), none)).toBe(0);
    expect(placeholderLength(r('', ['notes.pdf']), none)).toBe(0); // no picture
    expect(placeholderLength(r('', ['assets/a.png'], 'without assets/a.png'), none)).toBe(0); // its one picture left out
  });
  it('gives a picture 3 s, and a video its own length once known', () => {
    expect(placeholderLength(r('', ['assets/a.png']), none)).toBe(3);
    expect(placeholderLength(r('', ['assets/a.png', 'assets/b.png']), none)).toBe(3);
    expect(placeholderLength(r('', ['assets/clip.mp4']), none)).toBe(3); // not read yet
    expect(placeholderLength(r('', ['assets/clip.mp4']), () => 8.5)).toBe(8.5);
    expect(placeholderLength(r('', ['assets/clip.mp4']), () => 1.2)).toBe(1.2);
  });
  it('reads On screen words at 200 a minute, at least 3 s, and takes the longer with a picture', () => {
    expect(placeholderLength(r('Title'), none)).toBe(3);
    const twenty = Array(20).fill('word').join(' ');
    expect(placeholderLength(r(twenty), none)).toBe(6);
    expect(placeholderLength(r(twenty, ['assets/a.png']), none)).toBe(6);
    expect(placeholderLength(r('Title', ['assets/clip.mp4']), () => 10)).toBe(10);
  });
});

describe('a row length set by hand (SB-30)', () => {
  const r = (timeline: string, onScreen = ''): Row => ({ type: 'row', id: 'r', speaker: '', dialogue: '', onScreen, files: ['assets/a.png'], timeline, note: '', more: '' });
  it('reads and writes `lasts N s` with the other choices', () => {
    expect(readChoices('clip waits, lasts 4.5 s').lasts).toBe(4.5);
    expect(readChoices('lasts 4s').lasts).toBe(4);
    expect(readChoices('lasts 0 s').lasts).toBeNull();
    expect(writeChoices({ ...readChoices('collage'), lasts: 3.25 })).toBe('collage, lasts 3.3 s');
    expect(writeChoices(readChoices('lasts 4 s, slow zoom'))).toBe('lasts 4 s, slow zoom');
  });
  it('keeps the script default for silent rows in the front matter', () => {
    expect(stillOf(null)).toBe(3);
    expect(stillOf('silent rows: 4.5 s')).toBe(4.5);
    expect(stillOf('silent rows: nonsense')).toBe(3);
    expect(withStill(null, 5)).toBe('silent rows: 5 s');
    expect(withStill('title: A\nsilent rows: 5 s', 3)).toBe('title: A');
    expect(withStill('silent rows: 5 s', 3)).toBeNull();
  });
  it('gives silent rows the script default, words read at least that long', () => {
    expect(placeholderLength(r(''), () => undefined, 5)).toBe(5);
    expect(placeholderLength(r('Title'), () => undefined, 5)).toBe(5);
  });
  it('rounds and bounds a length', () => {
    expect(pace(3.26)).toBe(3.3);
    expect(pace(3.26, 0.5)).toBe(3.5);
    expect(pace(0)).toBe(0.5);
    expect(pace(10000)).toBe(600);
  });
  it('warns only when a take or read time is overridden', () => {
    expect(paceWarning('silent', 3, 5)).toBe('');
    expect(paceWarning('take', 4, null)).toBe('');
    expect(paceWarning('take', 4, 4)).toBe('');
    expect(paceWarning('take', 4, 9)).toBe('5 s of silence after the take');
    expect(paceWarning('take', 4, 3)).toBe('Cuts the last 1 s of the take');
    expect(paceWarning('read', 2, 4)).toBe('2 s longer than the read time');
    expect(paceWarning('read', 2, 1)).toBe('1 s shorter than the read time');
  });
});

describe('two saves at once', () => {
  it('combines a Timeline change with a Dialogue change to the same row', async () => {
    const { merge } = await import('../../src/lib/merge');
    const mine = source.replace('then hold 2 s', 'then hold 4 s');
    const theirs = source.replace('Inside each cell.', 'Inside every cell.');
    const merged = merge(source, mine, theirs);
    expect(merged.clashes).toEqual([]);
    const text = merged.text({});
    expect(text).toContain('then hold 4 s');
    expect(text).toContain('Inside every cell.');
  });
});

describe('word timings heard in the take (SB-8)', () => {
  const line = 'It needs **sunlight**, water, and 42 things.';
  it('gives each heard word its time, less the crop, and shares the rest by letters', () => {
    // A long pause before "water": heard at 5 s into the recording, the take starts playing at 0.5 s.
    const heard: [string, number][] = [['It', 0.5], ['needs', 0.8], ['sunlight,', 1.2], ['water,', 5.5], ['and', 6], ['forty-two', 6.3], ['things.', 7]];
    const words = heardWords(line, heard, 0.5, 7)!;
    expect(words.map((w) => w.word)).toEqual(['It', 'needs', 'sunlight,', 'water,', 'and', '42', 'things.']);
    expect(words[3].start).toBeCloseTo(5);
    expect(words[0].start).toBeCloseTo(0);
    // "42" was heard as "forty-two": it falls between "and" and "things." by letters.
    expect(words[5].start).toBeGreaterThan(words[4].start);
    expect(words[5].start).toBeLessThan(words[6].start);
    // The cut lands on the heard time, not the even spread by letters.
    const c = readChoices('cuts at "water"');
    expect(shots(['a.svg', 'b.svg'], 7, c, words)[1].start).toBeCloseTo(5);
    expect(shots(['a.svg', 'b.svg'], 7, c, estimateWords(line, 7))[1].start).toBeLessThan(4);
  });
  it('keeps times in order and inside the take; nothing heard is null', () => {
    const words = heardWords('one two three', [['one', 2], ['two', 1], ['three', 99]], 0, 10)!;
    expect(words.map((w) => w.start)).toEqual([2, 2, 10]);
    expect(heardWords('one two', [['something', 1]], 0, 5)).toBeNull();
    expect(heardWords('one two', [], 0, 5)).toBeNull();
  });
  it('layout uses the heard words from the row length when there are some', () => {
    const script = parseScript('## 1 <!-- id: a -->\nDialogue:\nSun and water\n\nFiles:\n- a.svg\n- b.svg\n\nTimeline: cuts at "water"\n');
    const row = layout(script, () => ({ seconds: 10, take: true, words: [{ word: 'Sun', start: 0 }, { word: 'and', start: 1 }, { word: 'water', start: 9 }] })).blocks[0];
    expect(row.kind === 'row' && row.shots[1].start).toBe(9);
  });
});

describe('fitZoom (issue #243)', () => {
  it('leaves a short timeline whole', () => {
    expect(fitZoom([10, 12, 8], 30, 1800)).toBe(1);
  });
  it('zooms a long one in until a typical row has room to read', () => {
    const rows = Array.from({ length: 200 }, () => 9); // 30 minutes of 9 s rows, 1,800 px wide: 9 px each
    expect(fitZoom(rows, 1800, 1800, 120, Infinity)).toBe(16); // 144 px: the least zoom with 120 px or more
    expect(fitZoom(rows, 1800, 1800)).toBe(32); // and no more than 12 rows in view: 56 s, about 6 rows
  });
  it('goes by the median, so a few short rows do not zoom it all in', () => {
    expect(fitZoom([1, 1, 20, 20, 20], 62, 1240)).toBe(1); // 20 s is 400 px
  });
  it('shows no more than the first 12 rows on opening (AR-10d)', () => {
    const rows = Array.from({ length: 240 }, () => 30); // 2 hours of 30 s rows: 120 px each at 2×
    expect(fitZoom(rows, 7200, 1800)).toBe(32); // 225 s in view: 7.5 rows (16× would show 15)
    expect(fitZoom(Array.from({ length: 12 }, () => 30), 360, 1800)).toBe(1); // 12 rows or fewer: as before
  });
  it('stops at the most zoom, and at 1 with nothing to measure', () => {
    expect(fitZoom(Array.from({ length: 5000 }, () => 1), 5000, 1000)).toBe(64);
    expect(fitZoom([], 0, 1000)).toBe(1);
    expect(fitZoom([5], 5, 0)).toBe(1);
  });
});

describe('a clip longer than its row (SB-20)', () => {
  const three = `## 1 <!-- id: aaaaa -->
Dialogue:
Over the forest.

Files:
- assets/drone.mp4

## 2 <!-- id: bbbbb -->
Dialogue:
A leaf.

Files:
- assets/leaf.jpg
- assets/chart.png

## 3 <!-- id: ccccc -->
Dialogue:
The end.

Files:
- assets/end.png
`;
  const len = (row: Row) => ({ seconds: row.id === 'bbbbb' ? 5 : 4, take: true });
  const clip = (path: string) => (path === 'assets/drone.mp4' ? 9 : undefined);
  const withLine = (line: string) => parseScript(three.replace('- assets/drone.mp4\n', `- assets/drone.mp4\n\nTimeline: ${line}\n`));

  // SB-29 (Kiva, 2026-12-14): stopping at the row's end is the default; running on is chosen, and written.
  const runs = () => withLine('clip runs');

  it('reads and writes the choice; stopping is the default and never written (SB-29)', () => {
    expect(readChoices('').clip).toBe('stops');
    expect(readChoices('clip waits').clip).toBe('waits');
    expect(readChoices('cuts at "x", clip runs').clip).toBe('runs');
    expect(writeChoices({ ...readChoices(''), clip: 'waits' })).toBe('clip waits');
    expect(writeChoices({ ...readChoices(''), clip: 'runs' })).toBe('clip runs');
    expect(writeChoices(readChoices('clip stops, then hold 2 s'))).toBe('then hold 2 s'); // older apps wrote it: read, not written
    expect(readChoices('clip runs').rest).toEqual([]);
  });

  it('runs on under the next row when asked: no gap, the next pictures start when it ends', () => {
    const { blocks, total } = layout(runs(), len, clip);
    expect(total).toBe(13);
    expect(blocks.map((b) => [b.id, b.start, b.seconds])).toEqual([['aaaaa', 0, 4], ['bbbbb', 4, 5], ['ccccc', 9, 4]]);
    const [first, second, third] = blocks;
    expect(first.kind === 'row' && first.shots).toEqual([{ path: 'assets/drone.mp4', start: 0, seconds: 9 }]);
    expect(second.covered).toEqual({ seconds: 5, path: 'assets/drone.mp4', from: 'aaaaa' });
    expect(third.covered).toBeUndefined();
  });

  it('keeps a wholly covered row covered to its last moment, and a partly covered one only for its start (PB-11)', () => {
    const whole = layout(runs(), len, clip).blocks[1];
    for (const t of [0, 4.99, 5]) expect(coveredAt(whole, t)?.path).toBe('assets/drone.mp4'); // the clock stops at 5
    const part = layout(runs(), (row) => ({ seconds: row.id === 'bbbbb' ? 8 : 4, take: true }), clip).blocks[1];
    expect(coveredAt(part, 4.9)?.path).toBe('assets/drone.mp4');
    expect(coveredAt(part, 5)).toBeUndefined();
    expect(coveredAt(layout(runs(), len, clip).blocks[2], 0)).toBeUndefined();
  });

  it('covers only the start of a longer next row', () => {
    const { blocks } = layout(runs(), (row) => ({ seconds: row.id === 'bbbbb' ? 8 : 4, take: true }), clip);
    expect(blocks[1].covered?.seconds).toBe(5);
  });

  it('makes the row wait, with the clip playing on in silence', () => {
    const { blocks, total } = layout(withLine('clip waits'), len, clip);
    expect(total).toBe(18);
    expect(blocks.map((b) => [b.kind, b.id, b.start, b.seconds])).toEqual([
      ['row', 'aaaaa', 0, 4], ['hold', 'wait:aaaaa', 4, 5], ['row', 'bbbbb', 9, 5], ['row', 'ccccc', 14, 4],
    ]);
    expect(blocks[1].kind === 'hold' && blocks[1].clip).toBe('assets/drone.mp4');
    expect(blocks[2].covered).toBeUndefined();
  });

  it('stops at the row’s end by default, as older apps wrote it, or when its length isn’t known', () => {
    for (const laid of [layout(parseScript(three), len, clip), layout(withLine('clip stops'), len, clip), layout(runs(), len)]) {
      expect(laid.total).toBe(13);
      expect(laid.blocks.every((b) => !b.covered)).toBe(true);
      expect(laid.blocks[0].kind === 'row' && laid.blocks[0].shots[0].seconds).toBe(4);
    }
  });

  it('plays out at the end of the script, as if its row waited, when it runs on', () => {
    const last = parseScript(three.replace('- assets/end.png', '- assets/end.mp4\n\nTimeline: clip runs'));
    const { blocks, total } = layout(last, len, (p) => (p === 'assets/end.mp4' ? 6 : undefined));
    expect(total).toBe(15);
    expect(blocks.at(-1)).toMatchObject({ kind: 'hold', id: 'wait:ccccc', start: 13, seconds: 2, clip: 'assets/end.mp4' });
    const row = blocks[2];
    expect(row.kind === 'row' && row.shots[0].seconds).toBe(4);
  });

  it('draws each long clip as a bar on its own tile (SB-21): runs on, waits, stops, or plays out at the end', () => {
    const bars = (script: ReturnType<typeof parseScript>, length: (path: string) => number | undefined = clip) => {
      const ids = new Map(script.blocks.flatMap((b) => (b.type === 'section' ? [] : [[b.id, b.timeline] as const])));
      return clipBars(layout(script, len, length).blocks, (id) => ids.get(id) ?? '', length);
    };
    expect(bars(runs())).toEqual([{ id: 'aaaaa', path: 'assets/drone.mp4', how: 'runs', choice: 'runs', from: 0, row: 4, end: 9, over: 5, under: 5 }]);
    expect(bars(parseScript(three))).toEqual([{ id: 'aaaaa', path: 'assets/drone.mp4', how: 'stops', choice: 'stops', from: 0, row: 4, end: 4, over: 5, under: 0 }]);
    expect(bars(withLine('clip waits'))).toEqual([{ id: 'aaaaa', path: 'assets/drone.mp4', how: 'waits', choice: 'waits', from: 0, row: 4, end: 9, over: 5, under: 0 }]);
    expect(bars(withLine('clip stops'))).toEqual([{ id: 'aaaaa', path: 'assets/drone.mp4', how: 'stops', choice: 'stops', from: 0, row: 4, end: 4, over: 5, under: 0 }]);
    expect(bars(runs(), () => undefined)).toEqual([]); // length not known: nothing to show
    const end = parseScript(three.replace('- assets/end.png', '- assets/end.mp4\n\nTimeline: clip runs'));
    expect(bars(end, (p) => (p === 'assets/end.mp4' ? 6 : undefined))).toEqual([{ id: 'ccccc', path: 'assets/end.mp4', how: 'waits', choice: 'runs', from: 9, row: 13, end: 15, over: 2, under: 0 }]);
  });

  it('marks a video that ends before its turn: a row’s one clip or a sequence’s, never a collage or one under a running clip', () => {
    const ends = (script: ReturnType<typeof parseScript>, length: (path: string) => number | undefined) =>
      clipEnds(layout(script, len, length).blocks, length);
    const short = (lengths: Record<string, number>) => (p: string) => lengths[p];
    expect(ends(parseScript(three), short({ 'assets/drone.mp4': 2.5 }))).toEqual([{ id: 'aaaaa', path: 'assets/drone.mp4', from: 0, at: 2.5, end: 4, early: 1.5, repeats: false, once: 2.5 }]);
    expect(ends(parseScript(three), short({ 'assets/drone.mp4': 4.02 }))).toEqual([]); // a hair short: nothing to show
    expect(ends(parseScript(three), () => undefined)).toEqual([]); // length not known
    const seq = parseScript(three.replace('- assets/leaf.jpg', '- assets/leaf.mp4'));
    expect(ends(seq, short({ 'assets/drone.mp4': 4, 'assets/leaf.mp4': 1 }))).toEqual([{ id: 'bbbbb', path: 'assets/leaf.mp4', from: 4, at: 5, end: 6.5, early: 1.5, repeats: false, once: 1 }]);
    const under = parseScript(three.replace('- assets/leaf.jpg', '- assets/leaf.mp4').replace('- assets/drone.mp4\n', '- assets/drone.mp4\n\nTimeline: clip runs\n'));
    expect(ends(under, short({ 'assets/drone.mp4': 9, 'assets/leaf.mp4': 1 }))).toEqual([]); // row 2 is under row 1’s clip
    const collage = parseScript(three.replace('- assets/chart.png\n', '- assets/chart.png\n\nTimeline: collage\n').replace('- assets/leaf.jpg', '- assets/leaf.mp4'));
    expect(ends(collage, short({ 'assets/drone.mp4': 4, 'assets/leaf.mp4': 1 }))).toEqual([]);
  });

  it('only a sequence’s last picture runs on, never a collage', () => {
    const mid = parseScript(three.replace('- assets/drone.mp4', '- assets/drone.mp4\n- assets/sky.png\n\nTimeline: clip runs'));
    expect(layout(mid, len, clip).total).toBe(13);
    expect(layout(mid, len, clip).blocks[1].covered).toBeUndefined();
    const collage = parseScript(three.replace('- assets/drone.mp4', '- assets/sky.png\n- assets/drone.mp4\n\nTimeline: collage, clip runs'));
    expect(layout(collage, len, clip).blocks[1].covered).toBeUndefined();
  });
});

describe('moving a cut to a time (AS-28)', () => {
  const said = ['It', 'needs', 'water,', 'and', 'carbon'];
  it('turns the word cut at that line into a cut at a time, keeps the others', () => {
    // Three pictures: picture 2 on "water" (1.6 s), picture 3 at 3 s.
    expect(moveCut({ cuts: ['water'], at: [3] }, said, [0, 1.6, 3], 1, 1.24)).toEqual({ cuts: [], at: [1.2, 3] });
    expect(moveCut({ cuts: ['water'], at: [3] }, said, [0, 1.6, 3], 2, 3.5)).toEqual({ cuts: ['water'], at: [3.5] });
  });
  it('adds a cut at a time where the pictures only shared the time', () => {
    expect(moveCut({ cuts: [] }, said, [0, 2.5], 1, 2)).toEqual({ cuts: [], at: [2] });
  });
  it('keeps the equal shares before a dragged line where they are, so the cut lands on its own picture (review)', () => {
    expect(moveCut({ cuts: [] }, said, [0, 1.67, 3.33], 2, 4)).toEqual({ cuts: [], at: [1.7, 4] });
    expect(shots(['a', 'b', 'c'], 5, readChoices('cuts at 1.7 s 4 s'), null).map((s) => s.start)).toEqual([0, 1.7, 4]);
  });
  it('drops a cut at a time past the row’s end on the next change (review)', () => {
    expect(moveCut({ cuts: [], at: [7] }, said, [0, 2.5], 1, 2, 5)).toEqual({ cuts: [], at: [2] });
  });
  it('a cut repeated at one moment still leaves the next picture its share (review)', () => {
    expect(shots(['a', 'b', 'c', 'd'], 4, readChoices('cuts at 1 s 1 s 3 s'), null).map((s) => s.start)).toEqual([0, 1, 2, 3]);
  });
  it('says which cut drew each line', () => {
    expect(cutLines([0, 1, 1.6, 3], [1], 1)).toEqual([null, 'time', 0, null]);
  });
});

describe('pictureFiles', () => {
  it('shows a path listed twice in one row once, at its first line (KP-90)', () => {
    const row = rows(parseScript('# A\n\n## 1 <!-- id: aaaaa -->\nDialogue:\nHi.\n\nFiles:\n- assets/a.png\n- assets/b.png\n- assets/a.png\n'))[0];
    expect(pictureFiles(row).map((f) => f.path)).toEqual(['assets/a.png', 'assets/b.png']);
  });
});
