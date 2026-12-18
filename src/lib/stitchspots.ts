// The stitches on the timeline (SW-1b, mock-up https://claude.ai/artifact/4XF5PS6JqYzjVucGLGH5ek): the spots an end can
// hold on to (each row's start and end, the words said in a row; the other clips' ends are their own handles), what
// a stitch is called on screen, and a clip on top with one end stitched, let go, or its `fits` changed, written with
// its `from` / `for` brought up to date so a stitch that later finds nothing leaves it where it plays now.
import { changeInset } from './insetedit';
import type { Row } from './script';
import { shareText, wouldLoop, type Anchor, type Stitch, type Top } from './stitch';
import { waitFor, type Inset, type InsetClip, type TimeBlock } from './timeline';

export type Side = 'start' | 'end';
// A spot on the timeline: its time, what it is called, and the stitch it makes for a clip in row `own`.
export type Spot = { id: string; t: number; kind: 'row' | 'part' | 'word'; text: string; anchor: (own: string) => Anchor };

const rowOf = (row: string, own: string) => (row === own ? {} : { row });
// Each row's start (and its end where no row starts there: a hold or the script's end follows), the words said in
// each row, a repeated word by the time it is said (`"as" #2`), and halfway through a row where nothing is said (SW-4).
export function spotsOf(blocks: TimeBlock[], numbers: Map<string, number>): Spot[] {
  const rowsIn = blocks.filter((b) => b.kind === 'row');
  const out: Spot[] = [];
  for (const b of rowsIn) {
    const n = numbers.get(b.id) ?? 0, end = b.start + b.seconds;
    out.push({ id: `${b.id} start`, t: b.start, kind: 'row', text: `Row ${n} starts`, anchor: (own) => ({ kind: 'row', edge: 'start', ...rowOf(b.id, own) }) });
    if (!rowsIn.some((x) => Math.abs(x.start - end) < 0.001)) out.push({ id: `${b.id} end`, t: end, kind: 'row', text: `Row ${n} ends`, anchor: (own) => ({ kind: 'row', edge: 'end', ...rowOf(b.id, own) }) });
    if (!b.said?.length) out.push({ id: `${b.id} half`, t: b.start + b.seconds / 2, kind: 'part', text: `Halfway through row ${n}`, anchor: (own) => ({ kind: 'part', share: 0.5, ...rowOf(b.id, own) }) });
    const seen = new Map<string, number>();
    (b.said ?? []).forEach((w, i) => {
      const key = w.word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
      if (!key) return;
      const nth = (seen.get(key) ?? 0) + 1;
      seen.set(key, nth);
      const word = w.word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      out.push({ id: `${b.id} w${i}`, t: b.start + w.start, kind: 'word', text: word, anchor: (own) => ({ kind: 'word', word, ...(nth > 1 ? { nth } : {}), ...rowOf(b.id, own) }) });
    });
  }
  return out;
}

// The words shown at this zoom: a word only where it has room after the one before (`px` pixels a second), so zoomed
// out only the row edges and the clips' ends are left to stitch to (Kiva 18:02Z: "we will fix it when we get to it").
export function roomy(spots: Spot[], px: number): Spot[] {
  let free = -Infinity; // where the last word shown ends, in pixels (about 6 a letter at the timeline's small type)
  return spots.filter((s) => {
    if (s.kind !== 'word') return true;
    const x = s.t * px;
    if (x < free) return false;
    return (free = x + s.text.length * 6 + 8), true;
  });
}

const name = (path: string) => path.split('/').at(-1) ?? path;
// A stitch as the screens say it, its gap left to the panel: “rises”, “rain” (row 4), row 3’s start, halfway through
// its row, sun.mp4’s end.
export function anchorText(a: Anchor, numbers: Map<string, number>): string {
  const row = (id?: string) => (id ? ` (row ${numbers.get(id) ?? '?'})` : '');
  if (a.kind === 'word') return `“${a.word}”${a.nth && a.nth > 1 ? ` #${a.nth}` : ''}${row(a.row)}`;
  if (a.kind === 'row') return a.row ? `row ${numbers.get(a.row) ?? '?'}’s ${a.edge}` : `its row’s ${a.edge}`;
  if (a.kind === 'part') return `${shareText(a.share)} through ${a.row ? `row ${numbers.get(a.row) ?? '?'}` : 'its row'}`;
  return `${name(a.path)}’s ${a.edge}`;
}

// The clips as the sum sees them, to refuse a loop before it is made: in line order (the rows' order, then each row's
// own), as insetsOf hands them to the sum, so a file used twice names the same use here as there (KP-70). `insets`
// come sorted by start; `order` is the rows' ids as laid out.
const inLine = (insets: InsetClip[], order: string[]) => {
  const at = new Map(order.map((id, i) => [id, i]));
  return [...insets].sort((x, y) => (at.get(x.id) ?? 0) - (at.get(y.id) ?? 0) || x.n - y.n);
};
const topsOf = (insets: InsetClip[]): Top[] => insets.map((c) => ({ key: `${c.id}/${c.n}`, path: c.path, row: c.id, start: c.start, natural: c.seconds, video: c.video, stitch: c.stitch ?? null }));
const loops = (insets: InsetClip[], order: string[], c: InsetClip, side: Side, a: Anchor): boolean => wouldLoop(topsOf(inLine(insets, order)), `${c.id}/${c.n}`, a, side);

// Seconds after its row starts, as `from` is written (its row's run-on wait taken off).
const fromOf = (c: InsetClip, rowStart: number, wait: number) => Math.max(0, Math.round((c.start - rowStart - wait) * 10) / 10);
// The clip with one end stitched (`a`), or let go (null: a start stays where it is; an end keeps its length when
// `keep`, else plays its own length), its numbers written fresh beside it. A stitch with no end left drops `fits`.
function stitched(c: InsetClip, side: Side, a: Anchor | null, rowStart: number, wait: number, keep = false): Inset {
  const s: Stitch = { ...c.stitch, [side === 'start' ? 'from' : 'to']: a ?? undefined };
  if (!a) delete s[side === 'start' ? 'from' : 'to'];
  if (!s.from && !s.to) delete s.fits;
  const length = Math.round(c.seconds * 10) / 10;
  const long = side === 'start' ? (s.to ? length : c.for) : a || keep ? length : null;
  return { ...bare(c), from: fromOf(c, rowStart, wait), for: long, ...(s.from || s.to ? { stitch: s } : {}) };
}
// The clip keeping its speed or fitting between its stitches.
const fitted = (c: InsetClip, fits: boolean): Inset => ({ ...bare(c), stitch: { ...c.stitch, fits: fits || undefined } });
// An InsetClip's own words only (what `changeInset` writes), its stitch left out.
function bare(c: InsetClip): Inset {
  return { path: c.path, from: c.from, for: c.for, corner: c.corner, size: c.size, ...(c.box ? { box: c.box } : {}), ...(c.over ? { over: true } : {}), ...(c.stops ? { stops: true } : {}) };
}

// Row `row`'s line with clip `c`'s `side` stitched to `a` (null: let go; `keep`: an end let go by a drag keeps that
// length), one Undo step; null when the stitch would tie the clip to itself (the screens say so, nothing changes).
export function stitchLine(row: Row, b: TimeBlock, insets: InsetClip[], c: InsetClip, side: Side, a: Anchor | null, keep?: number, order: string[] = []): string | null {
  if (a && loops(insets, order, c, side, a)) return null;
  const next = stitched(c, side, a, b.start, waitFor(b, c), keep !== undefined);
  return changeInset(row, c.n, keep !== undefined ? { ...next, for: keep } : next);
}
export const fitsLine = (row: Row, c: InsetClip, fits: boolean): string => changeInset(row, c.n, fitted(c, fits));
// The clip with a gap on one stitched end (SW-4): `by` seconds after what it holds on to, before it when below 0.
export function gapLine(row: Row, c: InsetClip, side: Side, by: number): string {
  const k = side === 'start' ? 'from' : 'to', a = c.stitch?.[k];
  const gap = Math.round(by * 100) / 100;
  return changeInset(row, c.n, { ...bare(c), ...(c.stitch ? { stitch: a ? { ...c.stitch, [k]: { ...a, by: gap || undefined } } : c.stitch } : {}) });
}
