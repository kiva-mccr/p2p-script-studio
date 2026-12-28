// Wiki pages to screen against (WL-2g, Kiva's picks and Go 2026-12-28): a style guide or wording rules, each rule on
// it a lesson without a comment, for the text copied to an assistant (lib/assist.ts), and which pages those are, kept for everyone in the
// picked folder: `.studio/screenpages/`, one file per change, the newest counts (docs/studio-folder.md).
import { randomId } from './files';
import { inTurn } from './inturn';
import { shelf } from './records';
import { frontOf, frontValue } from './script';
import { plain } from './shown';
import type { Page } from './wiki';
import { bodyOf, filesOn } from './wikilines';

/** One rule of a page: a list item, with the code the assistant names it by. */
export type Rule = { code: string; text: string; page: string; path: string };
/** A page as it is copied: its lines, each rule with its code. */
export type RulePage = { title: string; path: string; lines: string[]; rules: Rule[]; words: number };

// The same rule gets the same code each time it is copied, wherever it sits on the page; changed words, a new code.
function codeFor(text: string): string {
  let h = 0x811c9dc5;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return `L-${h.toString(36).padStart(5, '0').slice(-5)}`;
}

const ITEM = /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
// A line as plain words: a [[Page|words]] link as its words.
const flat = (text: string) => plain(text.replace(/\[\[([^\]\n|]+)(?:\|([^\]\n]+))?\]\]/g, (_, to, as) => as ?? to)).replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** A wiki page as rules: every list item is one, with its code; headings and other words go along as they are.
 *  Pictures, calculators and front matter are left out. A line that goes on from an item is part of it. */
export function rulesOf(page: Pick<Page, 'path' | 'title' | 'text'>): RulePage {
  const raw = bodyOf(page.text).split('\n');
  const shows = filesOn(raw);
  const found: { text: string; rule: boolean }[] = [];
  let going = false; // the line before was an item, or went on from one
  raw.forEach((line, i) => {
    if (shows[i] || !line.trim() || /^\s*(?:-{3,}|\*{3,}|_{3,}|`{3,}.*|~{3,}.*)$/.test(line)) return void (going = false);
    const heading = /^\s*#+\s+(.*?)\s*#*$/.exec(line);
    const item = heading ? null : ITEM.exec(line);
    if (going && !heading && !item) return void (found.at(-1)!.text += ` ${line}`);
    going = !!item;
    found.push({ text: heading?.[1] ?? item?.[1] ?? line, rule: !!item });
  });
  const lines: string[] = [];
  const rules: Rule[] = [];
  found.forEach(({ text, rule }, i) => {
    const said = flat(text);
    if (!said || (!i && said.toLowerCase() === page.title.trim().toLowerCase())) return; // the title heads the page already
    if (!rule) return void lines.push(said);
    const code = codeFor(said);
    lines.push(`[${code}] ${said}`);
    rules.push({ code, text: said, page: page.title, path: page.path });
  });
  return { title: page.title, path: page.path, lines, rules, words: words(found.map((f) => flat(f.text)).join(' ')) };
}

/** The pages that can be picked: not a saved lesson (all of them are copied already) nor the brief itself. */
export function pickable(pages: Page[], guide: string[]): Page[] {
  return pages.filter((p) => !guide.includes(p.path) && !frontValue(frontOf(p.text), 'comment'));
}

type Entry = { v: 1; pages: string[]; who: string; when: string };
// `.studio/screenpages/` of the picked folder: <time>_<random>.json, indented.
const shelved = shelf<Entry>({
  folder: 'screenpages',
  whole: (e) => e.v === 1 && typeof e.when === 'string' && Array.isArray(e.pages) && e.pages.every((p) => typeof p === 'string'),
});

async function newest(root: FileSystemDirectoryHandle): Promise<Entry | null> {
  for (const name of (await shelved.names(root)).reverse()) {
    const found = await shelved.read(root, name);
    if (found) return found;
  }
  return null;
}

/** The paths of the pages picked for the folder, in the order they were added. */
export const readPicked = async (root: FileSystemDirectoryHandle): Promise<string[]> => [...new Set((await newest(root))?.pages ?? [])];

const queue = inTurn();
/** Adds a page to the folder's picks, or takes it off, on top of what is there now: another person's change since
 *  this window opened is kept. */
export function pickPage(root: FileSystemDirectoryHandle, path: string, on: boolean, who: string, now = new Date()): Promise<void> {
  return queue(async () => {
    const last = await newest(root);
    const others = [...new Set(last?.pages ?? [])].filter((p) => p !== path);
    // Always later than the newest, or a change from a computer whose clock runs behind would never count.
    const when = new Date(Math.max(now.getTime(), (Date.parse(last?.when ?? '') || 0) + 1)).toISOString();
    await shelved.write(root, `${when.replace(/[-:.]/g, '')}_${randomId()}.json`, { v: 1, pages: on ? [...others, path] : others, who, when });
  });
}
