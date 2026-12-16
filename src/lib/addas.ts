import { orderPictures, sameAfter } from './collage';
import { markTimelineOnly, withLine } from './fileline';
import type { Row } from './script';
import { shownFiles } from './shown';
import { freeSpot } from './swap';
import { changeChoices, cutPlace, picks, readChoices, rowPlaces, type Inset, type TimeBlock } from './timeline';

// Several files added to a row at once (Kiva 2026-12-16: "if there is a sequence it goes in the sequence, if only a
// collage it adds to the collage"; "Add as" beside Add, her pick): what they become. `sequence`: they play in turn in
// the row's sequence, or in the collage's place that already plays in turn; `collage`: each its own place (a row's
// sequence before stays as place 1); `top`: each a clip on top for the row, in a free corner.
export type AddAs = 'sequence' | 'collage' | 'top';
export const ADD_AS: { as: AddAs; name: string }[] = [
  { as: 'sequence', name: 'Sequence' },
  { as: 'collage', name: 'Collage' },
  { as: 'top', name: 'On top' },
];

// What the row already is, for `count` files coming: a collage adds places, unless one of its places plays in turn
// (they join it); a sequence of two or more takes them in turn; an empty row or a row of one picture gets a collage
// when several come at once, else the one joins it in turn (as before).
export function addAsFor(row: Row, count: number): AddAs {
  const c = readChoices(row.timeline), shown = picks(row);
  if (c.collage && shown.length) {
    const places = rowPlaces(row, c, shown);
    if (places.length > 1) return cutPlace(places) ? 'sequence' : 'collage';
  }
  if (shown.length >= 2) return 'sequence';
  return count >= 2 ? 'collage' : 'sequence';
}

const pathOf = (line: string) => { const r = shownFiles([line])[0]?.ref; return r?.kind === 'path' ? r.target : ''; };
// The pictures among `lines` the row doesn't have yet: only they count for what the row becomes (a PDF or a file
// already there added beside one new picture doesn't make a collage).
function newPictures(row: Row, lines: string[]): string[] {
  const had = new Set(row.files.map(pathOf).filter(Boolean));
  return [...new Set(lines.map(pathOf))].filter((p) => p && !had.has(p) && picks({ ...row, files: [...row.files, p], timeline: '' }).includes(p));
}
export const addAsForLines = (row: Row, lines: string[]) => addAsFor(row, newPictures(row, lines).length);

// The row's Files and Timeline line with `lines` added `as` said, in their order, and a line saying what couldn't be
// done, if anything. A file the row already has is not added again; a file that isn't a picture (a PDF, a link) is
// only added to Files, as it is.
export function addedAs(row: Row, lines: string[], as: AddAs): { files: string[]; line: string; said?: string } {
  const c = readChoices(row.timeline), shown = picks(row);
  const places = c.collage ? rowPlaces(row, c, shown) : shown.length ? [shown] : [];
  const fresh = new Set(newPictures(row, lines));
  if (as === 'top') {
    const files = lines.reduce((list, l) => withLine(list, fresh.has(pathOf(l)) ? markTimelineOnly(l) : l), row.files);
    let said: string | undefined;
    const line = changeChoices({ ...row, files }, (x) => {
      for (const path of fresh) {
        const one: Inset = { path, from: 0, for: null, corner: 'top right', size: 'small' };
        const free = freeSpot(x.insets, one);
        if (!free) said = 'Every corner already has a clip on top then: some of the new clips share one. Move them on the preview.';
        x.insets.push({ ...one, ...free });
      }
    });
    return { files, line, ...(said ? { said } : {}) };
  }
  const files = lines.reduce((list, l) => withLine(list, l), row.files);
  const added = picks({ ...row, files }).filter((p) => fresh.has(p));
  if (!added.length) return { files, line: row.timeline };
  let next: string[][];
  if (as === 'collage') next = [...places, ...added.map((p) => [p])];
  else {
    const k = places.length > 1 ? Math.max(0, places.indexOf(cutPlace(places) ?? places.at(-1)!)) : 0;
    next = places.length ? places.map((p, i) => (i === k ? [...p, ...added] : p)) : [added];
  }
  const ordered = orderPictures(files, next.flat());
  let said: string | undefined;
  const line = changeChoices({ ...row, files: ordered }, (x) => {
    const collage = next.length > 1;
    x.collage = collage;
    x.same = sameAfter(x.same, collage ? next : []);
    // A ready-made layout is for its count of places: with more, it is dropped (places set by hand keep their boxes).
    if (next.length !== places.length) delete x.layout;
    // `clip runs` / `waits` is the last picture's: a new last picture doesn't take it over (as lib/swap.ts).
    if (x.clip !== 'stops' && places.flat().at(-1) !== next.flat().at(-1)) {
      x.clip = 'stops';
      said = 'The row’s last picture changed: it no longer runs on under the next rows.';
    }
  });
  return { files: ordered, line, ...(said ? { said } : {}) };
}

// Several clips on top added at once on the timeline (TimelineTracks): where the next goes, at `at` s, in the row
// there: the first small corner no clip on top of it plays in then (`freeSpot`), top right first; `say` when none is.
export function spotOnTop(blocks: TimeBlock[], byId: Map<string, Row>, at: number, say: (message: string) => void): Pick<Inset, 'corner' | 'size' | 'box'> {
  const b = blocks.findLast((x) => x.kind === 'row' && x.start <= at + 1e-6) ?? blocks.find((x) => x.kind === 'row');
  const row = b && byId.get(b.id);
  const one: Inset = { path: '', from: b ? Math.max(0, at - b.start) : 0, for: null, corner: 'top right', size: 'small' };
  const free = row ? freeSpot(readChoices(row.timeline).insets, one) : {};
  if (!free) say('Every corner already has a clip on top there: some of the new clips share one. Move them on the preview.');
  const spot = { ...one, ...free };
  return { corner: spot.corner, size: spot.size, ...(spot.box ? { box: spot.box } : {}) };
}
