import { frameCell, insetBox, orderPictures, placeCells, sameAfter } from './collage';
import type { Row } from './script';
import { changeChoices, cutPlace, freeBox, pictureFiles, picks, placeKey, readChoices, rowPlaces, waitFor, type FreeBox, type Inset, type TimeBlock } from './timeline';

// Swapping a clip between the row's pictures (a collage's place, a sequence in a place, a row's sequence) and the clips
// on top (Kiva 2026-12-16: "easy ways to swap stuff between being used as a collage/sequence or inset"; mock-up
// https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB, Kiva's picks: Use as and drag, and "stays where it was"). A swap
// keeps the clip's file and its edit (its Files line, ` (timeline)` and all, is untouched), and, by Kiva's pick, its box
// on screen and its turn in time: a picture going on top starts at its turn, lasts it and stops at its row's end; a
// clip on top coming in keeps its box as a place set by hand. One change: the row's Files and Timeline line together.

// The clip being swapped: a clip on top (`n`, its place in the row's line) or one of the row's pictures.
export type Swapping = { top: number } | { path: string };
// Where it goes: its own place in the collage, joined to place `place` (its index, playing in turn there), or on top
// (`whole`: every picture of its place, one line on top, each in its turn).
export type SwapTo = { kind: 'own' } | { kind: 'join'; place: number } | { kind: 'top'; whole?: boolean };
export type Way = { name: string; to: SwapTo };

type Choices = ReturnType<typeof readChoices>;
const name = (path: string) => path.split('/').at(-1) ?? path;
// The row's places as they show: a collage's, or a sequence as one place (none with no pictures).
function placesNow(row: Row, c: Choices): string[][] {
  const shown = picks(row);
  return c.collage ? rowPlaces(row, c, shown) : shown.length ? [shown] : [];
}
// Each place's box now, in the frame's shape (as a box set by hand would be: what a picture there shows in).
function cellsNow(c: Choices, places: string[][], upright: boolean): FreeBox[] {
  if (!c.collage || places.length < 2) return places.map(() => ({ x: 0, y: 0, w: 100 }));
  return placeCells(places.length, c.layout, places.map((p) => c.boxes?.[p[0]]), upright).map((cell) => {
    const f = frameCell(cell);
    return freeBox(f.x, f.y, f.w);
  });
}

// What the clip can become here, for its Use as menu and its right-click list. Nothing for a clip whose file another
// clip on top also uses (the row couldn't show it as a picture and keep that one).
export function swapWays(row: Row, who: Swapping): Way[] {
  const c = readChoices(row.timeline), places = placesNow(row, c);
  if ('top' in who) {
    const clip = c.insets[who.top];
    // Its file must be one of the row's Files lines (a clip typed in the Timeline line alone has none to move).
    if (!clip || c.insets.some((x, k) => k !== who.top && x.path === clip.path) || !pictureFiles(row).some((f) => f.path === clip.path)) return [];
    const joins = places.map((_, i): Way => ({ name: c.collage && places.length > 1 ? `Joined to place ${i + 1}` : 'Joined to the row’s pictures, in turn', to: { kind: 'join', place: i } }));
    return [{ name: places.length ? 'Its own place in the collage' : 'The row’s picture', to: { kind: 'own' } }, ...joins];
  }
  const k = places.findIndex((p) => p.includes(who.path));
  if (k < 0) return [];
  const mine = places[k], out: Way[] = [];
  if (mine.length > 1) out.push({ name: 'Its own place in the collage', to: { kind: 'own' } });
  if (c.collage) places.forEach((_, i) => i !== k && out.push({ name: `Joined to place ${i + 1}`, to: { kind: 'join', place: i } }));
  out.push({ name: 'A clip on top', to: { kind: 'top' } });
  if (mine.length > 1) out.push({ name: c.collage && places.length > 1 ? `The whole place ${k + 1} on top (${mine.length} clips)` : `All ${mine.length} on top, in turn`, to: { kind: 'top', whole: true } });
  return out;
}

// The row with the clip swapped: its Files (the pictures' order, which says who shares a place) and its Timeline line,
// and a line saying what couldn't be kept, if anything. `block`: the row's block on the timeline (each picture's turn).
// `refused`: nothing changes, and why.
export function swapped(row: Row, block: TimeBlock & { kind: 'row' }, who: Swapping, to: SwapTo, upright = false): { files: string[]; line: string; said?: string } | { refused: string } | null {
  const c = readChoices(row.timeline), places = placesNow(row, c), cells = cellsNow(c, places, upright);
  let next: string[][], given: Record<string, FreeBox> = {}, pin = false, said: string | undefined;
  const turns = block.collage ? block.places : [block.shots];
  const turnOf = (path: string) => turns.flat().find((s) => s.path === path);
  const insets = [...c.insets];
  if ('top' in who) {
    const clip = insets[who.top];
    // Only what its Use as offers (a drag in the row panel's line too, AS-31c): a clip with no Files line of its own, or
    // whose file another clip on top also uses, would vanish from the row.
    if (!clip || to.kind === 'top' || !swapWays(row, who).length) return null;
    const box = clip.box ?? (({ x, y, w }) => freeBox(x * 100, y * 100, w * 100))(insetBox(clip.corner, clip.size));
    insets.splice(who.top, 1);
    if (to.kind === 'own') {
      next = [...places, [clip.path]];
      given = { [clip.path]: box };
      pin = true;
    } else next = places.map((p, i) => (i === to.place ? [...p, clip.path] : p));
    const end = clip.from + (clip.for ?? 0);
    if (!clip.stops && clip.for && end > block.seconds + 0.05) said = `${name(clip.path)} ran on past its row: as one of the row’s pictures it ends with the row.`;
  } else {
    const k = places.findIndex((p) => p.includes(who.path));
    if (k < 0) return null;
    if (to.kind === 'top') {
      const moving = to.whole ? places[k] : [who.path], went: string[] = [];
      for (const path of moving) {
        const t = turnOf(path);
        if (!t) continue;
        // `from` counts after a clip running on under the row; a turn partly under it keeps only what showed.
        const wait = waitFor(block, {}), seconds = t.seconds - Math.max(0, wait - t.start);
        if (seconds < 0.05) continue;
        const one: Inset = { path, from: Math.max(0, Math.round((t.start - wait) * 10) / 10), for: Math.round(seconds * 10) / 10, corner: 'top right', size: 'small', stops: true };
        // A picture that filled the frame would cover it all on top: it goes to the top right, small (Kiva's mock-up).
        if (c.collage && places.length > 1) one.box = cells[k];
        const free = freeSpot(insets, one);
        if (!free) said = `${name(path)} is on top where another clip on top already plays at that time: move one of them.`;
        insets.push({ ...one, ...free });
        went.push(path);
      }
      // Only what went on top leaves the row: a turn wholly under a clip running on from before shows nothing, so it
      // has nothing to take on top and stays (KP-61: the collage turned into a sequence with no word).
      if (!went.length) return { refused: `${name(who.path)} is wholly under a clip running on from an earlier row: nothing of it shows to put on top.` };
      next = places.map((p) => p.filter((x) => !went.includes(x))).filter((p) => p.length);
      pin = next.length !== places.length;
    } else if (to.kind === 'own') next = [...places.map((p) => p.filter((x) => x !== who.path)), [who.path]];
    else {
      next = places.map((p, i) => (i === to.place ? [...p, who.path] : p.filter((x) => x !== who.path))).filter((p) => p.length);
      pin = next.length !== places.length;
    }
  }
  const moved = 'top' in who ? c.insets[who.top].path : who.path;
  const files = orderPictures(row.files, next.flat());
  const line = changeChoices({ ...row, files }, (x) => {
    x.insets = insets;
    // A row of one picture or one place is a sequence filling the frame; two or more places make a collage.
    const collage = next.length > 1;
    if (collage && !x.collage) x.collage = true;
    if (!collage) x.collage = false;
    x.same = sameAfter(x.same, collage ? next : []);
    x.boxes = boxesAfter(x, places, next, cells, given, pin && collage, moved);
    if (pin && collage) delete x.layout; // every place is set by hand now
    cutsAfter(x, places, next, moved, turns, turnOf);
    // A row with no words takes its length from its pictures: it keeps the length it had (its clips on top too).
    if (!block.take && !row.dialogue.trim() && !row.onScreen.trim() && x.lasts === null) x.lasts = Math.round(block.seconds * 10) / 10;
    // `clip runs` / `waits` is the last picture's: another last picture doesn't take it over.
    if (x.clip !== 'stops' && places.flat().at(-1) !== next.flat().at(-1)) {
      x.clip = 'stops';
      said ??= 'The row’s last picture changed: it no longer runs on under the next rows.';
    }
  });
  return { files, line, ...(said ? { said } : {}) };
}

// The places' boxes set by hand, after the swap: by place, as `handOn` hands them on (a place keeps its box whoever is
// first in it). `pin`: the count of places changed, so every place that was there keeps where it showed (Kiva's pick:
// nothing jumps), and a clip from on top keeps its box (`given`).
function boxesAfter(c: Choices, was: string[][], next: string[][], cells: FreeBox[], given: Record<string, FreeBox>, pin: boolean, moved: string) {
  const old = new Set(was.flat());
  const boxes: Record<string, FreeBox> = Object.fromEntries(Object.entries(c.boxes ?? {}).filter(([path]) => !old.has(path) && path !== moved));
  for (const p of next) {
    const from = was.findIndex((q) => q.some((x) => x !== moved && p.includes(x)));
    const box = given[p[0]] ?? (from < 0 ? undefined : c.boxes?.[was[from][0]] ?? (pin ? cells[from] : undefined));
    // Back to one place, a box filling the frame says nothing a sequence doesn't (the one a swap in had pinned).
    if (box && (next.length > 1 || box.w < 100)) boxes[p[0]] = box;
  }
  return Object.keys(boxes).length ? boxes : undefined;
}

// The cuts (on a word, at a time) belong to the one place that turns. A picture leaving it takes its own cut with it
// (the first's: the next one's, which now starts the place); any other change of which place turns drops them, as the
// cuts would be another place's.
function cutsAfter(c: Choices, was: string[][], next: string[][], moved: string, turns: { path: string; start: number }[][], turnOf: (path: string) => { start: number } | undefined) {
  const before = cutPlace(was), after = cutPlace(next);
  if (!c.cuts.length && !c.at?.length) return;
  if (!before) return void (after && ((c.cuts = []), (c.at = undefined))); // cuts no place used would land on this one
  const same = after && after.filter((x) => x !== moved).join('\n') === before.filter((x) => x !== moved).join('\n');
  if (!same) return void ((c.cuts = []), (c.at = undefined));
  const j = before.indexOf(moved);
  if (j < 0) return; // it joined the place that turns: it plays last, sharing the time after the last cut
  const gone = before[Math.max(1, j)], starts = before.map((p) => turnOf(p)?.start ?? NaN), t = turnOf(gone)?.start;
  if (t === undefined || !turns.length) return;
  const isTime = (s: number) => (c.at ?? []).some((a) => Math.abs(a - s) < 0.06);
  if (isTime(t)) {
    const at = (c.at ?? []).filter((a) => Math.abs(a - t) >= 0.06);
    c.at = at.length ? at : undefined;
    return;
  }
  const words = starts.slice(1, Math.max(1, j)).filter((s) => !isTime(s)).length;
  c.cuts = c.cuts.filter((_, i) => i !== words);
}


// The swap in its row, found by id among the timeline's blocks: the row's new Files and line (null when it can't be).
export function swapIn(blocks: TimeBlock[], byId: Map<string, Row>, id: string, who: Swapping, to: SwapTo, upright: boolean) {
  const row = byId.get(id), b = blocks.find((x): x is TimeBlock & { kind: 'row' } => x.kind === 'row' && x.id === id);
  const out = row && b ? swapped(row, b, who, to, upright) : null;
  return out && ('refused' in out ? out : { id, ...out });
}
// The ways as a right-click list (lib/acts.ts), each the same call as its Use as menu's.
export const swapActs = (ways: Way[], run: (to: SwapTo) => void) => ways.map((w) => ({ name: `Use as: ${w.name}`, run: () => run(w.to) }));

// Where a clip going on top can play: its own box, else the first free corner (small), where no clip on top of this row
// overlaps it in time (AS-29a: no two clips at once in one place). Null when every one is taken.
const CORNER_SPOTS: Pick<Inset, 'corner' | 'size'>[] = (['top right', 'top left', 'bottom right', 'bottom left'] as const).map((corner) => ({ corner, size: 'small' }));
export function freeSpot(insets: Inset[], one: Inset): Partial<Inset> | null {
  const end = (i: Inset) => i.from + (i.for ?? Infinity);
  const taken = (p: Partial<Inset>) => insets.some((i) => placeKey(i) === placeKey({ ...one, ...p }) && i.from < end(one) - 0.05 && one.from < end(i) - 0.05);
  const tries: Partial<Inset>[] = [{}, ...(one.box ? [{ box: undefined }] : []), ...CORNER_SPOTS];
  return tries.find((p) => !taken(p)) ?? null;
}
