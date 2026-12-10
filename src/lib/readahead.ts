// A script read ahead while the pointer rests on it in the script list (TS-3, Kiva's pick, 2026-12-10: "Yes, after a
// short rest"). Only what is kept once read and can't go stale is read: the script's folders in `.studio/` (kept for
// the visit, lib/dirs.ts) and its newest History entries (written once, kept by lib/versioncache.ts). script.md and the
// change files are always read when it opens, so nothing old is ever shown.
import { subpath } from './dirs';
import { recentVersions } from './history';

const REST = 150; // ms the pointer rests on a script before it is read ahead
const AGAIN = 60_000; // a script read ahead isn't read again within this
const done = new Map<string, number>();

/** Reads ahead the script at `path` in `root`. Never throws: opening reads it all anyway. */
export async function readAhead(root: FileSystemDirectoryHandle, path: string[]): Promise<void> {
  const key = path.join('/');
  if (Date.now() - (done.get(key) ?? 0) < AGAIN) return;
  done.set(key, Date.now());
  try {
    const dir = await subpath(root, path);
    await Promise.all([...['versions', 'chapters', 'changes', 'comments', 'editing'].map((name) => subpath(dir, ['.studio', name]).catch(() => null)), recentVersions(dir)]);
  } catch {
    // Not there or not readable now: opening says so.
  }
}

/** `{@attach resting(() => read())}`: calls `read` once the pointer has rested on the element for `REST` ms. */
export function resting(read: () => void): (el: HTMLElement) => () => void {
  return (el) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const enter = () => (clearTimeout(timer), (timer = setTimeout(read, REST)));
    const leave = () => clearTimeout(timer);
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    return () => (leave(), el.removeEventListener('pointerenter', enter), el.removeEventListener('pointerleave', leave));
  };
}
