import { orderPictures, sameAfter } from './collage';
import { markTimelineOnly, withLine } from './fileline';
import type { Row } from './script';
import { shownFiles } from './shown';
import { freeSpot } from './swap';
import { changeChoices, cutPlace, picks, readChoices, rowPlaces, type Inset } from './timeline';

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

// The row's Files and Timeline line with `lines` added `as` said, in their order. A file the row already has is not
// added again; a file that isn't a picture (a PDF, a link) is only added to Files.
export function addedAs(row: Row, lines: string[], as: AddAs): { files: string[]; line: string } {
  const c = readChoices(row.timeline), shown = picks(row);
  const places = c.collage ? rowPlaces(row, c, shown) : shown.length ? [shown] : [];
  const had = new Set(row.files.map(pathOf).filter(Boolean));
  const fresh = lines.filter((l) => { const p = pathOf(l); return !p || !had.has(p); });
  if (as === 'top') {
    const files = fresh.reduce((list, l) => withLine(list, pathOf(l) ? markTimelineOnly(l) : l), row.files);
    const tops = fresh.map(pathOf).filter((p) => p && picks({ ...row, files: withLine(row.files, p) }).includes(p));
    return { files, line: changeChoices({ ...row, files }, (x) => {
      for (const path of tops) {
        const one: Inset = { path, from: 0, for: null, corner: 'top right', size: 'small' };
        x.insets.push({ ...one, ...(freeSpot(x.insets, one) ?? {}) });
      }
    }) };
  }
  const files = fresh.reduce((list, l) => withLine(list, l), row.files);
  const after = picks({ ...row, files }), added = after.filter((p) => !shown.includes(p));
  if (!added.length) return { files, line: row.timeline };
  let next: string[][];
  if (as === 'collage') next = [...places, ...added.map((p) => [p])];
  else {
    const k = places.length > 1 ? Math.max(0, places.indexOf(cutPlace(places) ?? places.at(-1)!)) : 0;
    next = places.length ? places.map((p, i) => (i === k ? [...p, ...added] : p)) : [added];
  }
  const ordered = orderPictures(files, next.flat());
  return { files: ordered, line: changeChoices({ ...row, files: ordered }, (x) => {
    const collage = next.length > 1;
    x.collage = collage;
    x.same = sameAfter(x.same, collage ? next : []);
  }) };
}
