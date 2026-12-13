// Comments follow their row through a join (HI-4d): when Join Lines takes a cell from another branch, the open
// comments on that cell come into the branch joined into, marked "from …", and so does the row's flag. See comealong.md.
import { listBranches, WORKING } from './branches';
import { addNote, fieldText, flagNotes, listNotes, notesIn, threads, type Field, type Note } from './comments';
import { listVersions, type Version } from './history';
import { parseVersion, rows, type Row } from './script';

const FIELDS: Field[] = ['dialogue', 'on_screen', 'files'];
type Follow = { about: string; branch: string; from: string };
const byId = (text: string) => new Map<string, Row>(rows(parseVersion(text)).map((row) => [row.id, row]));

/** The comments that come along with a join into `into`: for each cell the join changed (`before` to `after`) to
 * what a version of another branch (`sources`) has there, the open comments and suggestions that branch shows on
 * that cell and `into` doesn't show yet. `nameOf` names a branch for the card. */
export function followers(notes: Note[], before: string, after: string, sources: Version[], into: string, nameOf: (branch: string) => string): Follow[] {
  const others = sources.filter((v) => (v.branch ?? '') !== into).map((v) => ({ branch: v.branch ?? '', rows: byId(v.text) }));
  if (!others.length) return [];
  const was = byId(before);
  const here = new Set(notesIn(notes, into).map((n) => n.id));
  const shownIn = new Map<string, ReturnType<typeof threads>>();
  const open = (branch: string) => shownIn.get(branch) ?? shownIn.set(branch, threads(notesIn(notes, branch)).filter((t) => !t.resolved)).get(branch)!;
  const flagsIn = new Map<string, Map<string, Note>>();
  const flagOf = (branch: string, row: string) => (flagsIn.get(branch) ?? flagsIn.set(branch, flagNotes(notesIn(notes, branch))).get(branch)!).get(row);
  const found = new Map<string, Follow>();
  for (const row of byId(after).values()) {
    for (const field of FIELDS) {
      const now = fieldText(row, field);
      const old = was.get(row.id);
      if (old && fieldText(old, field) === now) continue;
      const source = others.find((o) => o.rows.has(row.id) && fieldText(o.rows.get(row.id)!, field) === now);
      if (!source) continue;
      // The row's flag comes along with any of its cells, while it is flagged there (an unflag stays put).
      const flag = flagOf(source.branch, row.id);
      if (flag?.kind === 'flag' && !here.has(flag.id)) found.set(flag.id, { about: flag.id, branch: into, from: nameOf(source.branch) });
      for (const t of open(source.branch)) {
        if (t.comment.row !== row.id || (t.comment.field ?? 'dialogue') !== field || here.has(t.comment.id)) continue;
        found.set(t.comment.id, { about: t.comment.id, branch: into, from: nameOf(source.branch) });
      }
    }
  }
  return [...found.values()];
}

/** After a join in `into` made from the versions `from`: writes a `follow` for each comment that comes along.
 * Returns how to take them back (the join's Undo): an `unfollow` for each. Nothing is written when none does. */
export async function comeAlong(dir: FileSystemDirectoryHandle, before: string, after: string, from: string[], into: string, who: string): Promise<() => Promise<void>> {
  const [notes, versions] = await Promise.all([listNotes(dir), listVersions(dir)]);
  const sources = versions.filter((v) => from.includes(v.id));
  if (!sources.some((v) => (v.branch ?? '') !== into)) return async () => {};
  const names = new Map((await listBranches(dir)).map((b) => [b.id, b.name]));
  const follows = followers(notes, before, after, sources, into, (branch) => (branch ? (names.get(branch) ?? 'Branch') : WORKING));
  let last = 0;
  for (const f of follows) last = Date.parse((await addNote(dir, { kind: 'follow', who, ...f })).when);
  return async () => {
    // Always later than the follow it takes back: the newest of the two counts, to the millisecond.
    const now = new Date(Math.max(Date.now(), last + 1));
    for (const { about, branch } of follows) await addNote(dir, { kind: 'unfollow', who, about, branch }, now);
  };
}
