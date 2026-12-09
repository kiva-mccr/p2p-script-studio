// The one way a file is read from a folder (CR-8 part 5): the shared folder, a script's, the example's in memory, or
// a file the person picked. Every read passes here, so they can be counted, and so reads can later come from
// somewhere else (a copy on this computer) without each reader knowing.

let read = 0;
let copied = 0;

/** How many files have been read this visit (`sensors.filesRead()` in the console). */
export const filesRead = (): number => read;

/** Of those, how many came from a copy on this computer (`sensors.copiesRead()`). */
export const copiesRead = (): number => copied;

/** The file `name` in `dir`, as it is now. Throws as `getFileHandle` does when it isn't there or can't be read. */
export async function readFile(dir: FileSystemDirectoryHandle, name: string): Promise<File> {
  return fileOf(await dir.getFileHandle(name));
}

/** The file behind a handle already in hand (from a folder's listing, or picked). */
export function fileOf(handle: FileSystemFileHandle): Promise<File> {
  read++;
  const file = handle.getFile();
  return copy ? file.then(async (f) => {
    const got = await copy!(handle, f);
    if (got !== f) copied++;
    return got;
  }) : file;
}

// A copy on this computer (LF-1c, lib/localcopies.svelte.ts): given the file as the folder has it, the hook hands
// back the same file read from the copy, or the folder's own. It is set from outside, so this file imports nothing.
type Copy = (handle: FileSystemFileHandle, file: File) => Promise<File>;
let copy: Copy | undefined;
export const readThrough = (hook: Copy | undefined): void => void (copy = hook);

/** The file exactly as its folder has it, never a copy: for the copier itself. Not counted. */
export const plainFile = (handle: FileSystemFileHandle): Promise<File> => handle.getFile();

/** The text of the file `name` in `dir`. Throws when it isn't there. */
export const readText = async (dir: FileSystemDirectoryHandle, name: string): Promise<string> => (await readFile(dir, name)).text();
