// An open script's tab counts (RV-21, board 57; CR-6, out of Editor.svelte): what's new for you on Write and Review
// since you last had each open here. The sums are lib/tabcounts.ts; this keeps them for the screen. See tabnew.svelte.md.
import { ofBranch, outForReview, recentVersions, type Version } from './history';
import type { Thread } from './comments';
import { keep, recall } from './remember';
import type { Script } from './script';
import { statusAge } from './statusage';
import { reviewCount, seenKey, stamp, writeCount } from './tabcounts';

// What it reads of the open script, as getters (each followed on its own). `seen` is the saver's last check, which
// brings the pill's age up to date.
type Open = { script: Script | null; dir: FileSystemDirectoryHandle | null; branch: string; name: string; status: string; threads: Thread[]; seen: unknown };

export class TabNew {
  #at: Open;
  #key: (tab: 'write' | 'review') => string;
  // When each tab was last looked at, kept in this browser only.
  #seen = $state({ write: '', review: '' });
  #all = $state<Version[]>([]); // History as last read, every branch's
  // The branch worked in's own versions (HI-4d), for the counts, the pill's age and the round's start.
  readonly versions = $derived.by(() => ofBranch(this.#all, this.#at.branch));
  // The branch out for review, whichever branch is open here, and the send that put it there.
  readonly out = $derived.by(() => outForReview(this.#all));
  review = $state(0);
  readonly write = $derived.by(() => writeCount(this.versions, this.#at.threads, this.#at.status, this.#at.name, this.#seen.write));
  // How long it has been in review or approved (#230): worked out again at each check.
  readonly age = $derived.by(() => (void this.#at.seen, statusAge(this.versions, this.#at.status, Date.now())));

  // folder, path: which script, for this browser's keys.
  constructor(folder: string, path: string[], at: Open) {
    this.#at = at;
    this.#key = (tab) => seenKey(tab, folder, path);
    this.#seen = { write: recall(this.#key('write')), review: recall(this.#key('review')) };
  }

  // The tab you are on never shows a count; entering it, leaving it, or leaving the script marks it seen.
  look(tab: string): void {
    if (tab !== 'write' && tab !== 'review') return;
    this.#seen[tab] = stamp();
    keep(this.#key(tab), this.#seen[tab]);
  }

  // `listed`: History as the check's own sync just listed it (PF-8), so a round lists it once. Review's count is
  // worked out only here, never per keystroke, since it reads History.
  read = async (listed?: Version[] | null): Promise<void> => {
    const { dir, script } = this.#at;
    if (!dir || !script) return;
    this.#all = listed ?? (await recentVersions(dir, '', this.#at.branch).catch(() => this.#all));
    this.review = reviewCount(this.versions, script, this.#at.status, this.#at.name, this.#seen.review);
  };
}
