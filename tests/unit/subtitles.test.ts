import { describe, expect, it } from 'vitest';
import { HOW, combine, cueText, cut, fromTimeline, soundsLike, speed, subtitleFile, textOf, toLines, type Piece } from '../../src/lib/subtitles';
import type { Heard } from '../../src/lib/timeline';

// The example's rows, and a take of them as the mock-up heard it (CC-1).
const said = [
  { row: 1, words: 'Every leaf you have ever seen is running a tiny factory.'.split(' ') },
  { row: 2, words: 'It needs three simple ingredients: sunlight, water, and carbon dioxide.'.split(' ') },
  { row: 3, words: 'Inside each cell, tiny parts called chloroplasts catch the light.'.split(' ') },
];
const words = (text: string, from: number, each = 0.3): Heard => text.split(' ').map((w, i) => [w, from + i * each, from + i * each + each - 0.05]);
const heard: Heard = [
  ...words("Every leaf you've ever seen is running a tiny factory.", 0.4),
  ...words('It needs 3 simple ingredients sunlight water and carbon dioxide', 4.1),
  ...words("Inside each cell parts called Chloroplast's catch the light. Pretty neat, right?", 9.4),
];
const pieces = combine(said, heard);
const kinds = (p: Piece[]) => p.flatMap((x) => (x.kind === 'same' ? [] : [[x.kind, x.heard, x.script]]));

describe('lining the video up with the script', () => {
  it('keeps what was said, spelled as the script', () => {
    expect(kinds(pieces)).toEqual([
      ['diff', "you've", 'you have'],
      ['fix', '3', 'three'],
      ['diff', '', 'tiny'],
      ['diff', 'Pretty neat, right?', ''],
    ]);
    // Same words take the script's punctuation; the misheard "3" is spelled as the script; the reworded "you've" stays.
    const text = pieces.map(textOf).filter(Boolean).join(' ');
    expect(text).toContain("Every leaf you've ever seen");
    expect(text).toContain('It needs three simple ingredients: sunlight, water, and carbon dioxide.');
    expect(text).toContain('Inside each cell, parts called chloroplasts catch the light. Pretty neat, right?');
  });

  it('times each piece from when it was said; one not said takes the time where it would have been', () => {
    const tiny = pieces.find((p) => p.kind === 'diff' && p.script === 'tiny')!;
    expect(tiny.start).toBe(pieces[pieces.indexOf(tiny) - 1].end);
    expect(pieces[0].start).toBe(0.4);
  });

  it('a difference never runs across two rows', () => {
    const p = combine([{ row: 1, words: ['Hello', 'there.'] }, { row: 2, words: ['Next', 'row.'] }], words('Hello friends row.', 0));
    expect(p.filter((x) => x.kind === 'diff').map((x) => x.row)).toEqual([1, 2]);
  });

  it('with "spell as the script" off, what was heard is kept', () => {
    expect(combine(said, heard, false).find((p) => p.kind === 'fix')).toMatchObject({ use: 'heard' });
  });

  it('copes with nothing heard or no script', () => {
    expect(combine(said, []).every((p) => p.kind === 'diff' && !p.heard)).toBe(true);
    expect(combine([], words('Just talking.', 0)).map(textOf)).toEqual(['Just talking.']);
  });

  it('knows a word misheard from a word changed', () => {
    expect(soundsLike('chlorophyl', 'chlorophyll')).toBe(true);
    expect(soundsLike('21', 'twenty-one')).toBe(true);
    expect(soundsLike('cat', 'cap')).toBe(false); // short words must be the same
    expect(soundsLike('sugar', 'energy')).toBe(false);
  });
});

describe('cutting into subtitles', () => {
  const cues = cut(pieces, HOW);
  it('never across rows, ended by a sentence or a pause', () => {
    expect(cues.map((c) => cueText(pieces, c))).toEqual([
      "Every leaf you've ever seen is running a tiny factory.",
      'It needs three simple ingredients: sunlight, water, and carbon dioxide.',
      'Inside each cell, parts called chloroplasts catch the light.',
      'Pretty neat, right?',
    ]);
  });
  it('at least a second, at most seven, two frames apart', () => {
    for (const [i, c] of cues.entries()) {
      expect(c.end - c.start).toBeGreaterThanOrEqual(0.2);
      expect(c.end - c.start).toBeLessThanOrEqual(7);
      if (cues[i + 1]) expect(cues[i + 1].start - c.end).toBeGreaterThanOrEqual(0.079);
    }
  });
  it('a long row is split at a comma, within the room', () => {
    const long = 'When light falls on the leaf, the chloroplasts take its energy and use it, together with water from the roots, to make sugar.';
    const p = combine([{ row: 1, words: long.split(' ') }], words(long, 0, 0.25));
    const texts = cut(p, HOW).map((c) => cueText(p, c));
    expect(texts.length).toBeGreaterThan(1);
    for (const t of texts) expect(t.length).toBeLessThanOrEqual(84);
    expect(texts[0]).toMatch(/,$/);
  });
  it('two lines as even as can be, not ending on "the"', () => {
    expect(toLines('It needs three simple ingredients: sunlight, water, and carbon dioxide.', HOW)).toEqual(['It needs three simple ingredients:', 'sunlight, water, and carbon dioxide.']);
    expect(toLines('Short one.', HOW)).toEqual(['Short one.']);
    for (const [one] of [toLines('We walked all the way to the top of the hill to see the view', HOW)]) expect(one).not.toMatch(/ (the|of|to)$/);
  });
  it('says when one is too fast to read', () => {
    expect(speed('Pretty neat, right?', { from: 0, to: 0, start: 0, end: 1 })).toBeGreaterThan(17);
  });
});

describe('from the timeline (EX-5)', () => {
  it("is the script's words, timed", () => {
    const p = fromTimeline([{ row: 1, words: [{ word: 'Hello', start: 0 }, { word: 'there.', start: 0.5 }], end: 1.2 }, { row: 2, words: [{ word: 'Next.', start: 1.2 }], end: 2 }]);
    expect(cut(p, HOW).map((c) => [cueText(p, c), c.start])).toEqual([['Hello there.', 0], ['Next.', 1.2]]);
  });
});

describe('the file', () => {
  const c = [{ start: 0.4, end: 3.6, lines: ['Every leaf', 'is a factory.'] }, { start: 3661.25, end: 3662, lines: ['Later.'] }];
  it('SubRip', () => {
    expect(subtitleFile(c, 'srt')).toBe('1\n00:00:00,400 --> 00:00:03,600\nEvery leaf\nis a factory.\n\n2\n01:01:01,250 --> 01:01:02,000\nLater.\n');
  });
  it('WebVTT', () => {
    expect(subtitleFile(c, 'vtt')).toBe('WEBVTT\n\n00:00:00.400 --> 00:00:03.600\nEvery leaf\nis a factory.\n\n01:01:01.250 --> 01:01:02.000\nLater.\n');
  });
});

describe('hearing a long video in pieces', async () => {
  const { pieces } = await import('../../src/lib/hear');
  it('cuts at the quietest moment before each 30 s', () => {
    const rate = 100;
    const audio = new Float32Array(rate * 70).fill(0.5);
    audio.fill(0, 27 * rate, 27 * rate + 10); // a pause at 27 s
    const cuts = pieces(audio, rate);
    expect(cuts[0]).toEqual([0, 27 * rate + 5]);
    expect(cuts.at(-1)![1]).toBe(audio.length);
    for (let i = 1; i < cuts.length; i++) expect(cuts[i][0]).toBe(cuts[i - 1][1]);
  });
});
