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
const open = new Set<() => Promise<unknown>>();

export function saver(save: () => Promise<unknown>): () => void {
  open.add(save);
  return () => open.delete(save);
}

// Resolves once every open script has saved what was waiting (a failure is the script's own to show).
export async function saved(): Promise<void> {
  await Promise.all([...open].map((save) => save().catch(() => {})));
}
