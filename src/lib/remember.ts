// What the browser remembers between visits: your name (localStorage) and the picked folder (IndexedDB, because
// a folder handle cannot be turned into text), and in the sealed app its own file (SE-13). Nothing here is ever written into the shared folder.

import { dbName } from '../appname';
const NAME_KEY = 'studio.name';
const DB = dbName();
const STORE = 'remembered';
const MODE = { mode: 'readwrite' } as const;

// Chrome and Edge have these; TypeScript's DOM types do not yet.
type Folder = FileSystemDirectoryHandle & {
  queryPermission(options: typeof MODE): Promise<PermissionState>;
  requestPermission(options: typeof MODE): Promise<PermissionState>;
};
type Picker = (options: { id: string; mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
// Which remembered folder: the team's ('folder'), or this computer's own (LF-1, lib/localfolder.svelte.ts).
type Which = 'folder' | 'local';

// Only Chrome and Edge on a computer can open a folder (Safari, Firefox and phones cannot).
export function canOpenFolders(win: object = window): boolean {
  return 'showDirectoryPicker' in win;
}

export function cleanName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

export function loadName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, cleanName(name));
    kept?.(NAME_KEY);
  } catch {
    // Storage blocked: the name lasts for this visit only.
  }
}

// The browser's folder picker. Null when the person closes it without picking. `id` is the picker's own memory of
// where it last was: the team's folder and this computer's each open where they were last picked.
export async function pickFolder(id: 'scripts' | 'local' = 'scripts'): Promise<FileSystemDirectoryHandle | null> {
  const picker = (window as unknown as { showDirectoryPicker: Picker }).showDirectoryPicker;
  try {
    return await picker({ id, mode: 'readwrite' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw error;
  }
}

// Whether the remembered folder can be used without asking. After a browser restart Chrome may ask again.
export async function hasAccess(folder: FileSystemDirectoryHandle): Promise<boolean> {
  return (await (folder as Folder).queryPermission(MODE)) === 'granted';
}

// Must run from a click: the browser shows "Allow this site to edit files?".
export async function askAccess(folder: FileSystemDirectoryHandle): Promise<boolean> {
  return (await (folder as Folder).requestPermission(MODE)) === 'granted';
}

export async function saveFolder(folder: FileSystemDirectoryHandle, which: Which = 'folder'): Promise<void> {
  await done((await store('readwrite')).put(folder, which));
}

export async function forgetFolder(which: Which): Promise<void> {
  await done((await store('readwrite')).delete(which));
}

export async function loadFolder(which: Which = 'folder'): Promise<FileSystemDirectoryHandle | null> {
  try {
    return ((await done((await store('readonly')).get(which))) as FileSystemDirectoryHandle) ?? null;
  } catch {
    return null;
  }
}

// The sealed app's own file and the downloaded copy it was updated from (SE-13, lib/selfupdate.ts): kept so the
// next update is one Allow, and so the copy can be removed after the reload. Null removes one.
type KeptFile = 'self' | 'download';

export async function saveFile(key: KeptFile, file: FileSystemFileHandle | null): Promise<void> {
  const s = await store('readwrite');
  if (file) await done(s.put(file, key));
  else await done(s.delete(key));
}

export async function loadFile(key: KeptFile): Promise<FileSystemFileHandle | null> {
  try {
    return ((await done((await store('readonly')).get(key))) as FileSystemFileHandle) ?? null;
  } catch {
    return null;
  }
}

// Must run from a click: Chrome asks "Allow this site to edit <file>?".
export async function askFile(file: FileSystemFileHandle): Promise<boolean> {
  return (await (file as unknown as Folder).requestPermission(MODE)) === 'granted';
}

function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onsuccess = () => resolve(open.result.transaction(STORE, mode).objectStore(STORE));
    open.onerror = () => reject(open.error);
  });
}

function done<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// A small choice kept in this browser (Print's choices, the teleprompter's speed …), or '' when there is none.
// A private window may refuse storage: then nothing is kept and the app goes on.
export function recall(key: string): string {
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

export function keep(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    kept?.(key);
  } catch {
    // Not kept: the choice still works for now.
  }
}

// Told of every key kept (LF-1): lib/localfolder.svelte.ts copies the settings among them to this computer's folder.
let kept: ((key: string) => void) | undefined;
export function watchKept(told: (key: string) => void): void {
  kept = told;
}
