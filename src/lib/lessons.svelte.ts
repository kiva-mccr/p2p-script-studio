// The comment cards' side of saving a lesson (WL-1, lib/lessons.ts): which comments are saved (read when a comments
// list opens, and kept for the folder), and each card's `LessonKit` (what it carries, Save, and Open in Write).
import { SvelteMap, SvelteSet } from 'svelte/reactivity';
import type { Thread } from './comments';
import type { Row } from './script';
import { endLesson, saveLesson, savedLessons } from './lessons';
import { openInWiki, wikiNav } from './wikinav.svelte';

export type LessonKit = {
  saved: string; // its page's path once saved, else ''
  carries: [string, string, string][]; // "Saved with it", shown in the box: words, a name (hidden by Cover), words
  save: (lesson: string) => Promise<boolean>;
  open: (() => void) | null; // null where no wiki can open (Review)
};

// The card whose "Save as a lesson" window is open: drawn by the Editor, over the whole page (a window drawn inside the
// side panel sat under Write's column heads).
export const asking = $state<{ kit: LessonKit | null; id: string }>({ kit: null, id: '' });
/** Opens that window for the card with this id. */
export const askLesson = (kit: LessonKit, id: string): void => void ((asking.kit = kit), (asking.id = id));

// By comment id: the page's path. One list for the picked folder: comment ids are random, so scripts never clash.
const saved = new SvelteMap<string, string>();
/** Each lesson page's start, by its path, as last read: what the pre-screen looks for (WL-2a, lib/pastlessons.svelte.ts). */
export const heads = new SvelteMap<string, string>();
const written = new Set<string>(); // saved here since the last read began: a read that started before keeps them
let readFor: FileSystemDirectoryHandle | null = null;
// Saved while their comment was open or on hold (CM-6): filled in once it ends (`endLessons`). A reactive set, so a
// list's effect runs again once the folder has been read.
const unended = new SvelteSet<string>();
const ending = new Set<string>(); // being written now

/** Reads which comments are saved as lessons (a list of comments opening calls it): `saved` becomes what the folder
 *  holds, so a page deleted or a `comment:` line taken out makes the bookmark plain again. */
export async function readLessons(root: FileSystemDirectoryHandle): Promise<void> {
  if (readFor !== root) (saved.clear(), unended.clear(), heads.clear(), (readFor = root));
  written.clear();
  const open = new Set<string>();
  const pages = new Map<string, string>();
  const got = await savedLessons(root, open, pages).catch(() => null);
  if (!got || readFor !== root) return;
  for (const path of [...heads.keys()]) if (!pages.has(path)) heads.delete(path);
  for (const [path, head] of pages) if (heads.get(path) !== head) heads.set(path, head);
  for (const id of [...saved.keys()]) if (!got.has(id) && !written.has(id)) saved.delete(id);
  for (const [id, path] of got) saved.set(id, path);
  for (const id of [...unended]) if (!open.has(id) && !written.has(id)) unended.delete(id);
  for (const id of open) unended.add(id);
}

/** Lessons saved before their comment ended get "How it ended" filled in, by whichever computer's comments list
 *  first sees it ended (CM-6). Called with the list's threads whenever they change; one that has just ended is
 *  looked at again after its Undo has passed (`SETTLE`), so an undone resolve writes nothing. */
let latest: Thread[] = [];
const SETTLE = 6000; // longer than a card's Undo (5 s, lib/linger.svelte.ts)
export function endLessons(root: FileSystemDirectoryHandle, threads: Thread[]): void {
  latest = threads;
  if (readFor !== root) return;
  for (const t of threads) {
    const id = t.comment.id;
    if (!saved.has(id) || !unended.has(id) || ending.has(id) || !(t.resolved || t.decision)) continue;
    ending.add(id);
    setTimeout(() => {
      const now = latest.find((x) => x.comment.id === id);
      const path = saved.get(id);
      if (readFor !== root || !now || !path || !(now.resolved || now.decision)) return void ending.delete(id);
      endLesson(root, path, now)
        .then(() => unended.delete(id), () => {}) // not written (the folder away): tried again at the next change
        .finally(() => ending.delete(id));
    }, SETTLE);
  }
}

/** A card's kit. `n`: its row's number (0: deleted); `rows`: the script's rows. */
export function lessonKit(root: FileSystemDirectoryHandle, script: string, me: string, t: Thread, rows: Row[], n: number): LessonKit {
  const id = t.comment.id;
  const row = rows.find((r) => r.id === t.comment.row) ?? null;
  const replies = t.replies.filter((r) => !r.deleted).length;
  const path = saved.get(id) ?? '';
  const ended = t.decision ?? (t.resolved ? 'resolved' : t.held ? 'on hold' : 'still open');
  return {
    saved: path,
    carries: [
      [n ? `Row ${n} as it is now: dialogue, on screen, files` : 'The row it was on (since deleted)', '', ''],
      ['', t.comment.who, `'s ${t.comment.kind === 'suggestion' ? 'suggestion' : 'comment'}${replies ? ` and ${replies === 1 ? 'the 1 reply' : `the ${replies} replies`}` : ''}`],
      [`How it ended: ${ended}${t.by ? ' by ' : ''}`, t.by ?? '', ''],
    ],
    save: async (lesson) => {
      try {
        saved.set(id, await saveLesson(root, { lesson, script, row, n, t, saver: me, when: new Date() }));
        written.add(id);
        if (!t.resolved && !t.decision) unended.add(id);
        return true;
      } catch {
        return false;
      }
    },
    open: path && wikiNav.here ? () => openInWiki(`wiki/${path}`) : null,
  };
}
