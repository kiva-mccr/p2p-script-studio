// "What came before" (CM-14): how a row, or the words selected in it, came to read as it does, worked out from
// History's versions and the review's comments. See camebefore.md.

import { diffWordsWithSpace } from 'diff';
import { fieldText, type Field, type Thread } from './comments';
import { OUTSIDE, type Version } from './history';
import { changedCells, columnChanges, ROW_COLUMNS, type ColumnChange } from './rowchange';
import { frontValue, parseVersion } from './script';
import { plain } from './shown';

// What in the review led to a change: an accepted suggestion (`by` accepted it), or a comment it answered.
type Cause = { id: string; kind: 'suggestion' | 'comment'; who: string; by: string; why: string };
// One change: who saved it, when (both '' for words not in History yet), and how, when that is known. `first`: not a
// change but where the row or the words begin.
export type Step = { id: string; who: string; when: string; how: string; first: boolean; causes: Cause[] };
// `was` → `now`: the selected words before and after. `pick`: the words to put back, null when the change reached past them.
type WordStep = Step & { was: string; now: string; pick: string | null };
type RowStep = Step & { columns: ColumnChange[] };
export type Before = { words: WordStep[] | null; row: RowStep[] }; // newest first; `words` is null with no words to follow

type Snap = { v: Version; since: string; reviewed: boolean; cells: Record<string, string> };
type Span = [from: number, to: number];

const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();

/** `versions` oldest first; `cell` is the selected words' cell as it reads now (plain), `quote` the words. */
export function cameBefore(versions: Version[], threads: Thread[], row: string, field: Field, cell: string, quote: string): Before {
  const snaps = snapsOf(versions, row);
  const about = threads.filter((t) => !t.deleted && t.comment.row === row);
  const at = quote && field !== 'files' ? cell.indexOf(quote) : -1;
  return { words: at < 0 ? null : wordSteps(snaps, about, field, cell, [at, at + quote.length]), row: rowSteps(snaps, about) };
}

// The row as each version that changed it had it, oldest first. `since` is when the version before was saved: the
// change was made between the two.
function snapsOf(versions: Version[], row: string): Snap[] {
  const snaps: Snap[] = [];
  let text = '', since = '', reviewed = false;
  for (const v of versions) {
    if (v.text !== text) {
      try {
        const script = parseVersion(v.text);
        const r = script.blocks.find((b) => b.type === 'row' && b.id === row);
        if (r?.type === 'row') {
          const cells = Object.fromEntries(ROW_COLUMNS.map(([key]) => [key, key === 'speaker' ? r.speaker : fieldText(r, key)]));
          if (!snaps.length || Object.keys(changedCells(snaps[snaps.length - 1].cells, cells)).length) snaps.push({ v, since, reviewed, cells });
        }
        reviewed = frontValue(script.front, 'status') === 'in review';
        text = v.text;
      } catch {
        // a version that can't be read tells nothing
      }
    }
    since = v.when;
  }
  return snaps;
}

function rowSteps(snaps: Snap[], about: Thread[]): RowStep[] {
  return snaps.map((s, i) => {
    if (!i) return { ...start(s), columns: [] };
    const before = snaps[i - 1].cells;
    const columns = columnChanges(changedCells(before, s.cells));
    const causes = about.flatMap((t) => (columns.some((c) => led(t, s, c.key, plain(before[c.key]), plain(s.cells[c.key]))) ? [cause(t)] : []));
    return { ...step(s), causes, columns };
  }).reverse();
}

// The selected words followed back, version by version, to where they came from.
function wordSteps(snaps: Snap[], about: Thread[], field: Field, cell: string, selected: Span): WordStep[] {
  const steps: WordStep[] = [];
  const texts = [...snaps.map((s) => plain(s.cells[field])), cell]; // the page may be ahead of History by a save
  let span = selected, whole = true; // `whole`: the span is still the selected words and nothing more
  for (let i = texts.length - 1; i > 0; i--) {
    const now = texts[i], was = texts[i - 1];
    if (now === was) continue;
    const back = spanBefore(was, now, span);
    const words = now.slice(...back.now), old = was.slice(...back.was);
    const fits: boolean = whole && back.now[0] === span[0] && back.now[1] === span[1];
    span = back.was;
    if (tidy(words) !== tidy(old)) {
      const s = snaps[i];
      const causes = s ? about.flatMap((t) => (led(t, s, field, was, now, back.was) ? [cause(t)] : [])) : [];
      steps.push({ ...(s ? step(s) : { id: 'now', who: '', when: '', how: 'Not in History yet', first: false }), causes, was: old, now: words, pick: fits ? words : null, first: !old.trim() });
      if (!old.trim()) return steps; // the words came in here
    }
    whole = fits;
  }
  const words = texts[0].slice(...span);
  if (snaps.length) steps.push({ ...start(snaps[0]), was: '', now: words, pick: whole ? words : null });
  return steps;
}

// Where `span` of `now` was in `was`. A change that reaches past the span is taken whole, so no word is cut in two:
// `now` is then wider than `span`.
function spanBefore(was: string, now: string, [from, to]: Span): { was: Span; now: Span } {
  const old: Span = [Infinity, -1], wide: Span = [from, to];
  const take = (a: number, b: number) => ((old[0] = Math.min(old[0], a)), (old[1] = Math.max(old[1], b)));
  const parts = diffWordsWithSpace(was, now);
  let o = 0, n = 0;
  for (let i = 0; i < parts.length; ) {
    if (!parts[i].added && !parts[i].removed) {
      const size = parts[i++].value.length;
      const a = Math.max(from, n), b = Math.min(to, n + size);
      if (a < b) take(o + a - n, o + b - n);
      (o += size), (n += size);
      continue;
    }
    let cut = 0, put = 0, added = '';
    for (; i < parts.length && (parts[i].added || parts[i].removed); i++) {
      if (parts[i].added) (put += parts[i].value.length), (added += parts[i].value);
      else cut += parts[i].value.length;
    }
    // New words that share a letter with the span, or words taken out from inside it.
    if (put ? n < to && n + put > from : n > from && n < to) {
      take(o, o + cut);
      // Words put in beside the ones already there bring a space with them, which is no part of the span.
      const lead = cut ? 0 : added.length - added.trimStart().length, tail = cut ? 0 : added.length - added.trimEnd().length;
      (wide[0] = Math.min(wide[0], n + lead)), (wide[1] = Math.max(wide[1], n + put - tail));
    }
    (o += cut), (n += put);
  }
  return { was: old[1] < 0 ? [0, 0] : old, now: wide };
}

// Clocks on two computers, and the moment between a decision and its save.
const SLACK = 2 * 60 * 1000;

// Whether thread `t` led to column `key` going from `was` to `now` in `s`: its words were there (on `span`, when
// given), and it was settled with this change.
function led(t: Thread, s: Snap, key: string, was: string, now: string, span?: Span): boolean {
  const c = t.comment, since = Date.parse(s.since) || 0, saved = Date.parse(s.v.when), done = Date.parse(t.done ?? '');
  if (!t.resolved || !(done >= since - SLACK)) return false;
  if (t.rowChange) return Date.parse(c.when) <= saved && t.rowChange.some((r) => r.key === key);
  if ((c.field ?? 'dialogue') !== key) return false;
  if (t.change) return Date.parse(c.when) <= saved && tidy(t.change.was) !== tidy(t.change.now) && touches(was, c.quote ?? '', span);
  const swap = t.decision === 'accepted' ? { from: c.quote ?? '', to: c.replace ?? '' } : t.gone?.why === 'replaced' ? { from: t.gone.was ?? '', to: t.gone.now ?? '' } : null;
  return !!swap && done <= saved + SLACK && touches(was, plain(swap.from), span) && now.includes(plain(swap.to));
}

function touches(text: string, quote: string, span?: Span): boolean {
  if (!quote) return true;
  for (let at = text.indexOf(quote); at >= 0; at = text.indexOf(quote, at + 1)) {
    if (!span || (at < span[1] && at + quote.length > span[0]) || (span[0] === span[1] && at <= span[0] && at + quote.length >= span[0])) return true;
  }
  return false;
}

const cause = (t: Thread): Cause => ({ id: t.comment.id, kind: t.comment.kind === 'suggestion' ? 'suggestion' : 'comment', who: t.comment.who, by: t.decision === 'accepted' ? (t.by ?? '') : '', why: (t.comment.text ?? '').trim() });

const HOW: Partial<Record<Version['kind'], string>> = { restore: 'Restored from History', merge: 'Joined from another branch', outside: 'Changed outside the app', edit: 'Typed in Write' };
const name = (v: Version) => (v.who === OUTSIDE ? '' : v.who);
// A change made while the script was in review was not typed in Write: only who saved it is known.
const step = (s: Snap): Step => ({ id: s.v.id, who: name(s.v), when: s.v.when, how: (s.v.kind !== 'edit' || !s.reviewed) && HOW[s.v.kind] || '', first: false, causes: [] });
// Where the row begins. A branch's or a restarted History's first version holds rows that are older than it.
const start = (s: Snap): Step => {
  const older = s.v.kind === 'split' ? 'Here when the branch was split off' : s.v.kind === 'restart' ? 'Here when History starts' : '';
  return { ...step(s), first: true, who: older ? '' : name(s.v), how: older || (s.v.kind === 'edit' ? 'Written with the row' : HOW[s.v.kind] ?? '') };
};

/** The changes in numbers: how many, by how many people, from when to when, and how many came from the review. */
export function tally(steps: Step[]): { times: number; people: string[]; from: string; to: string; review: number } {
  const changes = steps.filter((s) => !s.first);
  const saved = changes.filter((s) => s.when);
  const by = (s: Step) => {
    const suggested = s.causes.filter((c) => c.kind === 'suggestion').map((c) => c.who);
    return suggested.length ? suggested : s.who ? s.who.split(' and ') : [];
  };
  return { times: changes.length, people: [...new Set(changes.flatMap(by))], from: saved.at(-1)?.when ?? '', to: saved[0]?.when ?? '', review: changes.filter((s) => s.causes.length).length };
}
