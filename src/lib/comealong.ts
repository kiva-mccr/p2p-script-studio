// Comments follow their row through a join (HI-4d): when Join Lines takes a cell from another branch, the open
// comments on that cell come into the branch joined into, marked "from …", and so does the row's flag. A join that
// closes a branch sets its other open comments aside there, and Split Off brings them all along (#780). See comealong.md.
import { listBranches, WORKING } from './branches';
import { addNote, fieldText, flagNotes, listNotes, notesIn, threads, type Field, type Note } from './comments';
import { listVersions, type Version } from './history';
import { parseVersion, rows, type Row } from './script';

const FIELDS: Field[] = ['dialogue', 'on_screen', 'files'];
type Follow = { about: string; branch: string; from: string; aside?: true };
const byId = (text: string) => new Map<string, Row>(rows(parseVersion(text)).map((row) => [row.id, row]));

/** The comments that come along with a join into `into`: for each cell the join changed (`before` to `after`) to
 * what a version of another branch (`sources`) has there, the open comments and suggestions that branch shows on
 * that cell and `into` doesn't show yet. `nameOf` names a branch for the card. */
export function followers(notes: Note[], before: string, after: string, sources: Version[], into: string, nameOf: (branch: string) => string): Follow[] {
  const others = sources.filter((v) => (v.branch ?? '') !== into).map((v) => ({ branch: v.branch ?? '', rows: byId(v.text) }));
  if (!others.length) return [];
  const was = byId(before);
  const here = new Set(notesIn(notes, into).filter((n) => !n.aside).map((n) => n.id)); // one set aside comes along open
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

/** A join that closed the branches `closed` (#780, Kiva's words: "out of the way but not completely forgotten"): their
 * open comments and suggestions that `into` doesn't show yet come along set aside, folded under Open there. */
export function asideFollowers(notes: Note[], closed: string[], into: string, nameOf: (branch: string) => string): Follow[] {
  const here = new Set(notesIn(notes, into).map((n) => n.id));
  return closed.flatMap((b) => threads(notesIn(notes, b)).filter((t) => !t.resolved && !here.has(t.comment.id)).map((t): Follow => ({ about: t.comment.id, branch: into, from: t.aside ?? nameOf(b), aside: true })));
}

/** Split Off from a version of `source` into the new branch `into` (#780, Kiva's pick A): every open comment and
 * suggestion `source` shows comes along, marked "from …" (one set aside there stays aside, still from its closed
 * branch), and so does every flagged row. Resolved ones stay behind. */
export function splitFollowers(notes: Note[], source: string, into: string, nameOf: (branch: string) => string): Follow[] {
  const shown = notesIn(notes, source);
  const open = threads(shown).filter((t) => !t.resolved);
  const flagged = [...flagNotes(shown).values()].filter((f) => f.kind === 'flag');
  return [
    ...open.map((t): Follow => (t.aside ? { about: t.comment.id, branch: into, from: t.aside, aside: true } : { about: t.comment.id, branch: into, from: nameOf(source) })),
    ...flagged.map((f): Follow => ({ about: f.id, branch: into, from: nameOf(source) })),
  ];
}

// Writes a `follow` for each, and hands back how to take them back (an Undo): an `unfollow` for each.
async function follow(dir: FileSystemDirectoryHandle, follows: Follow[], who: string): Promise<() => Promise<void>> {
  let last = 0;
  for (const f of follows) last = Date.parse((await addNote(dir, { kind: 'follow', who, ...f })).when);
  return async () => {
    // Always later than the follow it takes back: the newest of the two counts, to the millisecond.
    const now = new Date(Math.max(Date.now(), last + 1));
    for (const { about, branch } of follows) await addNote(dir, { kind: 'unfollow', who, about, branch }, now);
  };
}
const namer = async (dir: FileSystemDirectoryHandle) => {
  const names = new Map((await listBranches(dir)).map((b) => [b.id, b.name]));
  return (branch: string) => (branch ? (names.get(branch) ?? 'Branch') : WORKING);
};

/** After a join in `into` made from the versions `from`, which closed the branches `closed`: writes a `follow` for each
 * comment that comes along, and one set aside for each other open comment of a closed branch. Returns how to take
 * them back (the join's Undo). Nothing is written when none does. */
export async function comeAlong(dir: FileSystemDirectoryHandle, before: string, after: string, from: string[], into: string, who: string, closed: string[] = []): Promise<() => Promise<void>> {
  const [notes, versions] = await Promise.all([listNotes(dir), listVersions(dir)]);
  const sources = versions.filter((v) => from.includes(v.id));
  if (!sources.some((v) => (v.branch ?? '') !== into) && !closed.length) return async () => {};
  const nameOf = await namer(dir);
  const follows = followers(notes, before, after, sources, into, nameOf);
  const taken = new Set(follows.map((f) => f.about));
  return follow(dir, [...follows, ...asideFollowers(notes, closed, into, nameOf).filter((f) => !taken.has(f.about))], who);
}

/** After Split Off made the branch `into` from a version of `source`: its open comments and flags come along. */
export async function carryOnSplit(dir: FileSystemDirectoryHandle, source: string, into: string, who: string): Promise<void> {
  const notes = await listNotes(dir);
  await follow(dir, splitFollowers(notes, source, into, await namer(dir)), who);
}
