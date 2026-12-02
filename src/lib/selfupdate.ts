// The sealed app updates itself (SE-13, mock-up agreed 2026-12-02): the new file, downloaded by the person, is
// checked and written over the app's own file (same name, same place, so shortcuts and pins keep working), and the
// tab reloads. Chrome lets a page write only to a file the person picked or allowed, so that step is theirs.
import { SITE } from './headers';
import { askFile } from './remember';
import { SEALED_STAMP, UPDATE_HASH } from './sealedfile';

/** A build: its pull request and when it went live, or 'dev' for one built on a computer. */
export type Stamp = { pr: number; at: string } | 'dev';

/** Copied by Update…: the website's Download sealed page, which shows the newest version and names its download with
 *  that version, so it can't replace the app. A link straight to the .html would open it as a page instead. */
export const UPDATE_LINK = `${SITE}${UPDATE_HASH}`;

/** The stamp in a sealed file's first bytes, or null when it isn't one. */
export function readStamp(head: string): Stamp | null {
  const m = new RegExp(`<meta name="${SEALED_STAMP}" content="([^"]*)"`).exec(head);
  if (!m) return null;
  if (m[1] === 'dev') return 'dev';
  const [pr, at] = m[1].split(' ');
  return Number(pr) > 0 && at && !Number.isNaN(Date.parse(at)) ? { pr: Number(pr), at } : null;
}

/** The stamp sits near the top of <head>: the first 16 KB are read, never the whole 36 MB. */
export async function stampOf(file: Blob): Promise<Stamp | null> {
  return readStamp(await file.slice(0, 16384).text());
}

export function sameStamp(a: Stamp, b: Stamp): boolean {
  return a === 'dev' || b === 'dev' ? a === b : a.pr === b.pr && a.at === b.at;
}

/** How a dropped file's build stands against the one open now. A dev build can't be placed. */
export function compare(now: Stamp, next: Stamp): 'newer' | 'same' | 'older' | 'unknown' {
  if (now === 'dev' || next === 'dev') return 'unknown';
  if (sameStamp(now, next)) return 'same';
  return Date.parse(next.at) > Date.parse(now.at) ? 'newer' : 'older';
}

/** "PR #392, from 2 Dec". */
export function stampLabel(s: Stamp, locale?: string): string {
  if (s === 'dev') return 'a dev build';
  return `PR #${s.pr}, from ${new Date(s.at).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}`;
}

/** The open file's name and folder, from the tab's address ("C:\Users\Sam\Desktop" on Windows). */
export function ownFile(href: string): { name: string; folder: string } {
  const path = decodeURIComponent(new URL(href).pathname);
  const name = path.slice(path.lastIndexOf('/') + 1);
  const folder = path.slice(0, path.lastIndexOf('/'));
  return { name, folder: /^\/[A-Za-z]:/.test(folder) ? folder.slice(1).replaceAll('/', '\\') : folder || '/' };
}

/** SHA-256 in capitals, as PowerShell's Get-FileHash and the Download sealed page show it. */
export async function fingerprint(file: Blob): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Writes `next` over `target` once it's sure `target` is the app open in this tab. Returns what's wrong, or ''. */
export async function replaceSelf(target: FileSystemFileHandle, next: Blob, now: Stamp, own: string,
  download?: FileSystemFileHandle | null): Promise<string> {
  if (download && (await target.isSameEntry(download))) return `That's the downloaded copy. Pick this app's own file, ${own}.`;
  if (target.name !== own) return `That's ${target.name}, not this app's file (${own}).`;
  const was = await stampOf(await target.getFile());
  if (!was || !sameStamp(was, now)) return `That ${own} isn't the app open in this tab. Pick the one in the folder shown above.`;
  const writable = await target.createWritable();
  await writable.write(next);
  await writable.close();
  return '';
}

/** Removes the downloaded copy, after Chrome's Allow. False when Chrome refused or can't remove files. */
export async function removeFile(file: FileSystemFileHandle): Promise<boolean> {
  const remove = (file as FileSystemFileHandle & { remove?: () => Promise<void> }).remove;
  if (!remove || !(await askFile(file))) return false;
  await remove.call(file);
  return true;
}

// Across the reload: which update just happened, for the card that says so (SealedUpdated.svelte).
const UPDATED = 'studio.updated';

export function markUpdated(from: Stamp, to: Stamp): void {
  try {
    sessionStorage.setItem(UPDATED, JSON.stringify({ from, to }));
  } catch {
    // Storage blocked: no card after the reload, the update itself is done.
  }
}

export function takeUpdated(): { from: Stamp; to: Stamp } | null {
  try {
    const text = sessionStorage.getItem(UPDATED);
    sessionStorage.removeItem(UPDATED);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}
