// The settings kept in this computer's folder (LF-1, docs/local-folder.md): the choices the browser keeps in
// localStorage, as one file, `settings.json`, so Chrome, Edge and the sealed file share them and clearing a browser's
// data doesn't lose them.

import { readJson, writeText } from './files';
import { inTurn } from './inturn';

export const SETTINGS_FILE = 'settings.json';

// Every key that is a setting. Not here: what names a script or a folder (unsaved typing, the list's lines, when you
// last looked), what belongs to one browser (the microphone's id), and the tests' knobs.
export const SETTINGS = [
  'studio.name', 'hide-help', 'prompter-speed', 'prompter-size', 'prompter-mirror', 'prompter-cues', 'play-speed',
  'voice-cleanup', 'video-memory-mb', 'shortcuts', 'comment-sort', 'comment-sort-playing', 'list-for-me', 'review-edits',
  'preview text', 'timeline-open', 'timeline-preview-upright', 'timeline-preview-wide', 'planning-open', 'side-tab',
  'side-left', 'side-left-open', 'side-left-tab', 'side-wide', 'tour-skipped', 'tour-seen', 'studio.example-folded', 'copies-limit-gb', 'helpers-off', 'helpers-on', 'helpers-all-off',
  'print-page', 'print-notes', 'print-lines', 'print-line-count', 'print-scale', 'print-hide', 'print-cite-marks', 'print-cite-sources',
  'export-credits', 'review-changes', 'assets-order', // listed in Settings since AR-8b, so kept with the rest
  'spelling', // which English the spell check reads (SP-1)
  'inset-stack-pinned', // the clips on top kept open while working (AS-29)
] as const;

export const isSetting = (key: string): boolean => (SETTINGS as readonly string[]).includes(key);

type Saved = { v: 1; when: string; settings: Record<string, string> };

/** The browser's settings as they are now; a key never set is left out. */
export function gather(storage: Pick<Storage, 'getItem'> = localStorage): Record<string, string> {
  const now: Record<string, string> = {};
  for (const key of SETTINGS) {
    const value = storage.getItem(key);
    if (value !== null) now[key] = value;
  }
  return now;
}

/** Puts the file's settings in the browser; true when any differed. A key the file doesn't have stays as the browser
 * has it (a setting this copy of the app is the first to keep), and keys this copy doesn't know are left alone. */
export function apply(saved: Record<string, string>, storage: Pick<Storage, 'getItem' | 'setItem'> = localStorage): boolean {
  let changed = false;
  for (const key of SETTINGS) {
    const value = saved[key];
    if (typeof value !== 'string' || value === (storage.getItem(key) ?? '')) continue; // never set and '' are the same choice
    storage.setItem(key, value);
    changed = true;
  }
  return changed;
}

/** The folder's settings, or null when it has none yet (or the file can't be read as settings). */
export async function readSettings(folder: FileSystemDirectoryHandle): Promise<Record<string, string> | null> {
  const saved = await readJson<Saved>(folder, SETTINGS_FILE);
  return saved && typeof saved.settings === 'object' && saved.settings !== null ? saved.settings : null;
}

/** Writes these keys' values in the browser to the folder (all of them by default). Every other key in the file
 * stays as it is: another browser's newer choice, or a key from a newer copy of the app. */
export function writeSettings(folder: FileSystemDirectoryHandle, keys: readonly string[] = SETTINGS, storage: Pick<Storage, 'getItem'> = localStorage): Promise<void> {
  // One at a time: each reads the file and writes it whole, so two at once would lose the first one's keys.
  return writing(() => write(folder, keys, storage));
}

const writing = inTurn();
async function write(folder: FileSystemDirectoryHandle, keys: readonly string[], storage: Pick<Storage, 'getItem'>): Promise<void> {
  const settings = (await readSettings(folder).catch(() => null)) ?? {};
  const now = gather(storage);
  for (const key of keys) {
    if (key in now) settings[key] = now[key];
    else delete settings[key];
  }
  const saved: Saved = { v: 1, when: new Date().toISOString(), settings };
  await writeText(folder, SETTINGS_FILE, JSON.stringify(saved, null, 2) + '\n');
}
