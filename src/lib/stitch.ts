// Stitches, step 1 (Kiva, 2026-12-17: "the whole idea is to make retiming automatic"): a clip on top's start or end
// held on to something else in the video, so it follows when the script changes. This is the core only: the words a
// stitch is written in, and the sum that turns stitches into times. Nothing reads it yet (see stitch.md).

type Edge = 'start' | 'end';
// What an end holds on to: a spoken word (the `nth` time it is said in its row, the clip's own row unless `row`),
// a row's start or end (its own row unless `row`), a share of a row's span (SW-4, for rows with nothing said: 0.5 is
// halfway), or another clip's start or end (by its file). `by` (SW-4): seconds after it (before it when below 0).
export type Anchor = (
  | { kind: 'word'; word: string; nth?: number; row?: string }
  | { kind: 'row'; edge: Edge; row?: string }
  | { kind: 'part'; share: number; row?: string }
  | { kind: 'clip'; edge: Edge; path: string }
) & { by?: number };
// `fits`: between its two stitches the clip speeds up or slows down to fill the time; without it it keeps its speed.
export type Stitch = { from?: Anchor; to?: Anchor; fits?: boolean };

const quoted = (s: string) => `"${s.replace(/"/g, '”')}"`;
const path = (p: string) => (/[\s,":]/.test(p) ? quoted(p) : p);
// `0.3 s before "rises"`, `halfway through row a1`, `30% through row` (SW-4) beside SW-1's words.
const GAP = '(?:(\\d+(?:\\.\\d+)?) s (before|after) )?';
// Its own row is `its row`: a bare `row` could take the next word of the line (`top`, `stops`) for a row's id.
const PART = '(?:(halfway)|(\\d+(?:\\.\\d+)?)%) through (?:its row|row (\\S+))(?= |$)';
const ANCHOR = `(?:"([^"]+)"(?: #(\\d+))?(?: in row (\\S+))?|row (?:(?!start\\b|end\\b)(\\S+) )?(start|end)(?= |$)|(start|end) of (?:"([^"]+)"|(\\S+))|${PART})`;
const FROM = new RegExp(`(^| )from ${GAP}${ANCHOR}`, 'i');
const TO = new RegExp(`(^| )to ${GAP}${ANCHOR}`, 'i');
const FITS = /(^| )fits(?= |$)/i;

function anchor(m: RegExpMatchArray): Anchor {
  const [, , gap, dir, word, nth, wordRow, row, rowEdge, clipEdge, q, bare, half, pct, partRow] = m;
  const by = gap && Number(gap) ? { by: dir.toLowerCase() === 'before' ? -Number(gap) : Number(gap) } : {};
  if (word !== undefined) return { kind: 'word', word, ...(Number(nth) > 1 ? { nth: Number(nth) } : {}), ...(wordRow ? { row: wordRow } : {}), ...by };
  if (rowEdge) return { kind: 'row', edge: rowEdge.toLowerCase() as Edge, ...(row ? { row } : {}), ...by };
  if (half || pct) return { kind: 'part', share: half ? 0.5 : Math.min(1, Number(pct) / 100), ...(partRow ? { row: partRow } : {}), ...by };
  return { kind: 'clip', edge: clipEdge.toLowerCase() as Edge, path: q ?? bare, ...by };
}
const num = (n: number) => String(Math.round(n * 100) / 100);
// A share as written: `halfway`, else a whole percent.
export const shareText = (share: number) => (Math.abs(share - 0.5) < 0.001 ? 'halfway' : `${num(share * 100)}%`);
function writeAnchor(a: Anchor): string {
  const gap = a.by ? `${num(Math.abs(a.by))} s ${a.by < 0 ? 'before' : 'after'} ` : '';
  if (a.kind === 'word') return `${gap}${quoted(a.word)}${a.nth && a.nth > 1 ? ` #${a.nth}` : ''}${a.row ? ` in row ${a.row}` : ''}`;
  if (a.kind === 'row') return `${gap}row ${a.row ? `${a.row} ` : ''}${a.edge}`;
  if (a.kind === 'part') return `${gap}${shareText(a.share)} through ${a.row ? `row ${a.row}` : 'its row'}`;
  return `${gap}${a.edge} of ${path(a.path)}`;
}

// A clip's words with the stitch taken out: `rest` is what today's readers already understand (`from 1.5 s for 6 s`
// is a time, not a stitch, and stays in `rest`). Null stitch: none written.
// A quoted path at the start is never read (`"walk to row end.mp4" from "rises"`); an unquoted one with spaces can
// read as a stitch, so a reader checks what is left still names a file (`namesFile`) and writers quote such a path.
export function readStitch(text: string): { stitch: Stitch | null; rest: string } {
  const stitch: Stitch = {}, head = text.match(/^(?:inset )?"[^"]*"/i)?.[0] ?? '';
  let rest = text.slice(head.length), m: RegExpMatchArray | null;
  if ((m = rest.match(FROM))) (stitch.from = anchor(m)), (rest = rest.replace(FROM, ''));
  if ((m = rest.match(TO))) (stitch.to = anchor(m)), (rest = rest.replace(TO, ''));
  if (!stitch.from && !stitch.to) return { stitch: null, rest: text };
  if (FITS.test(rest)) (stitch.fits = true), (rest = rest.replace(FITS, ''));
  return { stitch, rest: (head + rest).replace(/ {2,}/g, ' ').trim() };
}
// A clip's part read by `re` (its path the first group) with its stitch taken out, unless what is left names no file
// (quoted, or ending in an extension): then the words were part of a path with spaces (`Walk to row end and back.png`).
export function readWith(part: string, re: RegExp): { m: RegExpMatchArray | null; stitch: Stitch | null } {
  const { stitch, rest } = readStitch(part), m = stitch ? rest.match(re) : null;
  return m && /^".*"$|\.\w{2,5}$/.test(m[1].trim()) ? { m, stitch } : { m: part.match(re), stitch: null };
}
// A path that would read as a stitch is quoted when written.
export const looksStitched = (path: string): boolean => readStitch(path).stitch !== null || /(^| )fits( |$)/i.test(path);
export function writeStitch(s: Stitch | null | undefined): string {
  if (!s || (!s.from && !s.to)) return '';
  return [s.from && `from ${writeAnchor(s.from)}`, s.to && `to ${writeAnchor(s.to)}`, s.fits && 'fits'].filter(Boolean).join(' ');
}

// The video as the sum sees it: each row's span and when its words are said (seconds from the row's start, as
// lib/timeline.ts's `Words`), and the rows' own pictures' turns (`shots`), which a clip on top may hold on to.
export type Scene = {
  rows: { id: string; start: number; seconds: number; words: { word: string; start: number }[] }[];
  shots?: { path: string; start: number; seconds: number }[];
  total?: number;
};
// A clip on top as it plays today (`start`, absolute; `natural`, how long it shows with its end stitched and kept at
// its speed: a video's own length), plus its stitch. `plain`: how long it shows when its end isn't held (its `for`,
// else `natural`); `stops`: where ` stops` cuts it (its row's end) unless its end is held and it starts before it.
// `key` tells two uses of one file apart (its row's id and its place in the line).
export type Top = { key: string; path: string; row: string; start: number; natural: number; video: boolean; stitch?: Stitch | null; plain?: number; stops?: number };
// What the stitches make of it. `pace`: 1 is the speed it would play at unstitched, 2 twice that. `hold`: seconds its
// last frame is held after it ran out; `cut`: seconds of its end that never show. `lost`: the ends whose stitch found
// nothing to hold on to (they stay where they play today); `looped`: the ends whose stitch led back to themselves,
// left out (`loop`: any); `back`: its end came out before its start, so the end stitch is left out.
export type Held = { key: string; start: number; seconds: number; pace: number; hold: number; cut: number; lost: Edge[]; loop: boolean; looped: Edge[]; back: boolean };

const LEAST = 0.1; // the shortest a stitched clip may be on show
const plain = (word: string): string => word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); // as lib/timeline.ts's `plain`

// When a word is said, from the video's start: the `nth` word that reads the same (a phrase: its first word, the
// rest following it). Undefined when the row or the word is gone.
export function wordTime(scene: Scene, a: Extract<Anchor, { kind: 'word' }>, ownRow: string): number | undefined {
  const row = scene.rows.find((r) => r.id === (a.row ?? ownRow));
  const want = a.word.split(/\s+/).map(plain).filter(Boolean);
  if (!row || !want.length) return undefined;
  let seen = 0;
  for (let i = 0; i + want.length <= row.words.length; i++) {
    if (want.every((w, k) => plain(row.words[i + k].word) === w) && ++seen === (a.nth ?? 1)) return row.start + row.words[i].start;
  }
  return undefined;
}

// Each end is worked out on its own (a clip's start before its end), so a clip may follow another's start while that
// one's end follows its end: only an end that leads back to itself is a loop.
export function solve(tops: Top[], scene: Scene, runsOut: 'hold' | 'leave' = 'hold'): Map<string, Held> {
  const done = new Map<string, Held>(), starts = new Map<string, { at: number; lost: boolean; loop: boolean }>();
  const busy = new Set<string>(), total = scene.total ?? Infinity;
  // The clip a stitch names: the first other clip on top with that file, in the line's order.
  const named = (p: string, self: Top) => tops.find((t) => t.path === p && t.key !== self.key);
  // Where an anchor is, its gap (`by`) added, never before the video's start.
  const at = (a: Anchor, self: Top, flag: { loop: boolean }): number | undefined => {
    const t = spot(a, self, flag);
    return t === undefined ? t : Math.max(0, t + (a.by ?? 0));
  };
  const spot = (a: Anchor, self: Top, flag: { loop: boolean }): number | undefined => {
    if (a.kind === 'word') return wordTime(scene, a, self.row);
    if (a.kind !== 'clip') {
      const r = scene.rows.find((x) => x.id === (a.row ?? self.row));
      return r && (a.kind === 'part' ? r.start + r.seconds * a.share : a.edge === 'start' ? r.start : r.start + r.seconds);
    }
    const other = named(a.path, self);
    if (other) {
      // An end waits on its own start too, so a start being worked out blocks both.
      if (busy.has(`${other.key} ${a.edge}`) || busy.has(`${other.key} start`)) return void (flag.loop = true);
      if (a.edge === 'start') return startOf(other).at;
      const h = one(other);
      return h.start + h.seconds;
    }
    const shot = scene.shots?.find((s) => s.path === a.path);
    return shot && (a.edge === 'start' ? shot.start : shot.start + shot.seconds);
  };
  function startOf(t: Top) {
    const had = starts.get(t.key);
    if (had) return had;
    busy.add(`${t.key} start`);
    const flag = { loop: false }, from = t.stitch?.from && at(t.stitch.from, t, flag);
    const s = { at: from ?? t.start, lost: !!t.stitch?.from && from === undefined && !flag.loop, loop: flag.loop };
    busy.delete(`${t.key} start`);
    starts.set(t.key, s);
    return s;
  }
  function one(t: Top): Held {
    const had = done.get(t.key);
    if (had) return had;
    const first = startOf(t), s = t.stitch ?? {};
    busy.add(`${t.key} end`);
    const flag = { loop: false }, to = s.to && at(s.to, t, flag);
    busy.delete(`${t.key} end`);
    const lost: Edge[] = [...(first.lost ? ['start' as const] : []), ...(s.to && to === undefined && !flag.loop ? ['end' as const] : [])];
    const looped: Edge[] = [...(first.loop ? ['start' as const] : []), ...(flag.loop ? ['end' as const] : [])];
    const start = first.at, plain = t.plain ?? t.natural;
    const h: Held = { key: t.key, start, seconds: plain, pace: 1, hold: 0, cut: 0, lost, loop: looped.length > 0, looped, back: false };
    const gap = to === undefined ? NaN : to - start, held = gap >= LEAST;
    if (gap < LEAST) h.back = true;
    if (held) {
      if (!t.video) h.seconds = gap;
      else if (s.fits) (h.seconds = gap), (h.pace = t.natural / gap);
      else if (t.natural > gap) (h.cut = t.natural - gap), (h.seconds = gap);
      else if (runsOut === 'hold') (h.hold = gap - t.natural), (h.seconds = gap);
      else h.seconds = t.natural;
    }
    // Fitting with its end free: it fills its own `for` (a dragged end, Kiva 18:02Z: on Fits it stretches by slowing).
    if (!held && s.fits && t.video && t.plain !== undefined && t.plain > 0 && Math.abs(t.plain - t.natural) > 0.001) h.pace = t.natural / t.plain;
    // ` stops` cuts it at its row's end, unless its end is held or it starts at or after that end (it runs on then).
    if (!held && t.stops !== undefined && start < t.stops - 0.001) h.seconds = Math.min(h.seconds, t.stops - start);
    h.seconds = Math.max(0, Math.min(h.seconds, total - start));
    done.set(t.key, h);
    return h;
  }
  for (const t of tops) one(t);
  return done;
}

// Would stitching `key`'s `side` to `a` lead back to itself? The screens refuse such a stitch before it is made.
export function wouldLoop(tops: Top[], key: string, a: Anchor, side: Edge = 'start'): boolean {
  if (a.kind !== 'clip') return false;
  const loops = (list: Top[]) => [...solve(list, { rows: [] }).values()].filter((h) => h.loop).length;
  const tied = tops.map((t) => (t.key === key ? { ...t, stitch: { ...t.stitch, [side === 'start' ? 'from' : 'to']: a } } : t));
  return loops(tied) > loops(tops);
}

// Is a fitted clip pulled further than looks right? Half to double is the range the mock-ups flag.
export const strained = (pace: number, least = 0.5, most = 2): boolean => pace < least - 0.001 || pace > most + 0.001;

// A stitch carried to another row: words and row edges that named no row (the clip's own) now name the one they meant.
export function pinRows(s: Stitch, row: string): Stitch {
  const pin = (a?: Anchor) => (a && a.kind !== 'clip' && !a.row ? { ...a, row } : a);
  return { ...s, ...(s.from ? { from: pin(s.from) } : {}), ...(s.to ? { to: pin(s.to) } : {}) };
}
// The stitch with one end let go (undefined when none is left; `fits` goes with the last end).
export function without(s: Stitch | undefined, side: 'start' | 'end'): Stitch | undefined {
  const k = side === 'start' ? 'from' : 'to', rest: Stitch = { ...s };
  delete rest[k];
  return rest.from || rest.to ? rest : undefined;
}
