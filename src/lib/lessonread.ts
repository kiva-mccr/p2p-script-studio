// A lesson's page read back into its parts (WL-3), so the wiki can show it as the comment it came from: the reader of
// what `lessonPage` (lib/lessons.ts) writes. A page changed by hand past that shape is null, and shows as text.

import { frontOf, frontValue } from './script';
import { plain } from './shown';
import type { Page } from './wiki';

const FOLDER = 'Lessons/'; // as lib/lessons.ts

/** A page in the wiki's Lessons folder. */
export const isLesson = (path: string) => path.startsWith(FOLDER);

export type LessonParts = {
  script: string;
  n: string; // the row's number when saved, '' when it was deleted
  saved: string; // "2026-12-21"
  row: { name: string; text: string }[]; // the row's fields as they were, by name; Markdown
  field: string; // the one the comment was on: "Dialogue"
  who: string;
  quote: string; // the words it was about, '' for a whole row
  replace: string | null; // a suggestion's new words
  text: string;
  files: string;
  replies: { who: string; text: string }[];
  ended: string; // "Resolved by Ana, 2026-12-21."
  more: string; // sections someone added, as typed
};

const quoted = (lines: string[]) => lines.map((l) => l.replace(/^> ?/, '')).join('\n');

/** The parts of a lesson's page, or null when any of it isn't as it was written (nothing on the page may be left out). */
export function readLesson(page: string): LessonParts | null {
  const text = page.replace(/\r\n?/g, '\n');
  const front = frontOf(text);
  if (!front || !frontValue(front, 'comment')) return null;
  const [head, ...sections] = text.slice(text.indexOf('\n---', 3) + 4).split(/\n(?=## )/);
  if (!/^\s*# .*\s*$/.test(head)) return null;
  const known = new Map<string, string>();
  const more: string[] = [];
  for (const s of sections) {
    const end = s.indexOf('\n');
    const name = (end < 0 ? s : s.slice(0, end)).slice(3).trim();
    if (['The row', 'The comment', 'Replies', 'How it ended'].includes(name) && !known.has(name)) known.set(name, end < 0 ? '' : s.slice(end).trim());
    else more.push(s.trim());
  }
  // Only its one sentence is how it ended: whatever was typed after it is someone's own.
  const [ended = '', ...after] = (known.get('How it ended') ?? '').split('\n');
  const added = after.join('\n').trim();
  if (added) more.unshift(added);
  const n = frontValue(front, 'row');
  const parts: LessonParts = {
    script: frontValue(front, 'script'), n: /^\d+$/.test(n) ? n : '', saved: frontValue(front, 'saved'), row: [], field: frontValue(front, 'field'),
    who: '', quote: '', replace: null, text: '', files: '', replies: [], ended, more: more.join('\n\n'),
  };

  const [from, ...fields] = (known.get('The row') ?? '').split('\n').filter((l) => l.trim());
  if (!/^From \*\*.*\*\*, (?:row \d+|a row since deleted)\.$/.test(from ?? '')) return null;
  for (const l of fields) {
    const m = /^- \*\*(Speaker|Dialogue|On screen|Images & files|As it was):\*\* (.*)$/.exec(l);
    if (!m || parts.row.some((f) => f.name === m[1])) return null;
    parts.row.push({ name: m[1], text: m[2] });
  }

  const [said, ...rest] = (known.get('The comment') ?? '').split('\n');
  const swap = /^\*\*(.*?)\*\* suggested replacing “(.*)” with “(.*)” \([^()]*\)\.$/.exec(said);
  const on = /^\*\*(.*?)\*\* commented (?:on “(.*)” \([^()]*\)|on the row's timeline|\([^()]*\)):$/.exec(said);
  if (swap) [, parts.who, parts.quote, parts.replace] = swap;
  else if (on) [parts.who, parts.quote] = [on[1], on[2] ?? ''];
  else return null;
  const words = rest.filter((l) => l.startsWith('>'));
  const other = rest.filter((l) => l.trim() && !l.startsWith('>'));
  if (other.length > 1 || (other[0] && !other[0].startsWith('Files: '))) return null;
  parts.text = quoted(words);
  parts.files = other[0]?.slice('Files: '.length) ?? '';

  for (const l of (known.get('Replies') ?? '').split('\n').filter((r) => r.trim())) {
    const m = /^- \*\*(.*?):\*\* ?(.*)$/.exec(l);
    if (!m) return null;
    parts.replies.push({ who: m[1], text: m[2] });
  }
  return parts;
}

/** The commented words marked in the row's words: [before, the words, after], each Markdown, or null when they can't
 *  be. Cut where the formatting stays whole; else the row's plain words, but never an equation's bare code. */
export function marksIn(text: string, quote: string): [string, string, string] | null {
  const cut = (all: string, words: string): [string, string, string] | null => {
    const at = words ? all.indexOf(words) : -1;
    return at < 0 ? null : [all.slice(0, at), words, all.slice(at + words.length)];
  };
  const words = quote.replace(/\s*\n\s*/g, ' ').trim();
  const whole = cut(text, words);
  const bare = (s: string) => plain(s).replace(/\s+/g, '');
  if (whole && whole.map(bare).join('') === bare(text) && whole.every((s) => (s.match(/\$/g) ?? []).length % 2 === 0)) return whole;
  return text.includes('$') ? null : cut(plain(text), plain(words));
}

/** The wiki's lessons, the last saved first. */
export function lessonsOf(pages: Page[]): Page[] {
  const saved = (p: Page) => frontValue(frontOf(p.text), 'saved');
  return pages.filter((p) => isLesson(p.path)).map((p) => ({ p, at: saved(p) }))
    .sort((a, b) => b.at.localeCompare(a.at) || b.p.edited - a.p.edited).map(({ p }) => p);
}

/** Where a lesson came from and when, for under its title ("How Photosynthesis Works, row 4 · Dec 21"): the script's
 *  title, which Feedback's Cover hides, apart from the app's words after it (", row 4 · Dec 21"). */
export function lessonFrom(page: string, now = new Date()): { script: string; rest: string } {
  const front = frontOf(page);
  const [script, n, saved] = ['script', 'row', 'saved'].map((k) => frontValue(front, k));
  const row = script && /^\d+$/.test(n) ? `, row ${n}` : '';
  return { script, rest: `${row}${script && saved ? ' · ' : ''}${dayIn(saved, now)}` };
}

const DAY = /\b(\d{4})-(\d\d)-(\d\d)\b/g;
/** "2026-12-21" as "Dec 21" (and the year if not this one), anywhere in `text`. */
export const dayIn = (text: string, now = new Date()): string => text.replace(DAY, (as, y, m, d) => {
  const date = new Date(+y, +m - 1, +d);
  return isNaN(+date) ? as : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: +y === now.getFullYear() ? undefined : 'numeric' });
});
