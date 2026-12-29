// Whether the drive is there (LF-2b, LF-2c), for the screens to show, and where to say that something on it failed.
// The work, going to the scripts kept on this computer and back, is lib/driveswap.ts, fetched after the start.

type Dir = FileSystemDirectoryHandle;
type Done = { edits: number; ask: string[]; failed: string }; // `ask`: scripts with a place to pick. `failed`: a message

// away: working from this computer. sending: the edits are on their way. waiting: edits of
// an earlier visit are still here, with the team's folder open. done: what the last return did, until the
// list has shown it.
export const drive = $state({ away: false, sending: false, waiting: false, done: null as Done | null });

export type Host = {
  drive: typeof drive;
  folder: () => Dir | null; // the open folder; null in the example and on the first screen
  use: (dir: Dir) => void;
  swap: <T>(change: () => Promise<T>, limit?: number) => Promise<T>; // closes the open script around `change`
  me: () => string;
};
let host: Host | undefined;
export const watchDrive = (app: Omit<Host, 'drive'>): void => void (host = { ...app, drive });

const work = () => import('./driveswap');

/** Something couldn't be read or saved: is it the drive? True when it doesn't answer. */
export const doubt = async (): Promise<boolean> => (host && !drive.away ? (await work()).doubt(host) : drive.away);
/** Opens the scripts kept of `folder`'s in its place. False when none are. */
export const openAway = async (folder: Dir): Promise<boolean> => (await work()).openAway(host!, folder);
/** The team's folder is open, and so is the one on this computer: edits left here by an earlier visit are sent. */
export const lookForEdits = async (): Promise<void> => (await work()).lookForEdits(host!);
/** Another folder was picked: the one that was away is let go of. */
export const settled = async (): Promise<void> => (drive.away ? (await work()).settled() : undefined);
