// The scripts opened on this computer, kept whole in its own folder (LF-2a, docs/local-folder.md): their text,
// comments, History, takes' notes and small files, laid out as in the team's folder, so they can be opened while the
// drive is down. Big files are lib/localcopies.svelte.ts's. Nothing is ever written from here to the team's folder.

import { eachAtOnce } from './atonce';
import { readJson, writeFile, writeText } from './files';
import { edited, editsOf, forgetEdits } from './journal';
import { knob } from './knobs';
import { copies, watchCopies, worthCopy } from './localcopies.svelte';
import { local } from './localfolder.svelte';
import { heard } from './news';
import { listing, plainFile } from './read';
import { loadFolder, saveFolder } from './remember';

type Dir = FileSystemDirectoryHandle;

// What is kept of one script (or of the picked folder's own `.studio/`, under SHARED). `files`: each file's path and
// its date and size in the team's folder when it was copied ('' until its copy is made). `big`: the same for the files
// left to the copies of big files. `when`: the last time everything was as in the team's folder.
export type Kept = { v: 1; when: string; files: Record<string, string>; big: Record<string, string> };

const DIR = 'scripts';
const INDEX = '.kept'; // beside the scripts, one file each: a name starting with a dot is never taken for a script
/** The picked folder's own records, kept as if they were a script. */
export const SHARED = '.studio';
const SHARED_FOLDERS = ['people', 'layouts', 'screenpages'];
const FULL_EVERY = 2 * 60 * 1000; // others' new files and takes are looked for this often, as the app's own full look
const SYNCING = 10 * 60 * 1000; // a record not whole for longer than this is broken, not on its way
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
 * `starting` is given the list to write down before anything is copied: a copy cut short is then known to be one, not
 * an edit made here. `still` is asked before each change here: once
 * false, it stops. Throws, with nothing removed, when the folder can't be listed. */
export async function bring(from: Dir, to: Dir, before: Kept, full: boolean, starting: (kept: Kept) => Promise<void> = async () => {},
  want: (path: string[]) => boolean = () => true, still: () => Promise<boolean> = async () => true): Promise<Kept> {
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
  const fresh = found.map(({ path }) => path.join('/')).filter((key) => !(key in before.files) && !(key in before.big));
  if (fresh.length) await starting({ ...before, files: { ...before.files, ...Object.fromEntries(fresh.map((key) => [key, ''])) } });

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
      if (writtenOnce(path) && !(await whole(file))) {
        if (Date.now() - file.lastModified < SYNCING) missed = true; // still being written or synced: next time
        return;
      }
      if (!(await still())) return;
      await writeFile(await folderAt(to, path.slice(0, -1)), file.name, file);
      now.files[key] = stamp;
    } catch {
      missed = true; // it changed or went as it was read, or the drive did: next time
      now.files[key] = had ?? '';
    }
  }, AT_ONCE);

  if (!(await still())) throw new Error('The copy was stopped');
  for (const key of Object.keys(before.files)) {
    if (key in now.files) continue;
    const path = key.split('/');
    await folderAt(to, path.slice(0, -1)).then((dir) => dir.removeEntry(path.at(-1)!)).catch(() => {});
  }
  if (full && !missed) now.when = new Date().toISOString();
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
const fullAt = new Map<string, number>(); // when each script was last looked at in full
const misses = new Map<string, number>(); // full looks in a row that couldn't read everything
let cleared = 0; // counts each Clear: a look it interrupted writes nothing more
const due = new Map<string, boolean>(); // scripts to bring in step, and whether to look at every file
let timer: ReturnType<typeof setTimeout> | undefined;

/** Told by the app which folder is the team's (null in the example) and which script is open: it is kept here, its
 * big files by lib/localcopies.svelte.ts. */
export function watchKept(folder: Dir | null, script: string[]): void {
  watchCopies(folder, script);
  if (folder !== team) (due.clear(), fullAt.clear(), misses.clear());
  team = folder;
  open = folder && script.length ? script[0] : '';
  heard((root, name, what) => void (root === team && want(name, what === 'take' || what === 'file')));
  if (open && on()) want(open, true);
}

/** The open script was just looked at for others' changes (lib/session.svelte.ts): it is brought in step too. */
export const looked = (script: string): void => void (script === open && want(script, Date.now() - (fullAt.get(script) ?? 0) >= FULL_EVERY));

const on = (): boolean => local.ok && local.folder !== null && copies.limitGb > 0;

function want(script: string, full: boolean) {
  if (!team || !on()) return;
  due.set(script, full || !!due.get(script));
  timer ??= setTimeout(() => void work(), knob('mirror-after', 5000));
}

async function work() {
  const jobs = [...due];
  due.clear();
  for (const [script, full] of jobs) await keepScript(script, full).catch(() => {}); // the drive went, or this computer's folder: next time
  timer = undefined;
  if (due.size) timer = setTimeout(() => void work(), knob('mirror-after', 5000));
}

// One at a time in this browser: two tabs, or Clear, would each write a list of what is kept without the other's.
const LOCK = 'scripts-kept';

/** Held (shared) by each tab that works on the scripts kept here, the drive being down (lib/drive.svelte.ts). */
export const AWAY = 'scripts-away';
const anyAway = async () => !!(await navigator.locks.query()).held?.some((lock) => lock.name === AWAY && lock.mode === 'shared');

async function keepScript(script: string, full: boolean, root = team) {
  if (!root || !on()) return;
  const from = await root.getDirectoryHandle(script);
  await from.getFileHandle('script.md'); // not a script (a link to one that is gone): nothing is kept
  // The lock is taken only once the drive answered: one that hangs would keep every tab waiting.
  await navigator.locks.request(LOCK, async () => {
    const at = cleared;
    const top = await folderAt(local.folder!, [DIR, await nameOf(root)]);
    // Edits made here while the drive was down go to it first (lib/sendback.ts): copying over them would lose them.
    const still = async () => at === cleared && !(await anyAway());
    if (!(await still()) || (await editsOf(top, script))) return;
    const index = await folderAt(top, [INDEX]);
    const to = await folderAt(top, [script]);
    // Its copy removed by hand, or cut short before its text: everything is copied again, over what is there.
    const there = await to.getFileHandle('script.md').then(() => true, () => false);
    const before = await readJson<Kept>(index, `${script}.json`);
    const all = full || !before || !there;
    const write = async (kept: Kept) => void (at === cleared && (await writeText(index, `${script}.json`, JSON.stringify(kept))));
    const kept = await bring(from, to, there && before ? before : again(before ?? none()), all, write, undefined, still);
    await write(kept);
    if (all) {
      // A record still being written as the script opens: looked at in full again soon, later each time it goes on.
      const missed = kept.when === (before?.when ?? '') ? (misses.get(script) ?? 0) + 1 : 0;
      misses.set(script, missed);
      fullAt.set(script, Date.now() - (missed ? Math.max(0, FULL_EVERY - 500 * 2 ** missed) : 0));
    }
    if (all) await keepShared(root, top, index, at);
  });
}

const again = (kept: Kept): Kept => ({ ...none(), files: Object.fromEntries(Object.keys(kept.files).map((key) => [key, ''])) });

/** The name `root`'s scripts are kept under: its own, or with a number when this browser knows that name as another
 * folder's (two teams may both have a "Video Scripts"). A drive's own top folder has a name no folder can have. */
async function nameOf(root: Dir): Promise<string> {
  const name = root.name.replace(/[\\/:*?"<>|]/g, '').trim() || 'Drive';
  for (let n = 1; ; n++) {
    const tried = n === 1 ? name : `${name} ${n}`;
    const known = await loadFolder(`kept:${tried}`).catch(() => null);
    if (known && (await same(known, root)) === false) continue;
    if (!known) await saveFolder(root, `kept:${tried}`).catch(() => {});
    return tried;
  }
}

// undefined when the browser can't say: taken for the same.
const same = async (a: Dir, b: Dir) => { try { return await a.isSameEntry(b); } catch { return undefined; } };

// The picked folder's own records (people, layouts, pages to screen against), and scripts no longer in it let go.
async function keepShared(root: Dir, top: Dir, index: Dir, at: number) {
  const before = (await readJson<Kept>(index, `${SHARED}.json`)) ?? none();
  const wanted = (path: string[]) => path[0] === SHARED && (path.length === 1 || SHARED_FOLDERS.includes(path[1]));
  const write = async (kept: Kept) => void (at === cleared && (await writeText(index, `${SHARED}.json`, JSON.stringify(kept))));
  if (await editsOf(top, SHARED)) return;
  await write(await bring(root, top, before, true, write, wanted, async () => at === cleared && !(await anyAway())));
  const here = new Set([...(await listing(root)).map((entry) => entry.name), ...(await edited(top))]);
  for (const { name } of await listing(index)) {
    const script = name.replace(/\.json$/, '');
    if (!name.endsWith('.json') || script === SHARED || here.has(script)) continue;
    await top.removeEntry(script, { recursive: true }).catch(() => {});
    await index.removeEntry(name).catch(() => {});
  }
}

/** Whether any script is kept here, for Settings' Clear. */
export const anyKept = async (): Promise<boolean> => !!local.folder && local.folder.getDirectoryHandle(DIR).then(() => true, () => false);

/** The scripts kept of `root`'s, and what is kept of each; null when none is. */
export async function keptOf(root: Dir): Promise<{ kept: Dir; list: (script: string) => Promise<Kept | null> } | null> {
  if (!local.ok || !local.folder) return null;
  try {
    const kept = await (await local.folder.getDirectoryHandle(DIR)).getDirectoryHandle(await nameOf(root));
    return { kept, list: async (script) => readJson<Kept>(await kept.getDirectoryHandle(INDEX), `${script}.json`).catch(() => null) };
  } catch {
    return null;
  }
}

/** `script`'s edits were sent: its copy is brought in step with the team's folder, `now` its name there. */
export async function sentFrom(root: Dir, kept: Dir, script: string, now: string): Promise<void> {
  const index = await folderAt(kept, [INDEX]);
  const edits = await editsOf(kept, script);
  const list = await readJson<Kept>(index, `${script}.json`);
  if (!list) {
    await forgetEdits(kept, script);
    await kept.removeEntry(script, { recursive: true }).catch(() => {}); // made here: copied again from there
  } else {
    // The saves made here are in the text now; left behind, the next outage would put them in again.
    for (const work of ['', ...new Set(Object.keys(list.files).flatMap((key) => /^\.studio\/branches\/[^/]+\//.exec(key)?.[0] ?? []))]) {
      await folderAt(kept, script === SHARED ? [SHARED] : [script, ...`${work}.studio`.split('/')])
        .then((dir) => dir.removeEntry('changes', { recursive: true })).catch(() => {});
    }
    // Files added here come back from there: a big one belongs in the copies, and would be shown in place of a newer.
    for (const key of edits?.files ?? []) {
      const path = script === SHARED ? key.split('/') : [script, ...key.split('/')];
      if (!(key in list.files)) await folderAt(kept, path.slice(0, -1)).then((dir) => dir.removeEntry(path.at(-1)!)).catch(() => {});
    }
    await writeText(index, `${script}.json`, JSON.stringify(again(list)));
    await forgetEdits(kept, script); // last: cut short before, it is all sent once more, which changes nothing
  }
  if (script !== SHARED) await keepScript(now, true, root).catch(() => {}); // the drive went again: at the next look
}

/** Whether edits made while the drive was down wait in any team's folder kept here. */
export async function anyWaiting(): Promise<boolean> {
  const all = await local.folder?.getDirectoryHandle(DIR).catch(() => null);
  if (!all) return false;
  for (const entry of await listing(all)) if (entry.kind === 'directory' && (await edited(entry as Dir)).length) return true;
  return false;
}

/** Removes every script kept here (Settings › Clear), but for a folder's with edits not sent yet. The team's folder is
 * never touched. A look still going gets 5 s to finish, then is cut off: it may be waiting on a drive that no longer
 * answers. */
export async function clearMirror(): Promise<void> {
  due.clear();
  fullAt.clear();
  const remove = async () => {
    cleared++;
    const all = await local.folder?.getDirectoryHandle(DIR).catch(() => null);
    if (!all) return;
    let left = false;
    for (const entry of await listing(all)) {
      if (entry.kind === 'directory' && ((await edited(entry as Dir)).length || (await anyAway()))) left = true;
      else await all.removeEntry(entry.name, { recursive: true }).catch(() => {});
    }
    if (!left) await local.folder!.removeEntry(DIR, { recursive: true }).catch(() => {});
  };
  await navigator.locks.request(LOCK, { signal: AbortSignal.timeout(5000) }, remove)
    .catch(() => navigator.locks.request(LOCK, { steal: true }, remove));
}
