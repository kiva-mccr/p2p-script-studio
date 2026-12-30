// Wiki pages to screen against (WL-2g, Kiva's picks and Go 2026-12-28): a style guide or wording rules, each rule on
// it a lesson without a comment, for the text copied to an assistant (lib/assist.ts), and which pages those are, kept for everyone in the
// picked folder: `.studio/screenpages/`, one file per change, the newest counts (docs/studio-folder.md).
import { randomId } from './files';
import { inTurn } from './inturn';
import { shelf } from './records';
import { frontOf, frontValue } from './script';
import { marked } from './shown';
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

// What the team rulebook (WL-6, lib/rulebook.ts) writes after a rule: how often it was raised and set aside.
const COUNTS = /\s*\(raised \d+(?: · set aside \d+)?\)/g;
const ITEM = /^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
// A line as plain words. Only marks in pairs are taken off (not `plain`, lib/shown.ts, which takes every * and $): a
// rule may be about the sign itself.
const flat = (text: string) => marked(text)
  .replace(/\[\[([^\]\n|]+)(?:\|([^\]\n]+))?\]\]/g, (_, to, as) => as ?? to)
  .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1')
  .replace(/(\*\*|__|~~|`)(?=\S)(.+?)\1/g, '$2')
  .replace(/(^|[^\w*])([*_])(?=[^\s*_])([^*_]*[^\s*_])\2(?![\w*])/g, '$1$3')
  .replace(/<\/?u>/g, '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** A wiki page as rules: every list item is one, with its code; headings and other words go along as they are.
 *  Pictures, calculators and front matter are left out. A line that goes on from an item is part of it. An item under
 *  another, or under a line ending in a colon ("Never say:"), carries that line's words: alone it could mean either way. */
export function rulesOf(page: Pick<Page, 'path' | 'title' | 'text'>): RulePage {
  const raw = bodyOf(page.text).split('\n');
  const shows = filesOn(raw);
  type Line = { text: string; rule: boolean; under: Line | null };
  const found: Line[] = [];
  let going = false; // the line before was an item, or went on from one
  let lead: Line | null = null; // the words over a list, when they end in a colon
  let open: { indent: number; line: Line }[] = []; // the items this one may sit under
  raw.forEach((line, i) => {
    if (shows[i] || !line.trim() || /^\s*(?:-{3,}|\*{3,}|_{3,}|`{3,}.*|~{3,}.*)$/.test(line)) return void (going = false);
    const heading = /^\s*#+\s+(.*?)\s*#*$/.exec(line);
    const item = heading ? null : ITEM.exec(line);
    if (going && !heading && !item) return void (found.at(-1)!.text += ` ${line}`);
    going = !!item;
    const next: Line = { text: heading?.[1] ?? item?.[2] ?? line, rule: !!item, under: null };
    if (item) {
      const indent = item[1].replace(/\t/g, '    ').length;
      open = open.filter((o) => o.indent < indent);
      next.under = open.at(-1)?.line ?? lead;
      open.push({ indent, line: next });
    } else {
      open = [];
      lead = !heading && /:\s*$/.test(flat(line)) ? next : null;
    }
    found.push(next);
  });
  const full = (l: Line): string => {
    const over = l.under ? full(l.under) : '';
    return over ? `${over}${over.endsWith(':') ? '' : ':'} ${flat(l.text)}` : flat(l.text);
  };
  const lines: string[] = [];
  const rules: Rule[] = [];
  found.forEach((l, i) => {
    const said = flat(l.text);
    if (!said || (!i && said.toLowerCase() === page.title.trim().toLowerCase())) return; // the title heads the page already
    if (!l.rule || (said.endsWith(':') && found.some((f) => f.under === l))) return void lines.push(l.rule ? full(l) : said);
    const text = full(l).replace(COUNTS, ''); // the team rulebook's counts change at each update; the rule doesn't
    const code = codeFor(text);
    lines.push(`[${code}] ${text}`);
    rules.push({ code, text, page: page.title, path: page.path });
  });
  return { title: page.title, path: page.path, lines, rules, words: words(lines.join(' ').replace(/\[L-\w{5}\] /g, '')) };
}

export const RULES_PAGE = 'Rules for the rules'; // the wiki page saying how rules are written (WL-10, lib/ruleguide.ts)
export const titled = (page: Pick<Page, 'title'>, title: string) => page.title.trim().toLowerCase() === title.toLowerCase();

/** The pages that can be picked: not a saved lesson (all of them are copied already), the brief itself, nor the rules
 *  for the rules, which are about rules and not scripts. */
export function pickable(pages: Page[], guide: string[]): Page[] {
  const brief = guide.map((path) => path.toLowerCase()); // Windows opens the brief whatever its capitals
  return pages.filter((p) => !brief.includes(p.path.toLowerCase()) && !titled(p, RULES_PAGE) && !frontValue(frontOf(p.text), 'comment'));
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
    // The newest not here whole yet (the shared folder is still bringing it in): a change on top of an older one, or
    // of nothing, would take everyone's picks away. It fails instead, and the person tries again.
    const name = (await shelved.names(root)).at(-1);
    const last = name ? await shelved.read(root, name) : null;
    if (name && !last) throw new Error('The picked pages are still being read.');
    const others = [...new Set(last?.pages ?? [])].filter((p) => p !== path);
    // Always later than the newest, or a change from a computer whose clock runs behind would never count.
    const when = new Date(Math.max(now.getTime(), (Date.parse(last?.when ?? '') || 0) + 1)).toISOString();
    await shelved.write(root, `${when.replace(/[-:.]/g, '')}_${randomId()}.json`, { v: 1, pages: on ? [...others, path] : others, who, when });
  });
}
