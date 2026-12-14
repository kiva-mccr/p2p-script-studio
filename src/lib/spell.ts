// The spell check's plain parts (SP-1, lib/spell.md): what the worker is asked and answers, and the text it is
// handed, with everything that isn't words blanked out so it is never underlined.
import { equationSpans } from './format';

/** One misspelled word: where it is in the field's text (UTF-16, as `slice` counts), and up to three fixes. */
export type Miss = { start: number; end: number; word: string; fixes: string[] };
/** What was picked on the card (screens/SpellMenu.svelte): a fix, Ignore, Add, or nothing. */
export type Picked = { fix: string } | 'ignore' | 'add' | null;
/** What the worker is asked: `words` are the script's own words (lib/words.ts), `dialect` the setting. */
export type Ask = { id: number; text: string; words: string[]; dialect: string };

export const DIALECTS = [
  ['british', 'British'],
  ['american', 'American'],
  ['australian', 'Australian'],
  ['canadian', 'Canadian'],
] as const;
export const SPELLING = 'spelling'; // the setting's key (Settings › This computer); British unless set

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

/** The miss the caret is in or touches (`at`, a place in the text), if any. */
export function missAt(misses: Miss[], at: number): Miss | null {
  return misses.find((m) => at >= m.start && at <= m.end) ?? null;
}
