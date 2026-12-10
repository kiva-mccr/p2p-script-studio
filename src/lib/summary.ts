// A shared summary per script for the list (PF-12, docs/studio-folder.md): whoever's list reads a script the slow way
// leaves its title, status and counts in `.studio/summary/`, with a fingerprint of the files they came from. A
// computer new to the folder uses it while the script's files still match, instead of reading History and comments.

import { randomId, stamp } from './files';
import { shelf } from './records';
import type { ForAll } from './forme';
import { sha256 } from './history';
import type { ScriptInfo } from './folder';
import type { Voice } from './micring';

type Summary = {
  v: 1;
  print: string; // sha256 of the fingerprint the counts were read under, your name left out
  head: Omit<ScriptInfo, 'path'>;
  counts: { missing: number; flagged: number; takeSeconds: number; words: number; voice?: Voice; dirs: string[]; lines?: number };
  forAll: ForAll;
  who: string;
  when: string;
};

const OLD_AFTER = 2 * 60_000; // older summaries are removed by the next writer once they are this old

// `.studio/summary/`: <time>_<random>.json, JSON with no line end.
const summaries = shelf<Summary>({
  folder: 'summary',
  whole: (s) => s.v === 1 && !!s.forAll && !!s.counts && !!s.head,
  text: (s) => JSON.stringify(s),
  patient: true,
});

export const sharedPrint = (base: string, dirs: string) => sha256(`${base}\n${dirs}`);

// The newest summary, or null when there's none or it can't be read yet (half-written, mid-sync).
export async function readSummary(dir: FileSystemDirectoryHandle): Promise<Summary | null> {
  try {
    const newest = (await summaries.names(dir)).at(-1);
    return newest ? await summaries.read(dir, newest) : null;
  } catch {
    return null;
  }
}

// Writes a new summary (written once, never changed), then removes the older ones over 2 minutes old. False when
// it couldn't be written: the next computer reads the slow way.
export async function writeSummary(dir: FileSystemDirectoryHandle, summary: Omit<Summary, 'v' | 'when'>): Promise<boolean> {
  try {
    const now = new Date();
    await summaries.write(dir, `${stamp(now)}_${randomId(6)}.json`, { v: 1, ...summary, when: now.toISOString() });
    const old = stamp(new Date(now.getTime() - OLD_AFTER));
    for (const other of await summaries.names(dir)) if (other < old) await summaries.remove(dir, other);
    return true;
  } catch {
    return false;
  }
}
