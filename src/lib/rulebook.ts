// The team rulebook (WL-6, Kiva's picks and Go 2026-12-29; mock-up https://claude.ai/artifact/GbkkqwCUVqdKvhVRweGUJk):
// one wiki page of rules an assistant the workplace approves keeps up to date from every comment that ended, in every
// script of the folder. A person copies the rulebook and the comments ended since the last update, pastes the
// assistant's answer back, and ticks each change before it is saved. The app sends nothing and writes no script text.
// See rulebook.md.
import { entries, loose, type Aside } from './assist';
import { listNotes, threads, type Thread } from './comments';
import { randomId } from './files';
import { findScript, listScripts } from './folder';
import type { Flag } from './notelearn';
import { readHides, type Decided } from './prescreenhides';
import { shelf } from './records';
import { notesOf } from './screening';
import { rulesOf, type Rule } from './screenpages';
import { newPageName, pageThere, readPage, saveVersion, writePage, type Page } from './wiki';

export const BOOK = 'Team rulebook'; // the wiki page's title
export const MOST = 150; // comments in one copy: the rest go in the next
const RULE_WORDS = 40; // longer is writing, not a rule

/** A comment or suggestion that ended, as it is copied, or a lesson or an assistant's note someone said applies or
 *  doesn't, with why (WL-7: `rule` is the lesson it went by, `text` what the note said, `replies` the reason). Never
 *  who made it or decided it. */
export type Ended = {
  id: string; script: string; quote: string; was: string; text: string;
  how: 'resolved' | 'accepted' | 'rejected' | 'applies' | 'aside'; replace: string; replies: string[]; when: string; rule?: string;
};
/** Something behind a suggested change, as the tick list's popup says it (screens/BookChange.svelte). */
export type Behind = { id: string; head: string; quote: string; said: string[]; end: string; more: string };
export const behindOf = (e: Ended): Behind => ({
  id: e.id, head: e.script, quote: e.quote, end: ENDED[e.how], more: e.replies.join(' · '),
  said: [e.text || e.rule || '', e.replace ? `Suggested “${e.replace}”` : ''].filter(Boolean),
});
/** How often the assistant's notes that went by a rule were decided on, and how many of those were set aside
 *  or said to apply. */
export type Count = { raised: number; aside: number; applied?: number };
/** A change the assistant suggests: a new rule, or one of the rulebook's reworded. `from`: the comments' numbers. */
export type Change = { kind: 'new' | 'change'; code: string; was: string; rule: string; not: string; from: number[] };

const WORDS = ['dialogue', 'on_screen'] as const;
const oneLine = (text: string) => text.replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
const count = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** The comments and suggestions among `all` that ended: resolved, accepted or rejected, and not deleted. */
export function endedIn(all: Thread[], script: string): Ended[] {
  return all.flatMap((t) => {
    const c = t.comment;
    if (!t.resolved || t.deleted || (c.kind !== 'comment' && c.kind !== 'suggestion')) return [];
    const text = c.text?.trim() ?? '';
    if (!text && c.kind !== 'suggestion') return [];
    // The row's words only: never the speaker's name or the files (names and paths stay in the folder).
    const was = c.field === 'files' ? '' : (c.line ?? WORDS.map((f) => c.cells?.[f] ?? '').filter((v) => v.trim()).join(' / '));
    const replies = t.replies.filter((r) => !r.deleted && r.text?.trim()).map((r) => oneLine(r.text!));
    return [{ id: c.id, script, quote: oneLine(c.quote ?? ''), was: oneLine(was), text: oneLine(text), how: t.decision ?? 'resolved', replace: oneLine(c.replace ?? ''), replies, when: t.done ?? c.when }];
  });
}

/** What was said about lessons and notes in a script, with a reason: the bare ones only count (`Count`). */
export function judgedIn(ends: Iterable<Decided>, notes: Map<string, Flag>, script: string): Ended[] {
  return [...ends].flatMap((h) => {
    const said = h.applied ?? (h.how ? undefined : h);
    if (!said?.why?.trim()) return [];
    const f = notes.get(h.lesson)?.row === h.row ? notes.get(h.lesson) : undefined; // on another row it is the lesson saved from it
    const rule = f ? f.lesson : (said.title ?? '');
    if (!f && !rule) return [];
    return [{ id: `${h.lesson} ${h.row} ${said.when}`, script, quote: oneLine(f ? f.words : (said.words ?? '')), was: '', text: oneLine(f?.note ?? ''), how: h.applied ? 'applies' as const : 'aside' as const, replace: '', replies: [oneLine(said.why)], when: said.when, rule }];
  });
}

/** The exceptions offered first in a rule's "Not when" (WL-9): most often what a team's "doesn't apply" comes to. */
export const EXCEPTIONS = ["someone else's quoted words", 'a short line said for effect', 'a comparison, like “just like a sponge”', 'a name or a title', 'the row has no words on screen'];

/** The other exceptions the rulebook's rules already have, each once, as the page reads. */
export function exceptionsOf(rules: Rule[]): string[] {
  const had = new Map<string, string>();
  for (const r of rules) {
    const not = /\bNot when: (.+)$/.exec(r.text)?.[1].trim();
    if (not && !EXCEPTIONS.some((e) => loose(e) === loose(not))) had.set(loose(not), not);
  }
  return [...had.values()];
}

/** How each comment ended, in the copy and in the tick list's popup. */
export const ENDED = { resolved: 'resolved', accepted: 'suggestion accepted', rejected: 'suggestion rejected', applies: 'a person said it applies', aside: "a person said it doesn't apply" };
const judged = (e: Ended) => e.how === 'applies' || e.how === 'aside';
export const GUIDE_EXAMPLE = 'NEW | Name the kind of row a rule is about. | - | P2 P9'; // lib/ruleguide.ts's
const EXAMPLE = 'NEW | Give every chart a title that says its point. | - | C2 C9';

/** The text a person copies into the assistant: the instructions (`guide`: how to write a rule, lib/ruleguide.ts), the rulebook with its counts, what was set aside,
 *  and the comments numbered C1, C2… in the order given. */
export function bookPack(o: { guide: string[]; rules: Rule[]; counts: Map<string, Count>; aside: Aside[]; ended: Ended[] }): string {
  const rules = o.rules.map((r) => {
    const c = o.counts.get(r.code);
    return `[${r.code}] ${oneLine(r.text)}${c?.raised ? ` (raised ${c.raised}, ${c.applied ? `said to apply ${c.applied}, ` : ''}set aside ${c.aside})` : ''}`;
  });
  // One of the app's own matches, or one with a reason, is not listed here: with a reason it is a review below.
  const aside = [...new Set(o.aside.filter((a) => !a.lesson && !a.why).map((a) => `- On ${a.words ? `“${oneLine(a.words)}”` : 'the whole row'}: ${oneLine(a.note)}`))];
  const byRule = new Map(o.rules.map((r) => [r.text, r.code]));
  const ended = o.ended.map((e, i) => judged(e) ? [
    `C${i + 1}. In “${oneLine(e.script)}”, ${e.quote ? `on “${e.quote}”` : 'on the whole row'}`,
    ...(e.text ? [`   The assistant's note: ${e.text}`] : []),
    ...(e.rule ? [`   By the ${byRule.has(e.rule) ? `rule [${byRule.get(e.rule)}]` : `lesson “${oneLine(e.rule)}”`}`] : []),
    `   Ended: ${ENDED[e.how]}. Why: ${e.replies.join(' ')}`,
  ].join('\n') : [
    `C${i + 1}. In “${oneLine(e.script)}”, ${e.quote ? `on “${e.quote}”` : 'on the whole row'}${e.was && e.was !== e.quote ? ` in: “${e.was}”` : ''}`,
    ...(e.text ? [`   Comment: ${e.text}`] : []),
    ...(e.how !== 'resolved' || e.replace ? [`   Suggested: “${e.replace}” in place of “${e.quote}”`] : []),
    `   Ended: ${ENDED[e.how]}${e.replies.length ? `. Replies: ${e.replies.map((r) => `“${r}”`).join(' ')}` : ''}`,
  ].join('\n'));
  return `You keep a team's REVIEW RULEBOOK: short rules learnt from how this team reviews educational video scripts,
so an assistant can catch the same problems in new scripts before people review them.

Update it with the NEW REVIEWS below, in small edits. Never start over and never drop a rule.
- NEW: a rule for a kind of problem the team raised that no rule covers.
- CHANGE: a rule the reviews refine, or one that needs a "not when" from comments rejected, set aside or answered
  with a reason. Keep what it means.
- Some reviews are lessons or the assistant's own notes that a person said apply, or don't, and why. One that doesn't
  apply may need a "not when" on its rule; one that applies with no rule behind it may be a rule that is missing.
- Never write script text.

HOW THIS TEAM WANTS RULES WRITTEN
${o.guide.map((g) => `- ${oneLine(g)}`).join('\n')}

Answer with one line per change and nothing else, in this form:
NEW | <the rule, one sentence> | <not when, or -> | <the comments it comes from, like C3 C7>
CHANGE | <the rule's code> | <the rule, reworded or as it was> | <not when, or -> | <the comments it comes from>

Example:
${EXAMPLE}

RULEBOOK (with how often the assistant raised each rule, and how often that was set aside)
${rules.join('\n') || '(none yet)'}
${aside.length ? `\nSET ASIDE: the assistant's notes people said don't apply\n${aside.join('\n')}\n` : ''}
NEW REVIEWS
${ended.join('\n')}
`;
}

// What an assistant wraps a field in: quote marks, bold, code.
const WRAPS: [string, string][] = [['**', '**'], ['*', '*'], ['_', '_'], ['`', '`'], ['"', '"'], ["'", "'"], ['“', '”'], ['‘', '’'], ['<', '>']];
function bare(field: string): string {
  let f = field.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  for (let again = true; again; ) {
    again = false;
    for (const [a, b] of WRAPS) {
      // Only a pair that wraps the whole field, and only when nothing inside opens or closes the same mark.
      if (f.length > a.length + b.length && f.startsWith(a) && f.endsWith(b) && !f.slice(a.length, -b.length).includes(a) && !f.slice(a.length, -b.length).includes(b)) {
        f = f.slice(a.length, -b.length).trim();
        again = true;
      }
    }
  }
  return f;
}
const CHANGES = /\**(?:NEW|CHANGE)\**\s*\|/g; // capitals only: a rule may say "new"
const FORM = /^the (?:rule|instruction)(?:'s code|, one sentence)$/;
const none = (field: string) => /^[-–—]*$|^(none|n\/a)$/i.test(field);

/** The assistant's answer as changes, read as plain words, line by line or as one block (`entries`): only lines in the asked form count. A rule
 *  over ${RULE_WORDS} words, a CHANGE naming no rule of the book, or a change from no comment copied isn't read. */
export function readChanges(text: string, rules: Rule[], copied: number, mark: 'C' | 'P' = 'C'): { changes: Change[]; unread: number } {
  const byCode = new Map(rules.map((r) => [r.code.toLowerCase(), r]));
  const out = { changes: [] as Change[], unread: 0 };
  const seen = new Set<string>();
  for (const line of entries(text, CHANGES)) {
    if (line.trim().startsWith(EXAMPLE) || line.trim().startsWith(GUIDE_EXAMPLE)) continue;
    const m = /^[\s>*\-•\d.)`|]*\**(NEW|CHANGE)\**\s*\|(.*)$/i.exec(line);
    if (!m) continue;
    const fields = m[2].split('|').map(bare);
    if (FORM.test(fields[0])) continue; // the form itself, when the whole copy is pasted back
    const kind = m[1].toLowerCase() as Change['kind'];
    const [code, rule = '', not = '', from = ''] = kind === 'new' ? ['', ...fields] : fields;
    const by = kind === 'change' ? byCode.get(/\bL-[a-z0-9]{1,5}\b/i.exec(code)?.[0].toLowerCase() ?? '') : undefined;
    const nums = [...new Set([...from.matchAll(mark === 'C' ? /\bC(\d+)\b/gi : /\bP(\d+)\b/gi)].map((x) => Number(x[1])).filter((n) => n >= 1 && n <= copied))];
    if (!rule || count(rule) > RULE_WORDS || count(not) > RULE_WORDS || (kind === 'change' && !by) || !nums.length) {
      out.unread++;
      continue;
    }
    const key = `${by?.code ?? ''}\n${loose(rule)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.changes.push({ kind, code: by?.code ?? '', was: by?.text ?? '', rule, not: none(not) ? '' : not, from: nums });
  }
  return out;
}

const ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/;
const SUFFIX = /\s*_\(raised \d+(?: · set aside \d+)?\)_\s*$/;
const itemText = (c: Pick<Change, 'rule' | 'not'>) => `- ${c.rule}${c.not ? `\n  Not when: ${c.not}` : ''}`;
const suffix = (c?: Count) => (c?.raised ? ` _(raised ${c.raised} · set aside ${c.aside})_` : '');

/** The page with the ticked changes made, and each rule's counts put after it. A changed rule that can't be found
 *  on the page any more (edited meanwhile) is added as a new one. */
export function applyChanges(page: string | null, changes: Change[], counts: Map<string, Count>): string {
  const lines = (page ?? `# ${BOOK}\n\nRules learnt from the comments that ended, kept up to date from Export / Share › Screen with an assistant › Update the rulebook. Edit them like any page.\n`).replace(/\s+$/, '').split('\n');
  // The page's list items, each with the lines that go on from it, and its rule's code as screening sees it.
  // The code is the whole page's (a lead-in line ending in ":" is part of the rule), found by the item's own words.
  const whole = rulesOf({ path: '', title: BOOK, text: lines.join('\n') }).rules;
  let from = 0;
  const spans: { at: number; end: number; code: string; over: string }[] = []; // `over`: the words of the line it sits under
  lines.forEach((line, i) => {
    if (!ITEM.test(line)) return;
    let end = i + 1; // the lines that go on from it, indented or not, as screening reads them
    while (end < lines.length && lines[end].trim() && !/^\s*#/.test(lines[end]) && !ITEM.test(lines[end].trim())) end++;
    const own = rulesOf({ path: '', title: '', text: lines.slice(i, end).join('\n') }).rules[0]?.text ?? '';
    const k = own ? whole.findIndex((r, j) => j >= from && (r.text === own || r.text.endsWith(` ${own}`))) : -1;
    if (k >= 0) from = k + 1;
    spans.push({ at: i, end, code: whole[k]?.code ?? '', over: k < 0 ? '' : whole[k].text.slice(0, whole[k].text.length - own.length) });
  });
  const changed = new Map(changes.filter((c) => c.kind === 'change').map((c) => [c.code, c]));
  const out: string[] = [];
  let next = 0;
  for (const s of spans) {
    out.push(...lines.slice(next, s.at));
    const c = changed.get(s.code);
    if (c) changed.delete(s.code);
    // The assistant saw the rule with the words over it: they are on the page already.
    const rule = c && s.over && c.rule.toLowerCase().startsWith(s.over.toLowerCase()) ? c.rule.slice(s.over.length) : c?.rule;
    const indent = /^\s*/.exec(lines[s.at])![0];
    const item = c ? itemText({ rule: rule!, not: c.not }).split('\n').map((l) => indent + l) : lines.slice(s.at, s.end);
    item[0] = item[0].replace(SUFFIX, '') + suffix(counts.get(s.code));
    out.push(...item);
    next = s.end;
  }
  out.push(...lines.slice(next));
  const added = [...changes.filter((c) => c.kind === 'new'), ...changed.values()];
  // Under a line such as "Never:" a new rule would mean the opposite: it gets a heading of its own.
  if (added.length && rulesOf({ path: '', title: BOOK, text: `${out.join('\n')}\n- x` }).rules.at(-1)?.text !== 'x') out.push('', '## More rules', '');
  if (added.length) out.push(...(spans.length ? [] : ['']), ...added.flatMap((c) => itemText(c).split('\n')));
  return `${out.join('\n')}\n`;
}

/** Saves the ticked changes to a wiki page (the rulebook, or the rules for the rules), its text as it was kept among
 *  its versions. `next` makes the new text from the old, null when there is no page yet. Gives the page's path, and
 *  the way back: a new page goes back to its title alone. */
export async function updatePage(root: FileSystemDirectoryHandle, page: Page | null, title: string, pages: Page[], who: string, next: (was: string | null) => string): Promise<{ path: string; back: () => Promise<void> }> {
  const path = page?.path ?? newPageName(title, pages.map((p) => p.path));
  const was = await readPage(root, path);
  // Never write over a page that couldn't be read: the list leaves one out too, so `page` may be null for it.
  if (was === null && (page || (await pageThere(root, path)))) throw new Error('unread');
  if (was !== null) await saveVersion(root, path, was, who);
  await writePage(root, path, next(was));
  return { path, back: async () => void (await writePage(root, path, was ?? `# ${title}\n`)) };
}

/** What a person did with one suggested rule (WL-10): `kept` or turned down, `saved` when they reworded it first,
 *  `why` they turned it down when they said. `from`: the ids of the comments behind it. */
export type RulePick = Omit<Change, 'code' | 'from'> & { from: string[]; kept: boolean; saved?: { rule: string; not: string }; why?: string };
/** A pick with the file it is kept in. */
export type Picked = RulePick & { file: string };
// `learnt`: the files whose picks an update of the rules for the rules has taken in.
type Taken = { v: 1; comments: string[]; picks?: RulePick[]; learnt?: string[]; who: string; when: string };
const isPick = (p: RulePick) => !!p && typeof p.rule === 'string' && typeof p.kept === 'boolean' && Array.isArray(p.from);
// `.studio/rulebook/` of the picked folder: one file per update saved, naming the comments it took in.
const shelved = shelf<Taken>({
  folder: 'rulebook',
  whole: (t) => t.v === 1 && typeof t.when === 'string' && Array.isArray(t.comments) && t.comments.every((c) => typeof c === 'string'),
});

/** Every comment an update has taken in so far, and the picks the rules for the rules haven't learnt from yet,
 *  oldest first. */
export async function takenIn(root: FileSystemDirectoryHandle): Promise<{ comments: Set<string>; picks: Picked[] }> {
  const all = await shelved.readAll(root);
  const learnt = new Set(all.flatMap(([, t]) => (Array.isArray(t.learnt) ? t.learnt : [])));
  return {
    comments: new Set(all.flatMap(([, t]) => t.comments)),
    picks: all.flatMap(([file, t]) => (learnt.has(file) || !Array.isArray(t.picks) ? [] : t.picks.filter(isPick).map((p) => ({ ...p, file })))),
  };
}

/** Keeps that these comments were taken into the rulebook, and what was picked; or that these files' picks were
 *  `learnt` from. Gives the file's name, for Undo. */
export async function addTaken(root: FileSystemDirectoryHandle, took: { comments?: string[]; picks?: RulePick[]; learnt?: string[] }, who: string, now = new Date()): Promise<string> {
  const name = `${now.toISOString().replace(/[-:.]/g, '')}_${randomId()}.json`;
  const { comments = [], picks, learnt } = took;
  await shelved.write(root, name, { v: 1, comments, ...(picks?.length ? { picks } : {}), ...(learnt ? { learnt } : {}), who, when: now.toISOString() });
  return name;
}
export const removeTaken = (root: FileSystemDirectoryHandle, name: string): Promise<void> => shelved.remove(root, name);

export type Gathered = { ended: Ended[]; counts: Map<string, Count>; scripts: number };

/** Reads every script of the folder, one after another: the comments that ended, what was said to apply or not and
 *  why, and how the assistant's notes that
 *  went by a rule of `book` (its path) were decided. A script the shared folder is still bringing in is left out. */
export async function gather(root: FileSystemDirectoryHandle, book: string): Promise<Gathered> {
  const found: Gathered = { ended: [], counts: new Map(), scripts: 0 };
  const byText = new Map<string, Count>();
  for (const info of await listScripts(root)) {
    try {
      const dir = await findScript(root, info.path);
      if (!dir) continue;
      found.ended.push(...endedIn(threads(await listNotes(dir)), info.title));
      const ends = [...(await readHides(dir)).values()];
      const notes = await notesOf(dir, ends.map((h) => h.lesson));
      found.ended.push(...judgedIn(ends, notes, info.title));
      for (const h of ends) {
        const f = notes.get(h.lesson);
        if (!f || f.row !== h.row || !book || f.path !== book || !f.lesson) continue;
        const c = byText.get(f.lesson) ?? byText.set(f.lesson, { raised: 0, aside: 0 }).get(f.lesson)!;
        c.raised++;
        if (!h.how) c.aside++;
        if (h.applied) c.applied = (c.applied ?? 0) + 1;
      }
      found.scripts++;
    } catch {
      // still being brought in: read again next time the window opens
    }
  }
  found.ended.sort((a, b) => a.when.localeCompare(b.when));
  found.counts = byText;
  return found;
}

/** The counts by rule code, for the rules as the page has them now (a note keeps the rule's words). */
export const countsOf = (rules: Rule[], byText: Map<string, Count>) => new Map(rules.flatMap((r) => (byText.has(r.text) ? [[r.code, byText.get(r.text)!] as const] : [])));
