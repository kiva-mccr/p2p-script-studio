// What was decided about a pre-screen card (WL-2a, WL-5), for everyone who opens the script: "Doesn't apply" (that lesson
// or note is set aside for that row) or "Applies", each with why (WL-7), and an assistant's note resolved, or its swap used. `.studio/prescreen/`, one
// file per decision (docs/studio-folder.md); the newest about a card counts, Undo and Reopen take its files away.
import { announce } from './news';
import { randomId } from './files';
import { asNow } from './renamed';
import { shelf } from './records';
import { hideKey } from './prescreen';

/** `how`: said to apply (the card stays), a note resolved, or resolved by using its swap; left out for "Doesn't apply".
 *  `why`: the reason given with Applies or Doesn't apply. `title`, `words`: the lesson and the row's words, for one of
 *  the app's own matches (a note's are in its answer). */
export type Hide = { v: 1; lesson: string; row: string; who: string; when: string; how?: 'applies' | 'resolved' | 'used'; why?: string; title?: string; words?: string };
/** The newest decision about a card, with what was said before it: that the lesson applies. */
export type Decided = Hide & { applied?: Hide };
export type Said = Pick<Hide, 'why' | 'title' | 'words'>;

// `.studio/prescreen/`: <time>_<random>.json, indented.
const words = (v: unknown) => v === undefined || typeof v === 'string';
const shelved = shelf<Hide>({ folder: 'prescreen', whole: (h) => h.v === 1 && typeof h.lesson === 'string' && typeof h.row === 'string' && words(h.why) && words(h.title) && words(h.words) });

/** Every card decided on in the script, by its `hideKey`: the newest decision about each. */
export async function readHides(dir: FileSystemDirectoryHandle): Promise<Map<string, Decided>> {
  const by = new Map<string, Decided>();
  for (const [, found] of await shelved.readAll(dir)) by.set(hideKey(found.lesson, found.row), after(by.get(hideKey(found.lesson, found.row)), asNow(found, 'who')));
  return by;
}

/** A decision made after `before`: a note resolved still applied; one set aside doesn't any more. */
export function after(before: Decided | undefined, now: Hide): Decided {
  if (now.how === 'applies') {
    const applied = !now.why && before?.applied?.why ? before.applied : now; // the same said again without a reason keeps it
    return { ...now, applied };
  }
  if (now.how) return before?.applied ? { ...now, applied: before.applied } : now;
  return !now.why && before && !before.how && before.why ? before : now;
}

/** Keeps a decision about a card. */
export async function addHide(dir: FileSystemDirectoryHandle, lesson: string, row: string, who: string, now = new Date(), how?: Hide['how'], said: Said = {}): Promise<Hide> {
  const when = now.toISOString();
  const hide: Hide = { v: 1, lesson, row, who, when, ...(how ? { how } : {}), ...(said.why ? { why: said.why } : {}), ...(said.title ? { title: said.title } : {}), ...(said.words ? { words: said.words } : {}) };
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
