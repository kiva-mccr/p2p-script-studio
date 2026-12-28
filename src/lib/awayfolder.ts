// The team's folder as this computer has it (LF-2b): the scripts kept here (lib/mirror.ts), dressed as the folder
// itself, so every screen works on it while the drive is down. Files keep the dates they have in the team's folder,
// big ones come from their copies (lib/localcopies.svelte.ts), and each change is noted as it is made (lib/journal.ts).

import { currentText } from './currenttext';
import { subpath } from './dirs';
import { inHere, WAITS } from './isaway';
import { editsOf, noteRemoved, noteWritten } from './journal';
import { skipped, type Kept } from './mirror';
import { readText } from './read';

type Dir = FileSystemDirectoryHandle;
type Asked = Record<'queryPermission' | 'requestPermission', (mode: { mode: 'readwrite' }) => Promise<PermissionState>>;

// `kept`: the folder the scripts are in. `copies`: the big files' folder, null with none. `list`: what is kept of a
// script, null for one made here.
type Home = { kept: Dir; copies: Dir | null; list: (script: string) => Promise<Kept | null> };

const missing = (name: string) => new DOMException(`${name} isn't on this computer`, 'NotFoundError');
const orNull = (e: unknown) => {
  if ((e as DOMException).name === 'NotFoundError') return null;
  throw e;
};

/** A branch's working copy has its own script.md and changes (HI-4c): where the text a path belongs to is kept. */
export const workOf = (path: string[]): string[] => (path[1] === 'branches' && path.length > 3 ? path.slice(0, 3) : []);
export const isChange = (path: string[]): boolean => ((rest) => rest[0] === '.studio' && rest[1] === 'changes')(path.slice(workOf(path).length));

// Before a file is written: noted, with the text everyone had when it is one whose changes are combined.
async function note(home: Home, script: string, path: string[]): Promise<void> {
  if (skipped(path)) return;
  const key = path.join('/');
  const change = isChange(path);
  const work = workOf(path);
  const text = [...work, 'script.md'].join('/');
  const list = await home.list(script);
  const base: Record<string, string> = {};
  if (list && !(text in ((await editsOf(home.kept, script))?.base ?? {}))) {
    if ((change || key === text) && text in list.files) base[text] = await currentText(await subpath(await top(home, script), work));
  }
  if (list && (key === 'plan.md' || key === 'video.md')) base[key] = key in list.files ? await readText(await top(home, script), key) : '';
  await noteWritten(home.kept, script, change ? '' : key, base);
}

class AwayFile {
  readonly kind = 'file';
  constructor(readonly name: string, private home: Home, private script: string, private path: string[], private parent: () => Promise<Dir>) {
    inHere.add(this);
  }

  async getFile(): Promise<File> {
    const key = this.path.join('/');
    const list = await this.home.list(this.script);
    const real = await (await this.parent()).getFileHandle(this.name).catch(orNull);
    if (real) {
      const file = await real.getFile();
      const [when, size] = (list?.files[key] ?? '').split('-').map(Number);
      if (!when || size !== file.size || (await editsOf(this.home.kept, this.script))?.files.includes(key)) return file;
      return new File([file], this.name, { type: file.type, lastModified: when });
    }
    const stamp = list?.big[key];
    if (!stamp || !this.home.copies) throw missing(this.name);
    const dot = this.name.lastIndexOf('.');
    let at = this.home.copies;
    for (const part of [this.script, ...this.path]) at = await at.getDirectoryHandle(part);
    const file = await (await at.getFileHandle(`${stamp}${dot > 0 ? this.name.slice(dot) : ''}`)).getFile();
    return new File([file], this.name, { type: file.type, lastModified: Number(stamp.split('-')[0]) });
  }

  async createWritable(options?: FileSystemCreateWritableOptions): Promise<FileSystemWritableFileStream> {
    await note(this.home, this.script, this.path);
    return (await (await this.parent()).getFileHandle(this.name, { create: true })).createWritable(options);
  }

  isSameEntry = async (other: unknown) => other instanceof AwayFile && other.script === this.script && other.path.join('/') === this.path.join('/');
}

class AwayDir {
  readonly kind = 'directory';
  // `script`: '' for the folder itself, '.studio' for its own records (their paths start with it too).
  constructor(readonly name: string, private home: Home, private script: string, private path: string[], private real: Dir) {
    inHere.add(this);
  }

  #in(name: string): [string, string[]] {
    if (this.script) return [this.script, [...this.path, name]];
    return [name, name === '.studio' ? [name] : []];
  }

  #file(name: string): AwayFile {
    return new AwayFile(name, this.home, ...this.#in(name), async () => this.real);
  }

  // The wiki isn't kept here (a page written now would hide the team's), and `.kept` and `.edits` are the app's own.
  #hidden = (name: string) => !this.script && (name === 'wiki' || (name.startsWith('.') && name !== '.studio'));

  // The big files right in this folder: known by name, their bytes in the copies.
  async #big(): Promise<string[]> {
    const at = [...this.path, ''].join('/');
    const list = this.script ? await this.home.list(this.script) : null;
    return Object.keys(list?.big ?? {}).flatMap((key) => (key.startsWith(at) && !key.slice(at.length).includes('/') ? [key.slice(at.length)] : []));
  }

  async getDirectoryHandle(name: string, options?: FileSystemGetDirectoryOptions) {
    if (this.#hidden(name)) throw missing(name);
    const real = await this.real.getDirectoryHandle(name, options).catch(orNull);
    // A folder with only big files in it has no copy of its own here.
    const at = [...this.#in(name)[1], ''].join('/');
    if (!real && !(this.script && Object.keys((await this.home.list(this.script))?.big ?? {}).some((key) => key.startsWith(at)))) throw missing(name);
    return new AwayDir(name, this.home, ...this.#in(name), real ?? (await this.real.getDirectoryHandle(name, { create: true })));
  }

  async getFileHandle(name: string, options?: FileSystemGetFileOptions) {
    const there = (await this.real.getFileHandle(name).then(() => true, orNull)) || (await this.#big()).includes(name);
    if (!there && !options?.create) throw missing(name);
    if (!there) {
      await note(this.home, ...this.#in(name));
      await this.real.getFileHandle(name, options);
    }
    return this.#file(name);
  }

  async removeEntry(name: string, options?: FileSystemRemoveOptions) {
    const [script, path] = this.#in(name);
    if (!path.length) throw new Error(WAITS); // a whole script
    const key = path.join('/');
    const list = await this.home.list(script);
    const theirs = !!list && (key in list.files || key in list.big);
    // Only a take, and the app's own housekeeping, can go while the drive is down. A folder never does.
    const housekeeping = skipped(path) || isChange(path);
    if (theirs && path[0] !== 'voice' && !housekeeping) throw new Error(WAITS);
    if (await this.real.getDirectoryHandle(name).then(() => true, () => false)) throw new Error(WAITS);
    if (!housekeeping) await noteRemoved(this.home.kept, script, key, theirs);
    await this.real.removeEntry(name, options).catch((e) => {
      if (!list || !(key in list.big)) throw e;
    });
  }

  async *values(): AsyncGenerator<AwayDir | AwayFile> {
    const seen = new Set<string>();
    for await (const entry of this.real.values()) {
      if (this.#hidden(entry.name)) continue;
      // A script whose copy was cut short before its text isn't one yet.
      if (!this.script && entry.name !== '.studio' && !(await (entry as Dir).getFileHandle('script.md').then(() => true, () => false))) continue;
      seen.add(entry.name);
      yield entry.kind === 'directory' ? new AwayDir(entry.name, this.home, ...this.#in(entry.name), entry as Dir) : this.#file(entry.name);
    }
    for (const name of await this.#big()) if (!seen.has(name)) yield this.#file(name);
  }
  async *keys(): AsyncGenerator<string> { for await (const entry of this.values()) yield entry.name; }
  async *entries(): AsyncGenerator<[string, AwayDir | AwayFile]> { for await (const entry of this.values()) yield [entry.name, entry]; }
  [Symbol.asyncIterator]() { return this.entries(); }

  isSameEntry = async (other: unknown) => other instanceof AwayDir && other.script === this.script && other.path.join('/') === this.path.join('/');
  resolve = async () => null;
  // The OK is this computer's folder's: the browser can take that back too, and Allow editing then asks for it.
  queryPermission = (mode: { mode: 'readwrite' }) => (this.home.kept as unknown as Asked).queryPermission(mode);
  requestPermission = (mode: { mode: 'readwrite' }) => (this.home.kept as unknown as Asked).requestPermission(mode);
}

const top = async (home: Home, script: string): Promise<Dir> =>
  new AwayDir(script, home, script, [], await home.kept.getDirectoryHandle(script)) as unknown as Dir;

/** The scripts in `kept` as the team's folder, under its name. */
export function awayFolder(name: string, kept: Dir, copies: Dir | null, read: Home['list']): Dir {
  // What is kept doesn't change while the drive is down, so each list is read once.
  const lists = new Map<string, Promise<Kept | null>>();
  const list = (script: string) => lists.get(script) ?? lists.set(script, read(script)).get(script)!;
  return new AwayDir(name, { kept, copies, list }, '', [], kept) as unknown as Dir;
}
