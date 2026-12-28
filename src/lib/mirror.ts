// The scripts opened on this computer, kept whole in its own folder (LF-2a, docs/local-folder.md): their text,
// comments, History, takes' notes and small files, laid out as in the team's folder, so they can be opened while the
// drive is down. Big files are lib/localcopies.svelte.ts's. Nothing is ever written from here to the team's folder.

import { eachAtOnce } from './atonce';
import { readJson, writeFile, writeText } from './files';
import { knob } from './knobs';
import { copies, watchCopies, worthCopy } from './localcopies.svelte';
import { local } from './localfolder.svelte';
import { heard } from './news';
import { listing, plainFile } from './read';

type Dir = FileSystemDirectoryHandle;

// What is kept of one script (or of the picked folder's own `.studio/`, under SHARED). `files`: each file's path and
// its date and size in the team's folder when it was copied. `big`: the same for the files left to the copies of big
// files. `when`: the last time everything was as in the team's folder.
type Kept = { v: 1; when: string; files: Record<string, string>; big: Record<string, string> };

const DIR = 'scripts';
const INDEX = '.kept'; // beside the scripts, one file each: a name starting with a dot is never taken for a script
const SHARED = '.studio';
const SHARED_FOLDERS = ['people', 'layouts', 'screenpages'];
const AT_ONCE = 4; // fewer than the readers' eight: whoever is working has the drive first
const none = (): Kept => ({ v: 1, when: '', files: {}, big: {} });

/** Whether the file or folder at `path` in a script is left out: who is here now, the list's summaries (both stale at
 * once) and files still being written. */
export function skipped(path: string[]): boolean {
  if (path.at(-1)!.endsWith('.crswap')) return true;
  if (path[0] !== '.studio') return false;
  const folder = path[1] === 'branches' ? path[3] : path[1]; // a branch's working copy has its own (HI-4c)
  return folder === 'editing' || folder === 'summary' || folder === 'news';
}

// `.studio/` files are written once and never changed (docs/studio-folder.md), but for a branch's script.md.
const writtenOnce = (path: string[]) => path[0] === '.studio' && path.at(-1) !== 'script.md';

/** Brings `to` in step with `from`, a script's folder, given what was kept before; hands back what is kept now.
 * `full` looks at every file's date; otherwise only at the text's, and at names not seen before in `.studio/`.
 * Throws, with nothing removed, when the folder can't be listed. */
export async function bring(from: Dir, to: Dir, before: Kept, full: boolean, want: (path: string[]) => boolean = () => true): Promise<Kept> {
  const small = knob('copies-from', 64 * 1024);
  const found: { path: string[]; handle: FileSystemFileHandle }[] = [];
  const walk = async (dir: Dir, at: string[]): Promise<void> => {
    const folders: [Dir, string[]][] = [];
    for (const entry of await listing(dir)) {
      const path = [...at, entry.name];
      if (skipped(path) || !want(path)) continue;
      if (entry.kind === 'file') found.push({ path, handle: entry as FileSystemFileHandle });
      else if (full || path[0] === '.studio') folders.push([entry as Dir, path]);
    }
    await eachAtOnce(folders, ([folder, path]) => walk(folder, path), AT_ONCE);
  };
  await walk(from, []);

  const now: Kept = { ...none(), when: before.when };
  // A short look doesn't list assets/ and voice/: what is kept of them stays.
  if (!full) {
    for (const part of ['files', 'big'] as const) {
      for (const [key, stamp] of Object.entries(before[part])) if (key.includes('/') && !key.startsWith('.studio/')) now[part][key] = stamp;
    }
  }
  let missed = false;
  // The records first, then the text: a change folded into script.md between the two is then in both, which is harmless.
  found.sort((a, b) => +writtenOnce(b.path) - +writtenOnce(a.path));
  await eachAtOnce(found, async ({ path, handle }) => {
    const key = path.join('/');
    const had = before.files[key];
    if (had && writtenOnce(path)) return void (now.files[key] = had);
    if (before.big[key] && writtenOnce(path)) return void (now.big[key] = before.big[key]);
    try {
      const file = await plainFile(handle);
      const stamp = `${file.lastModified}-${file.size}`;
      const text = path.length === 1 && file.name.endsWith('.md');
      if (!text && file.name !== 'script.md' && worthCopy(['', ...path], file.size, small)) return void (now.big[key] = stamp);
      if (had === stamp) return void (now.files[key] = stamp);
      if (writtenOnce(path) && !(await whole(file))) return; // still being written or synced: next time
      await writeFile(await folderAt(to, path.slice(0, -1)), file.name, file);
      now.files[key] = stamp;
    } catch {
      missed = true; // it changed or went as it was read, or the drive did: next time
      if (had) now.files[key] = had;
    }
  }, AT_ONCE);

  for (const key of Object.keys(before.files)) {
    if (key in now.files) continue;
    const path = key.split('/');
    if (found.some((f) => f.path.join('/') === key) && !(key in now.big)) continue;
    await folderAt(to, path.slice(0, -1)).then((dir) => dir.removeEntry(path.at(-1)!)).catch(() => {});
  }
  if (!missed) now.when = new Date().toISOString();
  return now;
}

async function whole(file: File): Promise<boolean> {
  if (!file.size) return false;
  if (!file.name.endsWith('.json')) return true;
  try {
    return JSON.parse(await file.text()) !== undefined;
  } catch {
    return false;
  }
}

async function folderAt(dir: Dir, path: string[]): Promise<Dir> {
  let at = dir;
  for (const part of path) at = await at.getDirectoryHandle(part, { create: true });
  return at;
}

let team: Dir | null = null;
let open = ''; // the open script's folder name
const due = new Map<string, boolean>(); // scripts to bring in step, and whether to look at every file
let timer: ReturnType<typeof setTimeout> | undefined;

/** Told by the app which folder is the team's (null in the example) and which script is open: it is kept here, its
 * big files by lib/localcopies.svelte.ts. */
export function watchKept(folder: Dir | null, script: string[]): void {
  watchCopies(folder, script);
  if (folder !== team) due.clear();
  team = folder;
  open = folder && script.length ? script[0] : '';
  heard((root, name, what) => void (root === team && want(name, what === 'take' || what === 'file')));
  if (open && on()) want(open, true);
}

/** The open script was just looked at for others' changes (lib/session.svelte.ts): it is brought in step too. */
export const looked = (script: string): void => void (script === open && want(script, false));

const on = (): boolean => local.ok && local.folder !== null && team !== null && copies.limitGb > 0;

function want(script: string, full: boolean) {
  if (!on()) return;
  due.set(script, full || !!due.get(script));
  timer ??= setTimeout(() => void work(), knob('mirror-after', 5000));
}

async function work() {
  const jobs = [...due];
  due.clear();
  for (const [script, full] of jobs) await alone(() => keepScript(script, full)).catch(() => {}); // the drive went, or this computer's folder: next time
  timer = undefined;
  if (due.size) timer = setTimeout(() => void work(), knob('mirror-after', 5000));
}

// One at a time in this browser: two tabs, or Clear, would each write a list of what is kept without the other's.
const alone = (job: () => Promise<void>): Promise<void> => navigator.locks.request('scripts-kept', job);

async function keepScript(script: string, full: boolean) {
  if (!on()) return;
  const root = team!;
  const from = await root.getDirectoryHandle(script);
  await from.getFileHandle('script.md'); // not a script (a link to one that is gone): nothing is kept
  const top = await folderAt(local.folder!, [DIR, root.name]);
  const index = await folderAt(top, [INDEX]);
  const to = await folderAt(top, [script]);
  // Its copy removed by hand: made anew.
  const there = await to.getFileHandle('script.md').then(() => true, () => false);
  const before = there ? await readJson<Kept>(index, `${script}.json`) : null;
  await writeText(index, `${script}.json`, JSON.stringify(await bring(from, to, before ?? none(), full || !before)));
  if (full) await keepShared(root, top, index);
}

// The picked folder's own records (people, layouts, pages to screen against), and scripts no longer in it let go.
async function keepShared(root: Dir, top: Dir, index: Dir) {
  const before = (await readJson<Kept>(index, `${SHARED}.json`)) ?? none();
  const wanted = (path: string[]) => path[0] === SHARED && (path.length === 1 || SHARED_FOLDERS.includes(path[1]));
  await writeText(index, `${SHARED}.json`, JSON.stringify(await bring(root, top, before, false, wanted)));
  const here = new Set((await listing(root)).map((entry) => entry.name));
  for (const { name } of await listing(index)) {
    const script = name.replace(/\.json$/, '');
    if (!name.endsWith('.json') || script === SHARED || here.has(script)) continue;
    await top.removeEntry(script, { recursive: true }).catch(() => {});
    await index.removeEntry(name).catch(() => {});
  }
}

/** Removes every script kept here (Settings › Clear). The team's folder is never touched. */
export async function clearMirror(): Promise<void> {
  due.clear();
  await alone(async () => void (await local.folder?.removeEntry(DIR, { recursive: true }).catch(() => {})));
}
