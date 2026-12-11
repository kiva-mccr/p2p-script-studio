import { describe, expect, it } from 'vitest';
import { parseScript } from '../../src/lib/script';
import { layout } from '../../src/lib/timeline';
import { HOW } from '../../src/lib/subtitles';
import { rowLength, type Take } from '../../src/lib/voice.svelte';
import { textAt, videoText, type TextHow } from '../../src/lib/videotext';

const source = `# Intro

## 1 <!-- id: aaaaa -->
Dialogue:
Leaves catch light. They make sugar.

On screen:
A **sunlit** leaf.

Files:
- assets/leaf.jpg

## 2 <!-- id: bbbbb -->
Dialogue:
Roots drink water.

On screen:
Roots, no picture yet.
`;

// Row 1 has a heard take (4 s): each word half a second, from 0.5 s; row 2 none (read time).
const heard = 'Leaves catch light. They make sugar.'.split(' ').map((w, i): [string, number, number] => [w, 0.5 + i * 0.5, 0.9 + i * 0.5]);
const take: Take = { by: 'Sam', at: 0, seconds: 4, text: '', words: heard };
const takes = { aaaaa: take };

function made(text: TextHow) {
  const script = parseScript(source);
  const length = rowLength(takes, 150, () => undefined);
  return videoText(script, layout(script, length).blocks, length, takes, HOW, text);
}
const plainAt = (lines: { word: string }[][]) => lines.map((l) => l.map((w) => w.word).join(' '));

describe('text on the exported video (EX-30)', () => {
  it('cuts the dialogue into subtitles, as Export › Subtitles does, and the on-screen text only while pictures show', () => {
    const v = made({ dialogue: true, onScreen: true, lit: false });
    expect(v.subs.map((s) => plainAt(s.lines).join(' / '))).toEqual(['Leaves catch light. They make sugar.', 'Roots drink water.']);
    expect(v.titles).toEqual([{ start: 0, end: 4, parts: [{ text: 'A sunlit leaf.' }] }]); // marks left out; row 2 has no picture
    const now = textAt(v, 1);
    expect(now.title).toEqual([{ text: 'A sunlit leaf.' }]);
    expect(now.lines.flat().every((w) => w.tone === 'said')).toBe(true); // plain: every word white
    expect(textAt(v, 5).title).toEqual([]);
    expect(plainAt(textAt(v, 5).lines)).toEqual(['Roots drink water.']);
  });

  it('shows only what is ticked', () => {
    expect(made({ dialogue: false, onScreen: true, lit: false }).subs).toEqual([]);
    expect(made({ dialogue: true, onScreen: false, lit: false }).titles).toEqual([]);
  });

  it('lit: the word being said is yellow, those before white, after grey; never by estimate', () => {
    const v = made({ dialogue: true, onScreen: false, lit: true });
    const tones = (t: number) => textAt(v, t).lines.flat().map((w) => w.tone);
    expect(tones(1.1)).toEqual(['said', 'lit', 'later', 'later', 'later', 'later']); // "catch" is said 1.0 to 1.4
    expect(tones(1.45)).toEqual(['said', 'said', 'later', 'later', 'later', 'later']); // between words
    expect(tones(0.2)).toEqual([]); // the subtitle starts with its first word
    expect(textAt(v, 5).lines.flat().every((w) => w.tone === 'said')).toBe(true); // row 2: no take heard, plain
  });
});
