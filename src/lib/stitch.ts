// Stitches, step 1 (Kiva, 2026-12-17: "the whole idea is to make retiming automatic"): a clip on top's start or end
// held on to something else in the video, so it follows when the script changes. This is the core only: the words a
// stitch is written in, and the sum that turns stitches into times. Nothing reads it yet (see stitch.md).

type Edge = 'start' | 'end';
// What an end holds on to: a spoken word (the `nth` time it is said in its row, the clip's own row unless `row`),
// a row's start or end (its own row unless `row`), or another clip's start or end (by its file).
export type Anchor =
  | { kind: 'word'; word: string; nth?: number; row?: string }
  | { kind: 'row'; edge: Edge; row?: string }
  | { kind: 'clip'; edge: Edge; path: string };
// `fits`: between its two stitches the clip speeds up or slows down to fill the time; without it it keeps its speed.
export type Stitch = { from?: Anchor; to?: Anchor; fits?: boolean };

const quoted = (s: string) => `"${s.replace(/"/g, '”')}"`;
const path = (p: string) => (/[\s,":]/.test(p) ? quoted(p) : p);
const ANCHOR = '(?:"([^"]+)"(?: #(\\d+))?(?: in row (\\S+))?|row (?:(?!start\\b|end\\b)(\\S+) )?(start|end)\\b|(start|end) of (?:"([^"]+)"|(\\S+)))';
const FROM = new RegExp(`(^| )from ${ANCHOR}`, 'i');
const TO = new RegExp(`(^| )to ${ANCHOR}`, 'i');
const FITS = /(^| )fits(?= |$)/i;

function anchor(m: RegExpMatchArray): Anchor {
  const [, , word, nth, wordRow, row, rowEdge, clipEdge, q, bare] = m;
  if (word !== undefined) return { kind: 'word', word, ...(Number(nth) > 1 ? { nth: Number(nth) } : {}), ...(wordRow ? { row: wordRow } : {}) };
  if (rowEdge) return { kind: 'row', edge: rowEdge.toLowerCase() as Edge, ...(row ? { row } : {}) };
  return { kind: 'clip', edge: clipEdge.toLowerCase() as Edge, path: q ?? bare };
}
function writeAnchor(a: Anchor): string {
  if (a.kind === 'word') return `${quoted(a.word)}${a.nth && a.nth > 1 ? ` #${a.nth}` : ''}${a.row ? ` in row ${a.row}` : ''}`;
  if (a.kind === 'row') return `row ${a.row ? `${a.row} ` : ''}${a.edge}`;
  return `${a.edge} of ${path(a.path)}`;
}

// A clip's words with the stitch taken out: `rest` is what today's readers already understand (`from 1.5 s for 6 s`
// is a time, not a stitch, and stays in `rest`). Null stitch: none written.
export function readStitch(text: string): { stitch: Stitch | null; rest: string } {
  const stitch: Stitch = {};
  let rest = text, m: RegExpMatchArray | null;
  if ((m = rest.match(FROM))) (stitch.from = anchor(m)), (rest = rest.replace(FROM, ''));
  if ((m = rest.match(TO))) (stitch.to = anchor(m)), (rest = rest.replace(TO, ''));
  if (!stitch.from && !stitch.to) return { stitch: null, rest: text };
  if (FITS.test(rest)) (stitch.fits = true), (rest = rest.replace(FITS, ''));
  return { stitch, rest: rest.replace(/ {2,}/g, ' ').trim() };
}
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
// A clip on top as it plays today (`start`, absolute; `natural`, how long it shows unstitched), plus its stitch.
// `key` tells two uses of one file apart (its row's id and its place in the line).
export type Top = { key: string; path: string; row: string; start: number; natural: number; video: boolean; stitch?: Stitch | null };
// What the stitches make of it. `pace`: 1 is the speed it would play at unstitched, 2 twice that. `hold`: seconds its
// last frame is held after it ran out; `cut`: seconds of its end that never show. `lost`: the ends whose stitch found
// nothing to hold on to (they stay where they play today); `loop`: a stitch that led back to this clip, left out;
// `back`: its end came out before its start, so the end stitch is left out.
export type Held = { key: string; start: number; seconds: number; pace: number; hold: number; cut: number; lost: Edge[]; loop: boolean; back: boolean };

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

export function solve(tops: Top[], scene: Scene, runsOut: 'hold' | 'leave' = 'hold'): Map<string, Held> {
  const done = new Map<string, Held>(), busy = new Set<string>(), total = scene.total ?? Infinity;
  // The clip a stitch names: the first other clip on top with that file, in the line's order.
  const named = (p: string, self: Top) => tops.find((t) => t.path === p && t.key !== self.key);
  const at = (a: Anchor | undefined, self: Top, flag: { loop: boolean }): number | undefined => {
    if (!a) return undefined;
    if (a.kind === 'word') return wordTime(scene, a, self.row);
    if (a.kind === 'row') { const r = scene.rows.find((x) => x.id === (a.row ?? self.row)); return r && (a.edge === 'start' ? r.start : r.start + r.seconds); }
    const other = named(a.path, self);
    if (other) {
      if (busy.has(other.key)) return void (flag.loop = true);
      const h = one(other);
      return a.edge === 'start' ? h.start : h.start + h.seconds;
    }
    const shot = scene.shots?.find((s) => s.path === a.path);
    return shot && (a.edge === 'start' ? shot.start : shot.start + shot.seconds);
  };
  function one(t: Top): Held {
    const had = done.get(t.key);
    if (had) return had;
    busy.add(t.key);
    const f1 = { loop: false }, f2 = { loop: false }, lost: Edge[] = [], s = t.stitch ?? {};
    const from = at(s.from, t, f1), to = at(s.to, t, f2);
    if (s.from && from === undefined && !f1.loop) lost.push('start');
    if (s.to && to === undefined && !f2.loop) lost.push('end');
    const start = from ?? t.start;
    const h: Held = { key: t.key, start, seconds: t.natural, pace: 1, hold: 0, cut: 0, lost, loop: f1.loop || f2.loop, back: false };
    if (to !== undefined) {
      const gap = to - start;
      if (gap < LEAST) h.back = true;
      else if (!t.video) h.seconds = gap;
      else if (s.fits) (h.seconds = gap), (h.pace = t.natural / gap);
      else if (t.natural > gap) (h.cut = t.natural - gap), (h.seconds = gap);
      else if (runsOut === 'hold') (h.hold = gap - t.natural), (h.seconds = gap);
    }
    h.seconds = Math.max(0, Math.min(h.seconds, total - start));
    busy.delete(t.key);
    done.set(t.key, h);
    return h;
  }
  for (const t of tops) one(t);
  return done;
}

// Would stitching `key`'s end to `a` lead back to itself? The screens refuse such a stitch before it is made.
export function wouldLoop(tops: Top[], key: string, a: Anchor): boolean {
  if (a.kind !== 'clip') return false;
  const self = tops.find((t) => t.key === key);
  const seen = new Set<string>();
  const leads = (p: string, from: Top | undefined): boolean => {
    const t = tops.find((x) => x.path === p && x.key !== from?.key);
    if (!t) return false;
    if (t.key === key) return true;
    if (seen.has(t.key)) return false;
    seen.add(t.key);
    return [t.stitch?.from, t.stitch?.to].some((x) => x?.kind === 'clip' && leads(x.path, t));
  };
  return leads(a.path, self);
}

// Is a fitted clip pulled further than looks right? Half to double is the range the mock-ups flag.
export const strained = (pace: number, least = 0.5, most = 2): boolean => pace < least - 0.001 || pace > most + 0.001;
