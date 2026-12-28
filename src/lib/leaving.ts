// A script screen that closes still saves for a moment after (`leave()`, then "… was here"). The example's Start over
// and its Undo swap the whole folder, so they wait for that first: a screen closed by the swap wrote its own text into
// the folder just put back, and Undo lost the edits (a flaky example.spec test).

const pending = new Set<Promise<unknown>>();

// The Editor hands over what it still writes as it closes.
export function closing(work: Promise<unknown>): void {
  const done = work.catch(() => {}).finally(() => pending.delete(done));
  pending.add(done);
}

// Resolves once every closed screen has finished writing.
export async function closed(): Promise<void> {
  while (pending.size) await Promise.all(pending);
}

// The scripts open now, each with how to save what is waiting (KP-11's Reload: saved first, the screen left open so a
// failed save still has the browser hold the page).
const open = new Map<() => Promise<unknown>, () => boolean>();

// `busy`: whether something goes on there that closing the screen would cut short (a take, the teleprompter).
export function saver(save: () => Promise<unknown>, busy = () => false): () => void {
  open.set(save, busy);
  return () => open.delete(save);
}

// Resolves once every open script has saved what was waiting (a failure is the script's own to show).
export async function saved(): Promise<void> {
  await Promise.all([...open.keys()].map((save) => save().catch(() => {})));
}

let jobs = 0;
/** `work`, which closing the script screen would cut short: a file being copied in (`copyingIn` while it runs). */
export function during<T>(work: Promise<T>): Promise<T> {
  jobs++;
  return work.finally(() => jobs--);
}

export const copyingIn = (): boolean => jobs > 0;

/** Whether an open script is in the middle of something its screen can't be closed for. */
export const inUse = (): boolean => [...open.values()].some((busy) => busy());
