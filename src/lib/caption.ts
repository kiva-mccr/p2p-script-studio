// Text on the timeline's preview (SB-23, mock-up agreed by the user, 2026-12-07): the row's dialogue laid over the
// preview like a subtitle, its on-screen description as a title at the top, or both (SB-26, the user, 2026-12-08). One
// setting for everyone in the script, kept in its front matter (`preview text: dialogue`, `on screen` or
// `dialogue, on screen`; neither is no line), set from Write or Review.
import { clearMarks } from './format';
import { plainEquations } from './plaintex';
import { frontValue, setFrontValue } from './script';
import { dialogueWords } from './timeline';

export type Caption = { dialogue: boolean; onScreen: boolean };
const KEY = 'preview text';

// The line's values are a comma list; an unknown word is left out (so an unknown value alone is neither).
export function captionOf(front: string | null): Caption {
  const parts = frontValue(front, KEY).split(',').map((v) => v.trim());
  return { dialogue: parts.includes('dialogue'), onScreen: parts.includes('on screen') };
}

// Neither is written as no line at all; a front matter left empty is none (null), as `withShape`.
export function withCaption(front: string | null, caption: Caption): string | null {
  const value = [caption.dialogue && 'dialogue', caption.onScreen && 'on screen'].filter(Boolean).join(', ');
  if (value) return setFrontValue(front, KEY, value);
  return (front ?? '').split('\n').filter((l) => !l.startsWith(KEY + ':')).join('\n') || null;
}

// The dialogue's sentences, as word places in `dialogueWords` (so the take's heard times line up): a sentence ends on a
// word ending in . ! or ? (a closing quote or bracket after it allowed), or at the dialogue's end.
export function sentences(dialogue: string): { from: number; to: number }[] {
  const words = dialogueWords(dialogue);
  const out: { from: number; to: number }[] = [];
  let from = 0;
  words.forEach((w, i) => {
    if (/[.!?…]["'”’)\]]*$/.test(w) || i === words.length - 1) out.push({ from, to: i + 1 }), (from = i + 1);
  });
  return out;
}

export type Shown = { words: string[]; lit: number; said: number }; // lit: the word being said (-1 none); said: words before it

// What the caption shows of the dialogue. With the take's heard times (`spoken`, from lib/spoken.ts): the sentence
// of the word being said, or of the last word said (between words), that word lit. Without them, the whole dialogue,
// nothing lit: never placed by an estimate (the user's rule for lit words, AU-14).
export function dialogueShown(dialogue: string, spoken: { i: number; start: number; end: number }[], t: number): Shown {
  const words = dialogueWords(dialogue);
  if (!spoken.length) return { words, lit: -1, said: words.length };
  const now = spoken.find((w) => t >= w.start && t < w.end);
  const last = now ?? spoken.findLast((w) => w.start <= t) ?? spoken[0];
  const s = sentences(dialogue).find((x) => last.i >= x.from && last.i < x.to) ?? { from: 0, to: words.length };
  const lit = now ? now.i - s.from : -1;
  return { words: words.slice(s.from, s.to), lit, said: now ? lit : last.start <= t ? last.i - s.from + 1 : 0 };
}

// Equations are made plain text (lib/plaintex.ts): the preview and the video can't draw them, and their code would show.
export const onScreenShown = (text: string): string => clearMarks(plainEquations(text)).replace(/\s+/g, ' ').trim();
