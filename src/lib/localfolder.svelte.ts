// This computer's own folder (LF-1, docs/local-folder.md): optional, beside the team's folder, for what is only this
// computer's. `local` is what the screens show; the folder's handle is remembered like the team's (lib/remember.ts).

import { askAccess, forgetFolder, hasAccess, keep, loadFolder, pickFolder, recall, saveFolder, watchKept } from './remember';
import { apply, isSetting, readSettings, SETTINGS, writeSettings } from './localsettings';
import { knob } from './knobs';
import { keys } from './keys';

const OFFER = 'local-folder'; // 'skipped' once the offer was answered with Skip for now
const WAITING = 'local-waiting'; // settings changed while the folder couldn't be written: the browser's are newer

// folder: the picked folder, null with none. ok: the browser lets the app write there now (after a restart it may
// ask again). found: its settings differed from the browser's and were taken, so they show from the next opening.
export const local = $state({ folder: null as FileSystemDirectoryHandle | null, ok: false, found: false });

/** Whether to offer the folder: never picked, and never skipped. */
export const offerLocal = (): boolean => local.folder === null && recall(OFFER) !== 'skipped';
export const skipLocal = (): void => keep(OFFER, 'skipped');

/** At the app's start: finds the remembered folder and takes its settings. True when the browser's settings changed. */
export async function startLocal(): Promise<boolean> {
  watchKept(changed);
  local.folder = await loadFolder('local');
  local.ok = local.folder !== null && (await hasAccess(local.folder).catch(() => false));
  return local.ok ? take() : false;
}

/** The page loads once more, so every screen starts with the settings just taken. Never twice in a visit: false then. */
export function loadAgain(): boolean {
  if (sessionStorage.getItem('local-taken')) return false;
  sessionStorage.setItem('local-taken', '1');
  location.reload();
  return true;
}

/** The folder's settings into the browser, or the browser's into the folder when they are the newer ones. */
async function take(): Promise<boolean> {
  const folder = local.folder!;
  try {
    const saved = recall(WAITING) ? null : await readSettings(folder);
    const differed = saved !== null && apply(saved);
    // The browser's own go in when they are the newer ones, and the settings the file has never held.
    const missing = saved ? SETTINGS.filter((key) => !(key in saved)) : SETTINGS;
    if (missing.length) await writeSettings(folder, missing);
    if (recall(WAITING)) keep(WAITING, '');
    return differed;
  } catch {
    local.ok = false; // the folder was moved or removed: Settings says so
  }
  return false;
}

/** From a click: the browser's picker. '' when done or closed, else what to tell the person. */
export async function chooseLocal(team: FileSystemDirectoryHandle | null): Promise<string> {
  const picked = await pickFolder('local');
  if (!picked) return '';
  if (team && (await related(team, picked)))
    return "That's the team's folder, or a folder inside it. Pick one that is only on this computer.";
  await saveFolder(picked, 'local').catch(() => {}); // storage blocked: asked again next visit
  local.folder = picked;
  local.ok = true;
  local.found = await take();
  return '';
}

// The same folder, or one inside the other. The example's folder (lib/memfolder.ts) can't be asked: not related.
async function related(a: FileSystemDirectoryHandle, b: FileSystemDirectoryHandle): Promise<boolean> {
  try {
    return (await a.isSameEntry(b)) || (await a.resolve(b)) !== null || (await b.resolve(a)) !== null;
  } catch {
    return false;
  }
}

/** From a click: asks the browser for its OK again. */
export async function allowLocal(): Promise<boolean> {
  if (!local.folder) return false;
  local.ok = await askAccess(local.folder).catch(() => false);
  if (local.ok) local.found = await take();
  return local.ok;
}

/**
 * The folder is remembered but the browser wants its OK again, and no Welcome back asked for it: the first click or
 * key in the app asks (a browser takes an ask only then). Once a visit, whatever the answer; Settings has Allow after.
 * Returns how to stop listening.
 */
let asked = false;
export function askAtFirstClick(): () => void {
  if (asked || !local.folder || local.ok) return () => {};
  const ask = () => {
    stop();
    if (asked || local.ok) return;
    asked = true;
    void allowLocal().catch(() => false);
  };
  const stop = () => (removeEventListener('click', ask, true), unwatch());
  addEventListener('click', ask, true);
  const unwatch = keys.watch(ask, { capture: true });
  return stop;
}

/** Stops using the folder. Its files stay where they are. */
export async function forgetLocal(): Promise<void> {
  await forgetFolder('local').catch(() => {});
  local.folder = null;
  local.ok = false;
  local.found = false;
  skipLocal(); // not offered again: Settings still has it
}

// A setting changed: written to the folder a moment later, one write for a run of changes.
let waiting = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;
function changed(key: string) {
  if (!isSetting(key) || !local.folder) return;
  if (!local.ok) return void (recall(WAITING) || keep(WAITING, '1'));
  waiting.add(key);
  timer ??= setTimeout(() => {
    timer = undefined;
    const names = [...waiting];
    waiting = new Set();
    void writeSettings(local.folder!, names).catch(() => keep(WAITING, '1'));
  }, knob('settings-every', 1000));
}
