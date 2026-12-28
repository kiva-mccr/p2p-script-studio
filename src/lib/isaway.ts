// Telling the folder kept on this computer from the team's (LF-2b), apart from lib/awayfolder.ts, which makes it and is
// fetched after the start: the list and the script screen only ask.

/** Why a file can't be renamed, moved or deleted now. */
export const WAITS = "The drive can't be reached. Renaming and deleting files waits until it is back.";

/** Every folder and file handle of the folder kept here. */
export const inHere = new WeakSet<object>();

/** Whether `dir` is, or is in, the folder kept on this computer, the drive being down. */
export const isAway = (dir: FileSystemDirectoryHandle | null): boolean => dir !== null && inHere.has(dir);
