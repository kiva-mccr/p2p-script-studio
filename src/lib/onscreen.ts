// What the timeline shows `t` seconds into a block: the picture(s), card and tag, and how far into each video it is.
// One function for the timeline's preview (lib/previewhost.svelte.ts) and the video export's test that its plan
// shows the same (tests/unit/onscreen.test.ts). See onscreen.md.
import { inSlot, type ClipEdit } from './clipedit';
import { plain } from './format';
import type { Box } from './collage';
import type { Row } from './script';
import { editOf } from './shown';
import { coveredAt, placeKey, placeOrder, turnOf, type InsetClip, type TimeBlock } from './timeline';
import { topEdit } from './stitched';

// The picture(s) on screen: a sequence's shot of the moment, a collage's all, a hold the last one before it; `from`,
// the row whose Files hold them, for a video's edit (AS-5); `at`, how far into its shot the playhead is, so a video
// shows that moment (SB-25). `ats` (AS-12): a collage with a place whose pictures take turns gives each picture its
// own time instead, as its pictures change at different moments.
// `boxes` (step 3): a collage's places once a layout is picked or one is set by hand (lib/collage.ts `placedBoxes`).
export type OnScreen = { paths: string[]; card: string; tag: string; from?: string; at?: number; ats?: number[]; boxes?: Box[] };
export type Stage = { blocks: TimeBlock[]; byId: Map<string, Row>; numbers: Map<string, number> };

// A row's last shot from the top of the script: where a video running on (SB-20) or held after its row started.
function lastShotStart(blocks: TimeBlock[], rowId: string) {
  const b = blocks.find((x) => x.id === rowId);
  return b?.kind === 'row' && b.shots.length ? b.start + b.shots.at(-1)!.start : null;
}
function sinceShot(blocks: TimeBlock[], rowId: string, b: TimeBlock, t: number) {
  const s = lastShotStart(blocks, rowId);
  return s === null ? undefined : Math.max(0, b.start + t - s);
}

// What block `b` shows `t` seconds into it.
export function shotOf({ blocks, numbers, byId }: Stage, b: TimeBlock, t: number): OnScreen {
  // SB-20: a video running on from an earlier row (or its row waiting for it) stays on screen.
  if (b.kind === 'hold' && b.clip) return { paths: [b.clip], card: '', tag: `Row ${numbers.get(b.after)} · clip plays on`, from: b.after, at: sinceShot(blocks, b.after, b, t) };
  const covered = coveredAt(b, t);
  if (covered) return { paths: [covered.path], card: '', tag: `Row ${numbers.get(covered.from)} · clip runs on`, from: covered.from, at: sinceShot(blocks, covered.from, b, t) };
  if (b.kind !== 'row') {
    if (b.kind === 'placeholder') return { paths: [], card: `Placeholder${b.label ? `: ${b.label}` : ''}`, tag: 'Placeholder' };
    const before = blocks.slice(0, blocks.indexOf(b)).findLast((x) => x.kind === 'row');
    // After a collage: each place's last picture, and (AS-12) with turns each one's own time since its turn began.
    const ends = before?.kind === 'row' && before.collage ? before.places.map((p) => p.at(-1)!) : null;
    const last = ends ? ends.map((x) => x.path) : before?.kind === 'row' ? before.shots.slice(-1).map((x) => x.path) : [];
    const ats = ends && before!.kind === 'row' && before!.places.some((p) => p.length > 1) ? ends.map((x) => Math.max(0, b.start + t - before!.start - x.start)) : undefined;
    const boxes = ends && before?.kind === 'row' ? before.boxes : undefined;
    return { paths: last, card: last.length ? '' : 'Hold', tag: 'Hold', from: before?.id, at: before ? sinceShot(blocks, before.id, b, t) : undefined, ...(ats ? { ats } : {}), ...(boxes ? { boxes } : {}) };
  }
  const n = numbers.get(b.id);
  if (!b.picks.length) return { paths: [], card: plain(byId.get(b.id)?.onScreen ?? '').trim() || `Row ${n}`, tag: `Row ${n}` };
  if (b.collage) {
    // Each place's picture of the moment (AS-12). A collage with turns says when each is (`ats`); one without is
    // handed the row's time (`at`, PB-24a), as every picture in it starts with the row: a clip in it that waited for
    // its file is put back on its row's time, as a plain clip is (MediaPlayer `catchUp`).
    const now = b.places.map((p) => p[Math.max(0, p.findLastIndex((x) => x.start <= t))]);
    const turning = b.places.some((p) => p.length > 1);
    return { paths: now.map((x) => x.path), card: '', tag: `Row ${n} · collage`, from: b.id, ...(turning ? { ats: now.map((x) => Math.max(0, t - x.start)) } : { at: t }), ...(b.boxes ? { boxes: b.boxes } : {}) };
  }
  const i = Math.max(0, b.shots.findLastIndex((x) => x.start <= t));
  return { paths: [b.shots[i].path], card: '', tag: `Row ${n}${b.shots.length > 1 ? ` · ${i + 1} of ${b.shots.length}` : ''}`, from: b.id, at: Math.max(0, t - b.shots[i].start) };
}

// Each picture's edit as shown (a video's, or a picture's turn and crop, AS-6), a clip fitted to its turn (AS-20)
// handed that turn's seconds from its row's block. The export's plan hands its clips the same (lib/editxml.ts).
export function editsOf({ blocks, byId }: Stage, shot: OnScreen): (ClipEdit | null)[] {
  const row = shot.from ? byId.get(shot.from) : undefined;
  const b = row ? blocks.find((x) => x.kind === 'row' && x.id === row.id) : undefined;
  return shot.paths.map((p) => (row ? inSlot(editOf(row, p), b && turnOf(b, p)) : null));
}

// AS-22, AS-25: the inset clips on show at `t` seconds from the script's start, bottom to top (`placeOrder`, with the script's `layers`, AS-29b): one for
// each place in use (the latest started there, where two overlap), how far into it the playhead is (`at`), and its edit
// (a clip fitted to its own length, AS-20). The export's plan puts the same on its inset tracks (lib/editxml.ts), held
// so by inset.test.ts.
export type InsetNow = { clip: InsetClip; at: number; edit: ClipEdit | null };
export function insetsAt(insets: InsetClip[], byId: Map<string, Row>, t: number, layers: string[] = []): InsetNow[] {
  const on = new Map<string, InsetClip>();
  for (const c of insets) if (c.start <= t + 1e-6 && t < c.start + c.seconds - 1e-6) on.set(placeKey(c), c);
  if (!on.size) return [];
  return placeOrder(insets, layers).flatMap((key) => {
    const clip = on.get(key);
    if (!clip) return [];
    const row = byId.get(clip.id);
    return [{ clip, at: Math.max(0, t - clip.start), edit: row ? topEdit(row, clip) : null }];
  });
}

// One inset clip's player, from its row, its place in the row's line and its file (the preview keys its box so).
export const insetKey = (c: InsetClip) => `${c.id}/${c.n}/${c.path}`;

// Inset cuts (2026-12-17): the inset clips starting within `lead` seconds after `t`, soonest first (at most `max`),
// each at its own start. The preview makes their players ready, hidden and paused on their first frame, so a clip on
// top cuts in on time: made only at its cut, its box stood empty (black) 80 to 370 ms, then the clip ran late and
// jumped back (Kiva: "the insets don't cut smoothly").
const INSET_LEAD = 1.5;
export function insetsSoon(insets: InsetClip[], byId: Map<string, Row>, t: number, lead = INSET_LEAD, max = 2): InsetNow[] {
  return insets
    .filter((c) => c.start > t + 1e-6 && c.start <= t + lead)
    .sort((a, b) => a.start - b.start)
    .slice(0, max)
    .map((clip) => {
      const row = byId.get(clip.id);
      return { clip, at: 0, edit: row ? topEdit(row, clip) : null };
    });
}

// The inset clips that were on show (`before`) and stay a moment longer: each whose place now shows another clip
// whose player has no frame yet (`ready` holds the keys of those that have). The old picture holds there, never an
// empty box; the preview lets it go once the new one is ready, or after a short while at most.
export function heldOver(before: InsetNow[], now: InsetNow[], ready: Set<string>): InsetNow[] {
  const by = new Map(now.map((i) => [placeKey(i.clip), i.clip]));
  return before.filter((p) => {
    const c = by.get(placeKey(p.clip));
    return !!c && insetKey(c) !== insetKey(p.clip) && !ready.has(insetKey(c));
  });
}
