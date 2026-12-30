// Screening with an assistant (WL-2f, Kiva's Go 2026-12-28): the script, the team's lessons and a brief as one text
// a person copies into an assistant their workplace has approved, and the assistant's answer read back as flags.
// The app sends nothing itself. Kiva's rule: flags and a swap of a few words at most, never writing ("NO WRITING").

import type { Past } from './prescreen';
import type { Rule, RulePage } from './screenpages';
import type { Row } from './script';
import { shown } from './shown';

/** One flag from the assistant, as it is kept (lib/screening.ts): everything a card needs, as plain words. */
export type Note = {
  row: string; // the row's id
  words: string; // the row's words it is about ('' for the whole row)
  note: string; // what is wrong
  swap: string; // a few words to say instead ('' for none)
  lesson: string; // the lesson or the page's rule it goes by, in one line ('' for the screening editor's own read)
  path: string; // the wiki page of that lesson or rule ('' when it has none)
  page?: string; // that page's title, when the lesson is a rule on a picked page (WL-2g)
};
/** Something set aside with "Doesn't apply" (WL-5): an assistant's note, or one of the app's own matches (`lesson`, its id;
 *  `note`, the lesson's line, for one judged since WL-7). Also what was said to apply. `why`: the reason given. */
export type Aside = { row: string; words: string; note: string; lesson: string; why?: string };
export type Answer = { notes: Note[]; swaps: number; unread: number }; // `swaps`: left out for being too long

export const SWAP_WORDS = 8; // Kiva's pick 2026-12-28: "Short swaps, up to 8 words"
const NOTE_WORDS = 60; // a note longer than this is writing, not a flag
const MOST = 100;
export const GUIDE_PAGE = 'Screening guide'; // the wiki page that replaces the built-in brief

export const GUIDE = `Read as an editor screening a draft of a short educational video before people review it.
Look for: a row that tries to say more than one idea; words the audience may not know, left unexplained; a claim
with nothing on screen to show it; dialogue and on screen that say different things; a long or tangled sentence that
is hard to say aloud. Never flag words someone else is quoted as saying: a quote stays as they said it.`;

/** How a lesson is named in the copied text, and by the assistant in its answer: the same for a lesson whenever
 *  it is copied, so an answer still reads after more lessons are saved. */
export const codeOf = (p: Past) => `L-${p.id.replace(/[^a-z0-9]/gi, '').slice(-5).toLowerCase()}`;

// A row's words as they are copied: on one line, and with no | (the answer's fields are split on it).
const oneLine = (text: string) => text.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
// For finding quoted words in a row: as copied, and whatever the assistant did to the case and the quote marks.
export const loose = (text: string) => oneLine(text).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
/** Whether the row still has `words` (in its dialogue or on screen), as an assistant would quote them. */
export const hasWords = (row: Row, words: string) => loose(`${shown(row).said}\n${shown(row).seen}`).includes(loose(words));
const LETTER = '[\\p{L}\\p{N}]';
/** As `hasWords`, but never inside a longer word: "use" isn't in "because". */
export const hasWhole = (row: Row, words: string) =>
  new RegExp(`(?<!${LETTER})${loose(words).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!${LETTER})`, 'u').test(loose(`${shown(row).said}\n${shown(row).seen}`));
const EXAMPLE = 'ROW 2 | utilize | Plain words are easier to say aloud. | use | L-ab12c';

/** The text to copy. `pages`: the wiki pages picked to check against (WL-2g). `aside`, `elsewhere`: what was set aside in this script and in others (WL-5); `applied`, `appliedElsewhere`: what was said to apply (WL-7). `names`: each row's speaker goes with it. Who commented, files and notes never do. */
export function pack(o: { title: string; rows: Row[]; numbers: Map<string, number>; past: Past[]; guide: string; names: boolean; pages?: RulePage[]; aside?: Aside[]; elsewhere?: Aside[]; applied?: Aside[]; appliedElsewhere?: Aside[] }): string {
  const lessons = o.past.map((p) => `[${codeOf(p)}] ${oneLine(p.title)}${p.whole || p.fixed ? '' : ` (about the words “${oneLine(p.watch)}”)`}`);
  const rows = o.rows.flatMap((row) => {
    const { said, seen } = shown(row);
    if (!said.trim() && !seen.trim()) return [];
    const who = o.names && row.speaker ? ` (${oneLine(row.speaker)})` : '';
    return [`ROW ${o.numbers.get(row.id)}${who}\nDialogue: ${oneLine(said)}\nOn screen: ${oneLine(seen)}`];
  });
  const pages = o.pages ?? [];
  const also = pages.length
    ? `
   The team's own rules are lessons too. Skip one that can't be judged from the words alone (how a line is spoken,
   how long a picture stays up). A swap you offer must keep to them.`
    : '';
  // Never as "ROW 2 | …" lines: a whole chat pasted back would read them as flags.
  const on = (a: Aside) => (a.words ? `“${oneLine(a.words)}”` : 'the whole row');
  const why = (a: Aside) => (a.why ? ` Why: ${oneLine(a.why)}` : '');
  const inScript = (all: Aside[] = []) => all.flatMap((a) => {
    const row = o.rows.find((r) => r.id === a.row);
    const by = a.lesson && o.past.find((p) => p.id === a.lesson);
    if (!row || (a.lesson ? !by : a.words && !hasWords(row, a.words))) return [];
    return [by ? `[${codeOf(by)}] in row ${o.numbers.get(a.row)}${a.why ? `.${why(a)}` : ''}` : `On ${on(a)} in row ${o.numbers.get(a.row)}: ${oneLine(a.note)}${why(a)}`];
  });
  const elsewhere = (all: Aside[] = []) => all.map((a) => `On ${on(a)}: ${oneLine(a.note)}${why(a)}`);
  const here = inScript(o.aside);
  const fits = inScript(o.applied);
  const list = (lines: string[]) => [...new Set(lines)].join('\n');
  const judged = `${here.length ? `
ALREADY JUDGED: a person read these about this script and they don't apply. Don't flag them again.
${list(here)}
` : ''}${o.elsewhere?.length ? `
NOT A PROBLEM FOR THIS TEAM: flags set aside in other scripts. Don't raise the same kind of thing here, unless a lesson
above asks for it.
${list(elsewhere(o.elsewhere))}
` : ''}${fits.length ? `
JUDGED TO APPLY: a person read these about this script and they do apply. Flag them again while they still do.
${list(fits)}
` : ''}${o.appliedElsewhere?.length ? `
A PROBLEM FOR THIS TEAM: flags people agreed with in other scripts. Look for the same kind of thing here.
${list(elsewhere(o.appliedElsewhere))}
` : ''}`;
  return `You are screening a draft video script before people review it.

1. Check each row against the LESSONS below: things past reviews taught this team.${also}
2. Then read it as a screening editor, following the GUIDE.

Only flag problems. You may offer a swap of at most ${SWAP_WORDS} words for the words you flag. Never rewrite a row and
never write new script text. If a row is fine, say nothing about it.

Answer with one line per flag and nothing else, in this form:
ROW <number> | <the exact words from the row> | <what is wrong, in a sentence> | <a swap of at most ${SWAP_WORDS} words, or -> | <the lesson's code, or EDITOR>

Example:
${EXAMPLE}

LESSONS
${lessons.join('\n') || '(none saved yet)'}
${pages.map((p) => `\nLESSONS from “${oneLine(p.title)}”\n${p.lines.join('\n')}\n`).join('')}${judged}
GUIDE
${o.guide.trim() || GUIDE}

SCRIPT: ${oneLine(o.title)}

${rows.join('\n\n')}
`;
}

// What an assistant wraps a field in: quote marks, bold, code.
const bare = (field: string) => field.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().replace(/^[*_`"'“”‘’\s]+|[*_`"'“”‘’\s]+$/g, '');
const count = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** An assistant's answer as lines, one entry on each, also when it came as one block (WL-8). `head` finds where an
 *  entry starts, up to its first |. A head in the middle of a line starts a new one only where the entry before it is
 *  whole (it has its fields, or stops at a "-") or where only plain words come before it: a rule that ends in "NEW"
 *  stays in one piece. */
export function entries(text: string, head: RegExp): string[] {
  return text.split(/\r?\n/).flatMap((line) => {
    const out: string[] = [];
    let from = 0;
    for (const m of line.matchAll(head)) {
      const before = line.slice(from, m.index);
      const bars = before.split('|').length - 1;
      if (bars >= 3 || (bars ? /\|[\s*•\-–—]*[\-–—][\s*•\-–—]*$/.test(before) : !/[\p{L}\p{N}]$/u.test(before))) {
        out.push(before);
        from = m.index;
      }
    }
    return [...out, line.slice(from)];
  });
}
const FLAG = /\**ROW\s+#?\d+\**\s*\|/g;

/** The assistant's answer as flags. `rules`: every wiki page's, so an answer still reads after the
 *  picks change. `numbers`: the rows' numbers as they were when the text was copied, when known.
 *  Only lines in the asked form are read, as plain words: anything else it wrote
 *  is passed over, a swap over ${SWAP_WORDS} words is left out (its flag stays), and a line naming a row that isn't
 *  there, or with a note too long to be a flag, isn't read. */
export function readAnswer(text: string, rows: Row[], numbers: Map<string, number>, past: Past[], rules: Rule[] = []): Answer {
  const byNumber = new Map(rows.map((row) => [numbers.get(row.id), row]));
  const byCode = new Map<string, Pick<Note, 'lesson' | 'path' | 'page'>>();
  const known = (code: string, by: Pick<Note, 'lesson' | 'path' | 'page'>) => byCode.has(code.toLowerCase()) || byCode.set(code.toLowerCase(), by);
  for (const p of past) known(codeOf(p), { lesson: p.title, path: p.path });
  for (const r of rules) known(r.code, { lesson: r.text, path: r.path, page: r.page });
  const answer: Answer = { notes: [], swaps: 0, unread: 0 };
  const seen = new Set<string>();
  for (const line of entries(text, FLAG)) {
    if (line.trim().startsWith(EXAMPLE)) continue; // the instructions pasted back with the answer
    const m = /^[\s>*\-•\d.)`|]*\**ROW\s+#?(\d+)\**\s*\|(.*)$/i.exec(line);
    if (!m) {
      if (/^[\s>*\-•`|]*\**ROW\s*#?\d+\**\s*[-–:,&]/i.test(line)) answer.unread++; // "ROW 1-2 | …", "Row 3: …": a flag in another form
      continue;
    }
    const row = byNumber.get(Number(m[1]));
    const [words = '', note = '', swap = '', from = ''] = m[2].split('|').map(bare);
    if (!row || !note || count(note) > NOTE_WORDS || answer.notes.length >= MOST) {
      answer.unread++;
      continue;
    }
    const has = !!words && hasWords(row, words);
    const offered = /^[-–—]*$|^(none|n\/a)$/i.test(swap) ? '' : swap;
    const short = count(offered) <= SWAP_WORDS;
    if (!short) answer.swaps++;
    const by = byCode.get(/\bL-[a-z0-9]{1,5}\b/i.exec(from)?.[0].toLowerCase() ?? '') ?? { lesson: '', path: '' };
    const key = `${row.id}\n${has ? words.toLowerCase() : ''}\n${note.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    answer.notes.push({ row: row.id, words: has ? words : '', note, swap: short ? offered : '', ...by });
  }
  return answer;
}
