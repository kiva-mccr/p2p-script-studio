// Quick-add (AS-18, Kiva's picks 2026-12-14, mock-up https://claude.ai/artifact/6y7zEg1CAirZTadsYYsNfK): a note
// still to find or film is filled from the Assets tab, in every row that has it, and a missing file is found again.
// The screen is screens/Assets.svelte; this is what it does to the script's rows, so it can be tested on its own.
import { assetKey } from './assets';
import { noteWords } from './finders';
import { safeName } from './folder';
import { markTimelineOnly, readFileRef, timelineOnly, type Script } from './script';

// The name a file gets from the note it fills (Kiva's pick: "after the note"): the note's words without its
// "(to find)" mark or its people, made safe, with the chosen file's extension. The file's own name if no words are
// left. "Drone shot of a river (to find: Ana)" and DJI_0042.MP4 give "Drone shot of a river.mp4".
export function noteName(note: string, file: string): string {
  const words = safeName(noteWords(note)).slice(0, 80).trim();
  const dot = file.lastIndexOf('.');
  return words ? words + (dot > 0 ? file.slice(dot).toLowerCase() : '') : file;
}

// What a fill changed in one row: the note it took out and the lines it put in its place, so Undo can swap them back.
export type Filled = { id: string; note: string; put: string[] }[];

const isNote = (line: string, key: string) => {
  const ref = readFileRef(line.trim());
  return ref.kind === 'words' && assetKey(ref) === key;
};
const sameRef = (a: string, b: string) => {
  const [x, y] = [readFileRef(a.trim()), readFileRef(b.trim())];
  return x.kind === y.kind && x.kind !== 'words' && x.target === y.target;
};

// Every row's note with this key (lib/assets.ts: its words, ignoring case and people) becomes `lines`, where the note
// was, in the order given. A note marked " (timeline)" passes the mark on; a line the row already has (or that comes
// twice in `lines`) isn't added twice; a second copy of the note in one row goes.
export function fillNote(script: Script, key: string, lines: string[]): Filled {
  const done: Filled = [];
  for (const block of script.blocks) {
    if (block.type !== 'row') continue;
    const at = block.files.findIndex((line) => isNote(line, key));
    if (at < 0) continue;
    const note = block.files[at];
    const others = block.files.filter((line) => !isNote(line, key));
    const put: string[] = [];
    for (const line of lines.map((l) => (timelineOnly(note) ? markTimelineOnly(l) : l)))
      if (![...others, ...put].some((o) => sameRef(o, line))) put.push(line); // AS-4 can hand back one file twice
    const before = block.files.slice(0, at).filter((line) => !isNote(line, key));
    block.files = [...before, ...put, ...others.slice(before.length)];
    done.push({ id: block.id, note, put });
  }
  return done;
}

// Undo: in each row filled, the lines put in go and the note comes back where the first of them is (or at the end, if
// they were all taken out since). A row deleted since is left.
export function unfill(script: Script, filled: Filled): void {
  for (const { id, note, put } of filled) {
    const block = script.blocks.find((b) => b.type === 'row' && b.id === id);
    if (!block || block.type !== 'row' || block.files.includes(note)) continue;
    const at = block.files.findIndex((line) => put.includes(line));
    const rest = block.files.filter((line) => !put.includes(line));
    rest.splice(at < 0 ? rest.length : at, 0, note);
    block.files = rest;
  }
}

// The file a reused line names (its options left off): what a missing file's rows are pointed at.
export const pathOf = (line: string): string => readFileRef(line.trim()).target;

// A missing file found again (Kiva's pick: missing files too): the name its copy gets in assets/. The missing name
// when the chosen file is the same kind (its extension, ignoring case), so no row changes; else the missing name's
// stem with the chosen file's extension (a .png picked for a missing .jpg is never stored as a .jpg).
export function foundName(missing: string, file: string): string {
  const dot = (n: string) => (n.lastIndexOf('.') > 0 ? n.lastIndexOf('.') : n.length);
  const ext = file.slice(dot(file)).toLowerCase();
  return missing.slice(dot(missing)).toLowerCase() === ext ? missing : missing.slice(0, dot(missing)) + ext;
}
