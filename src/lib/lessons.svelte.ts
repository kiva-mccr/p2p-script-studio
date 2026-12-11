// The comment cards' side of saving a lesson (WL-1, lib/lessons.ts): which comments are saved (read when a comments
// list opens, and kept for the folder), and each card's `LessonKit` (what it carries, Save, and Open in Write).
import { SvelteMap } from 'svelte/reactivity';
import type { Thread } from './comments';
import type { Row } from './script';
import { saveLesson, savedLessons } from './lessons';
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

// By comment id: the page's path. One list for the picked folder: comment ids are random, so scripts never clash.
const saved = new SvelteMap<string, string>();
const written = new Set<string>(); // saved here since the last read began: a read that started before keeps them
let readFor: FileSystemDirectoryHandle | null = null;

/** Reads which comments are saved as lessons (a list of comments opening calls it): `saved` becomes what the folder
 *  holds, so a page deleted or a `comment:` line taken out makes the bookmark plain again. */
export async function readLessons(root: FileSystemDirectoryHandle): Promise<void> {
  if (readFor !== root) (saved.clear(), (readFor = root));
  written.clear();
  const got = await savedLessons(root).catch(() => null);
  if (!got || readFor !== root) return;
  for (const id of [...saved.keys()]) if (!got.has(id) && !written.has(id)) saved.delete(id);
  for (const [id, path] of got) saved.set(id, path);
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
        return true;
      } catch {
        return false;
      }
    },
    open: path && wikiNav.here ? () => openInWiki(`wiki/${path}`) : null,
  };
}
