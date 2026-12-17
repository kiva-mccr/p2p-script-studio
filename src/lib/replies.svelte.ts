// Replies to you on the script list (CM-5): the replies waiting for you, newest first, less the ones opened in this
// browser. Kept here, not in ListReplies, so the list's own Replies tab (the `list-replies` choice) can count them too.
import { keep, recall } from './remember';
import type { Said } from './forme';
import type { Entry } from './scriptlist.svelte';

export type Waiting = { script: Entry; said: Said };

export class Replies {
  private key: string;
  private seen = $state<string[]>([]);

  /** `folder`: the team folder's name; opened replies are kept for each folder. */
  constructor(folder: string) {
    this.key = `replies-seen:${folder}`;
    this.seen = read(this.key);
  }

  /** The replies in `scripts` not opened yet, newest first. */
  waiting(scripts: Entry[]): Waiting[] {
    return scripts
      .flatMap((script) => (script.template ? [] : (script.counts?.mine.said ?? []).map((said) => ({ script, said }))))
      .filter(({ said }) => !this.seen.includes(said.key))
      .sort((a, b) => b.said.when.localeCompare(a.said.when));
  }

  /** A reply was opened: it leaves the list (a newer note on the same comment shows again). */
  open(said: Said): void {
    this.seen = [...this.seen, said.key].slice(-500);
    keep(this.key, JSON.stringify(this.seen));
  }
}

function read(key: string): string[] {
  try {
    const kept = JSON.parse(recall(key) || '[]');
    return Array.isArray(kept) ? kept : [];
  } catch {
    return []; // spoilt: every reply shows again
  }
}
