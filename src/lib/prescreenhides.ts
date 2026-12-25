// "Doesn't apply" on a pre-screen match (WL-2a): that lesson is set aside for that row, for everyone who opens the
// script. `.studio/prescreen/`, one file per match set aside (docs/studio-folder.md); Undo takes the file away.
import { announce } from './news';
import { randomId } from './files';
import { shelf } from './records';
import { hideKey } from './prescreen';

type Hide = { v: 1; lesson: string; row: string; who: string; when: string };

// `.studio/prescreen/`: <time>_<random>.json, indented.
const shelved = shelf<Hide>({ folder: 'prescreen', whole: (h) => h.v === 1 && typeof h.lesson === 'string' && typeof h.row === 'string' });

/** Every match set aside in the script, as `hideKey`s. */
export async function readHides(dir: FileSystemDirectoryHandle): Promise<Set<string>> {
  return new Set((await shelved.readAll(dir)).map(([, h]) => hideKey(h.lesson, h.row)));
}

/** Sets a match aside. */
export async function addHide(dir: FileSystemDirectoryHandle, lesson: string, row: string, who: string, now = new Date()): Promise<void> {
  const when = now.toISOString();
  await shelved.write(dir, `${when.replace(/[-:.]/g, '')}_${randomId()}.json`, { v: 1, lesson, row, who, when });
  await announce(dir, 'prescreen');
}

/** Takes a set-aside back (Undo): every file about that match, since two computers may each have written one. */
export async function removeHide(dir: FileSystemDirectoryHandle, lesson: string, row: string): Promise<void> {
  const about = (await shelved.readAll(dir)).filter(([, h]) => h.lesson === lesson && h.row === row);
  await Promise.all(about.map(([name]) => shelved.remove(dir, name)));
}
