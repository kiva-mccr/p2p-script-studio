import { describe, expect, it } from 'vitest';
import { parseScript, type Row } from '../../src/lib/script';
import { layout } from '../../src/lib/timeline';
import { frameTime, frameWhere, frameWord, storyFrames } from '../../src/lib/storyboard';

// Row 1: a sequence cut on "running", its video running on under row 2. Row 2: one picture, then a hold. Row 3: a
// two-place collage whose right half switches on "chlorophyll". Row 4: no pictures, then a placeholder.
const source = `# Intro

## 1 <!-- id: aaaaa -->
Dialogue:
Every leaf is running a tiny factory.

On screen:
Push in on a leaf.

Files:
- assets/leaf.jpg
- assets/push-in.mp4

Timeline: cuts at "running", clip runs

## 2 <!-- id: bbbbb -->
Dialogue:
It needs sunlight and water.

Files:
- assets/icons.svg

Timeline: then hold 2 s

# Inside

## 3 <!-- id: ccccc -->
Dialogue:
Cells are packed with chlorophyll today.

Files:
- assets/zoom.svg
- assets/cell.png
- assets/page.png

Timeline: collage, same place assets/page.png, cuts at "chlorophyll"

## 4 <!-- id: ddddd -->
On screen:
A deep breath in the park.

Timeline: then placeholder 3 s "Seedling time-lapse"
`;

const script = parseScript(source);
const lengths: Record<string, number> = { aaaaa: 4, bbbbb: 4, ccccc: 4, ddddd: 3 };
const length = (row: Row) => ({ seconds: lengths[row.id], take: false });
const clip = (path: string) => (path.endsWith('push-in.mp4') ? 4 : undefined); // the video is 4 s long
const laid = layout(script, length, clip);
const frames = storyFrames(script, laid, length, clip);

describe('storyFrames', () => {
  it('makes one frame per cut, numbered in time order', () => {
    expect(frames.map((f) => f.n)).toEqual(frames.map((_, i) => i + 1));
    expect(frames.map((f) => f.start)).toEqual([...frames.map((f) => f.start)].sort((a, b) => a - b));
    expect(frames.map((f) => frameWhere(f))).toEqual([
      // row 2 starts under row 1's clip, then its own picture once the clip ends
      'Row 1', 'Row 1 · on “running”', 'Row 2', 'Row 2', 'Hold', 'Row 3', 'Row 3 · on “chlorophyll”', 'Row 4', 'Placeholder',
    ]);
    // The word alone, for the screen to hide under Cover (2026-12-17).
    expect(frames.map((f) => frameWord(f))).toEqual(['', 'running', '', '', '', '', 'chlorophyll', '', '']);
  });

  it('splits the words at the cuts, and names the section on its first frame', () => {
    const [first, second] = frames;
    expect(first.section).toBe('Intro');
    expect(first.words).toBe('Every leaf is');
    expect(second.word).toBe('running');
    expect(second.words).toBe('running a tiny factory.');
    expect(second.section).toBe('');
    expect(first.screen).toBe('Push in on a leaf.');
    expect(frames.find((f) => f.row === 3)!.section).toBe('Inside');
  });

  it('shows a video running on into the next row', () => {
    const on = frames.find((f) => f.row === 2 && f.runsOn)!;
    expect(on.pics[0].path).toBe('assets/push-in.mp4');
    expect(on.pics[0].at).toBeGreaterThan(0); // as far in as it has played
    expect(on.file).toMatch(/^push-in\.mp4 runs on · /);
  });

  it('gives a hold its own frame', () => {
    const hold = frames.find((f) => f.where === 'hold')!;
    expect(hold.seconds).toBeCloseTo(2);
    expect(hold.words).toBe('');
    expect(hold.file).toBe('Hold on icons.svg · 2 s');
  });

  it('marks the one place of a collage that switches, with its name and in words', () => {
    const row3 = frames.filter((f) => f.row === 3 && f.pics.length === 2);
    expect(row3).toHaveLength(2);
    expect(row3[0].changed).toEqual([]);
    expect(row3[0].places).toEqual(['Left half', 'Right half']);
    expect(row3[1].changed).toEqual([1]);
    expect(row3[1].change).toBe('Right half switches: cell.png → page.png. Left half stays.');
    expect(row3[1].file).toMatch(/^2 page\.png · /);
    expect(row3[1].words).toBe('chlorophyll today.');
  });

  it('draws a row with no pictures and a placeholder as cards', () => {
    const cards = frames.filter((f) => f.card);
    expect(cards.map((f) => f.card)).toEqual(['A deep breath in the park.', 'Seedling time-lapse']);
    expect(cards[1].where).toBe('placeholder');
    expect(cards[1].file).toBe('Placeholder · 3 s');
    expect(cards[0].find).toEqual([]);
  });

  it('lists what a card’s row still has to find, as the video’s cards do (#227)', () => {
    const found = storyFrames(script, laid, length, clip, (row) => (row.id === 'ddddd' ? ['Park b-roll'] : []));
    const card = found.find((f) => f.card && f.where === 'row')!;
    expect(card.find).toEqual(['Park b-roll']);
    expect(card.file).toBe('Still to find · 3 s');
  });
});

describe('frameTime', () => {
  it('reads to a tenth only when not on a second', () => {
    expect(frameTime(0)).toBe('0:00');
    expect(frameTime(1.6)).toBe('0:01.6');
    expect(frameTime(65)).toBe('1:05');
  });
});
