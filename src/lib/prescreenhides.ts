// What was decided about a pre-screen card (WL-2a, WL-5), for everyone who opens the script: "Doesn't apply" (that lesson
// or note is set aside for that row), and an assistant's note resolved, or its swap used. `.studio/prescreen/`, one
// file per decision (docs/studio-folder.md); the newest about a card counts, Undo and Reopen take its files away.
import { announce } from './news';
import { randomId } from './files';
import { asNow } from './renamed';
import { shelf } from './records';
import { hideKey } from './prescreen';

/** `how`: a note resolved, or resolved by using its swap; left out for "Doesn't apply". */
export type Hide = { v: 1; lesson: string; row: string; who: string; when: string; how?: 'resolved' | 'used' };

// `.studio/prescreen/`: <time>_<random>.json, indented.
const shelved = shelf<Hide>({ folder: 'prescreen', whole: (h) => h.v === 1 && typeof h.lesson === 'string' && typeof h.row === 'string' });

/** Every card decided on in the script, by its `hideKey`: the newest decision about each. */
export async function readHides(dir: FileSystemDirectoryHandle): Promise<Map<string, Hide>> {
  return new Map((await shelved.readAll(dir)).map(([, h]) => [hideKey(h.lesson, h.row), asNow(h, 'who')]));
}

/** Keeps a decision about a card. */
export async function addHide(dir: FileSystemDirectoryHandle, lesson: string, row: string, who: string, now = new Date(), how?: Hide['how']): Promise<Hide> {
  const when = now.toISOString();
  const hide: Hide = { v: 1, lesson, row, who, when, ...(how ? { how } : {}) };
  await shelved.write(dir, `${when.replace(/[-:.]/g, '')}_${randomId()}.json`, hide);
  await announce(dir, 'prescreen');
  return hide;
}

/** Takes a decision back (Undo, Reopen): every file that says the same about that card, since two computers may each have
 *  written one. An earlier, other decision counts again. */
export async function removeHide(dir: FileSystemDirectoryHandle, lesson: string, row: string, how?: Hide['how']): Promise<void> {
  const about = (await shelved.readAll(dir)).filter(([, h]) => h.lesson === lesson && h.row === row && h.how === how);
  await Promise.all(about.map(([name]) => shelved.remove(dir, name)));
}
