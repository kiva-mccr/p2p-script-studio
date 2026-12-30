// The spell check's plain parts (SP-1, lib/spell.md): what the worker is asked and answers, and the text it is
// handed, with everything that isn't words blanked out so it is never underlined.
import { equationSpans } from './format';

/** One misspelled word: where it is in the field's text (UTF-16, as `slice` counts), and up to three fixes. */
export type Miss = { start: number; end: number; word: string; fixes: string[] };
/** What was picked on the card (screens/SpellMenu.svelte): a fix, Ignore, Add, or nothing. */
export type Picked = { fix: string } | 'ignore' | 'add' | null;
/** What the worker is asked: `words` are the script's own words (lib/words.ts), `dialect` the setting. */
export type Ask = { id: number; text: string; words: string[]; dialect: string };
/** What it answers: null misses when this text couldn't be checked; `broken` when Harper can't run here at all. */
export type Answer = { id: number; misses: Miss[] | null; broken?: true };

export const DIALECTS = [
  ['both', 'British and American'],
  ['british', 'British'],
  ['american', 'American'],
  ['australian', 'Australian'],
  ['canadian', 'Canadian'],
] as const;
export const SPELLING = 'spelling'; // the setting's key (Settings › This computer)
export const USUAL = 'both'; // unless set: "colour" and "color" are both right (SP-3, the user, 2026-12-30)

/** The words both lists call misspelled, each with up to three fixes, the first list's before the second's. */
export function inBoth(first: Miss[], second: Miss[]): Miss[] {
  return first.flatMap((m) => {
    const same = second.find((o) => o.start === m.start && o.end === m.end);
    return same ? [{ ...m, fixes: [...new Set([...m.fixes, ...same.fixes])].slice(0, 3) }] : [];
  });
}

// Not words: a citation tag, a link's address, underline's tags and any bare web address. Equations are found as
// toHtml finds them (`equationSpans`), so a `$` in a link or a tag isn't taken for one.
const NOT_WORDS = [/ ?\[@[^\]\n]+\]/g, /\]\(https?:\/\/[^)\s]+\)/g, /<\/?u>/g, /https?:\/\/\S+/g];

/** The text with what isn't words turned into spaces, letter for letter, so every word keeps its place (EQ-4: an
 * equation's code is never underlined). */
export function blank(text: string): string {
  const out = text.split('');
  const wipe = (start: number, end: number) => {
    for (let i = start; i < end; i++) if (out[i] !== '\n') out[i] = ' ';
  };
  for (const q of equationSpans(text)) wipe(q.start - 1, q.end + 1); // with its dollars
  for (const re of NOT_WORDS) for (const m of text.matchAll(re)) wipe(m.index, m.index + m[0].length);
  return out.join('');
}

// In a Markdown box (the wiki, Planning, comments) also: `[[Page]]` links, inline and fenced code, a picture's or
// file's line, and front matter, as lib/livemd.ts reads them.
const NOT_WORDS_MD = [/\[\[[^\]\n]*\]\]/g, /`[^`\n]*`/g, /^```[^\n]*\n[\s\S]*?(^```|(?![\s\S]))/gm, /^\s*!\[[^\]\n]*\]\([^)\n]*\)\s*$/gm,
  /^---\n[\s\S]*?\n---(?=\n|$)/g];

/** `blank`, for a Markdown box. */
export function blankMarkdown(text: string): string {
  const out = blank(text).split('');
  for (const re of NOT_WORDS_MD) for (const m of text.matchAll(re)) for (let i = m.index; i < m.index + m[0].length; i++) if (out[i] !== '\n') out[i] = ' ';
  return out.join('');
}
