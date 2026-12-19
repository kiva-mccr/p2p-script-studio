import { frameCell, placeColour, type Cell } from './collage';
import type { Grab } from './boxsnap';
import type { Outline } from './insetstack';
import type { InsetNow } from './onscreen';
import { collagePlaces } from './places';
import type { Row } from './script';
import { boxOf, placeOf } from './spots';
import { changeChoices, placeKey, readChoices, type FreeBox, type TimeBlock } from './timeline';

// The boxes grabbed on the big preview (clip unification step 7, AS-23, Kiva's picks 2026-12-16): what can be grabbed
// and what a drop writes, for screens/Timeline.svelte (which keeps the picks) and screens/PreviewBoxes.svelte.

export type Picked = { row: Row; places: string[][]; cells: Cell[] };
// The collage row picked, while the preview shows it (`now`, the block under the playhead) and it has two places or more.
export function pickedCollage(row: Row | undefined, block: TimeBlock | undefined, now: string | undefined, upright: boolean): Picked | null {
  if (!row || block?.kind !== 'row' || !block.collage || now !== row.id) return null;
  const c = collagePlaces(row, block.picks, upright);
  return c.places.length > 1 ? { row, ...c } : null;
}

const name = (path: string) => path.split('/').at(-1) ?? path;
// The boxes, back to front: the collage's places (`place:<n>`, numbered and coloured, `lit` lights one), each clip on top
// on show (its place key), and an empty line's place outlined from the tracks. A clip off show at the playhead gives no
// box: it is moved only while on show (Kiva 2026-12-19).
export function grabsOf(collage: Picked | null, insets: InsetNow[], pointed: Outline | null, lit: number): Grab[] {
  const out: Grab[] = (collage?.cells ?? []).map((cell, i) => {
    const f = frameCell(cell);
    return { key: `place:${i}`, box: { x: f.x, y: f.y, w: f.w }, label: `${i + 1} · ${collage!.places[i].map(name).join(', ')}`, colour: placeColour(i), lit: lit === i };
  });
  for (const n of insets) out.push({ key: placeKey(n.clip), box: boxOf(n.clip), label: name(n.clip.path) });
  if (pointed && !pointed.clip && !out.some((g) => g.key === pointed.key)) out.push({ key: pointed.key, box: boxOf(pointed.place), label: 'This place' });
  return out;
}

// AS-29b, step 7: a clip on top's place moved or sized: every clip in it, in whichever row, and its line in the layers
// (front matter), written in the old words where they say it (`placeOf`). Null when another place is already there
// (the two lines would join), undefined when it didn't move.
export function movePlace(rows: Row[], layers: string[], key: string, box: FreeBox): { lines: [string, string][]; layers: string[]; to: string } | null | undefined {
  const place = placeOf(box), to = placeKey(place);
  if (to === key) return undefined;
  if (layers.includes(to)) return null;
  const lines: [string, string][] = [];
  for (const row of rows) {
    const { insets: mine } = readChoices(row.timeline);
    if (mine.some((i) => placeKey(i) === to)) return null;
    if (mine.some((i) => placeKey(i) === key)) lines.push([row.id, changeChoices(row, (c) => (c.insets = c.insets.map((i) => (placeKey(i) === key ? { ...i, ...place } : i))))]);
  }
  return { lines, layers: layers.map((k) => (k === key ? to : k)), to };
}
