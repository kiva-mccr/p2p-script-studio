// What was changed on this computer while the drive was down (LF-2b, docs/local-folder.md), one list per script beside
// the scripts kept here: it is what goes to the team's folder when the drive is back (lib/sendback.ts).

import { readJson, writeText } from './files';
import { listing } from './read';

type Dir = FileSystemDirectoryHandle;

// `files`: paths written here. `gone`: the team's files removed here. `base`: the text a team's .md file had before it
// was first changed here ('' when there was none), to tell this person's changes from the ones made meanwhile.
export type Journal = { v: 1; files: string[]; gone: string[]; base: Record<string, string> };

const FOLDER = '.edits'; // apart from `.kept`: pruning goes by the names in there
const folder = (kept: Dir, create = false) => kept.getDirectoryHandle(FOLDER, { create });

/** The scripts with edits waiting to be sent, by folder name ('.studio' for the picked folder's own records). */
export async function edited(kept: Dir): Promise<string[]> {
  const at = await folder(kept).catch(() => null);
  return at ? (await listing(at)).flatMap(({ name }) => (name.endsWith('.json') ? [name.slice(0, -5)] : [])).sort() : [];
}

/** What was changed in `script`, or null when nothing was. Throws when its list is there but can't be read. */
export async function editsOf(kept: Dir, script: string): Promise<Journal | null> {
  const at = await folder(kept).catch(() => null);
  if (!at || !(await at.getFileHandle(`${script}.json`).then(() => true, () => false))) return null;
  const found = await readJson<Journal>(at, `${script}.json`);
  if (!found) throw new Error(`The list of edits to ${script} couldn't be read.`);
  return found;
}

// Read, changed and written as one, whichever tab asks, and always from the file: two tabs may edit one script.
const change = (kept: Dir, script: string, edit: (journal: Journal) => void): Promise<void> => navigator.locks.request('scripts-edits', async () => {
  const before = await editsOf(kept, script);
  const journal = before ? structuredClone(before) : { v: 1 as const, files: [], gone: [], base: {} };
  edit(journal);
  const text = JSON.stringify(journal);
  if (text !== JSON.stringify(before)) await writeText(await folder(kept, true), `${script}.json`, text);
});

/** `path` is about to be written here ('' for none: only `base` is new). */
export const noteWritten = (kept: Dir, script: string, path: string, base: Record<string, string> = {}): Promise<void> => change(kept, script, (j) => {
  if (path && !j.files.includes(path)) j.files.push(path);
  j.gone = j.gone.filter((p) => p !== path);
  j.base = { ...base, ...j.base }; // the first one stays
});

/** `path` is about to be removed here. `theirs`: it came from the team's folder, so it goes from there too. */
export const noteRemoved = (kept: Dir, script: string, path: string, theirs: boolean): Promise<void> => change(kept, script, (j) => {
  j.files = j.files.filter((p) => p !== path);
  if (theirs && !j.gone.includes(path)) j.gone.push(path);
});

/** Everything in `script` was sent. */
export const forgetEdits = async (kept: Dir, script: string): Promise<void> => (await folder(kept)).removeEntry(`${script}.json`);
