// The big example (BX-2): the long episode with NASA footage (BX-1, scripts/bigexample/build.md), fetched from the files
// site (BX-9, lib/filesite.md) one file at a time into the browser's private storage, next to the small example (lib/example.ts). Only
// on the website: the sealed app shows the steps to download its zip instead (screens/BigSettings.svelte).

import { BIG_FILES, type BigFiles } from './bigfiles';
import { FILES_SITE } from './filesite';
import { subpath } from './dirs';
import { copy, removeWhenFree } from './example';
import { writeFile } from './files';
import { readFile } from './read';
import { keep, recall } from './remember';

const NAME = 'Big example';
const BEFORE = 'Big example before start over'; // the copy kept for Undo
const READY = 'studio.big-example'; // the tag of the release fetched in full, or '' when there is none

/** The big example's size and whether it is all in this browser. */
export const bigReady = (): boolean => recall(READY) !== '';

/** The list of files on the files site. */
async function bigFiles(signal?: AbortSignal): Promise<BigFiles> {
  const res = await fetch(FILES_SITE + BIG_FILES, { signal, cache: 'no-cache' });
  if (!res.ok) throw new Error(`The big example's list: ${res.status}`);
  return res.json();
}

/** Fetches every file not already here at its full size, so a stopped download picks up where it left off. */
export async function getBig(onProgress: (done: number, total: number) => void, signal?: AbortSignal): Promise<FileSystemDirectoryHandle> {
  const { tag, files } = await bigFiles(signal);
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle(NAME, { create: true });
  const total = files.reduce((n, f) => n + f.bytes, 0);
  let done = 0;
  onProgress(done, total);
  for (const [n, { path, bytes }] of files.entries()) {
    const parts = path.split('/');
    const at = await subpath(dir, parts.slice(0, -1), true);
    const name = parts.at(-1)!;
    const there = await readFile(at, name).then((f) => f.size, () => -1);
    if (there !== bytes) {
      const res = await fetch(`${FILES_SITE}big-example/${tag}/${n}`, { signal });
      if (!res.ok) throw new Error(`${path}: ${res.status}`);
      await writeFile(at, name, await res.blob());
    }
    done += bytes;
    onProgress(done, total);
  }
  keep(READY, tag);
  return dir;
}

/** The big example as it was left (only once `bigReady`). */
export async function openBig(): Promise<FileSystemDirectoryHandle> {
  return (await navigator.storage.getDirectory()).getDirectoryHandle(NAME);
}

/** Takes the big example out of this browser, with the copy kept for Undo. */
export async function removeBig(): Promise<void> {
  const root = await navigator.storage.getDirectory();
  keep(READY, '');
  for (const name of [NAME, BEFORE]) await removeWhenFree(root, name).catch(() => {});
}

/** Puts the big example back as new: the old copy is kept until the next start over, so `undo` can bring it back.
 * Its files come again from the website (usually from the browser's own cache). */
export async function startOverBig(onProgress: (done: number, total: number) => void = () => {}) {
  const root = await navigator.storage.getDirectory();
  await root.removeEntry(BEFORE, { recursive: true }).catch(() => {});
  await copy(await root.getDirectoryHandle(NAME), await root.getDirectoryHandle(BEFORE, { create: true }));
  await removeWhenFree(root, NAME);
  const folder = await getBig(onProgress);
  return {
    folder,
    async undo() {
      await removeWhenFree(root, NAME);
      const back = await root.getDirectoryHandle(NAME, { create: true });
      await copy(await root.getDirectoryHandle(BEFORE), back);
      return back;
    },
  };
}
