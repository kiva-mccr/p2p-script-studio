// A tab left open across a deploy (KP-11). GitHub Pages swaps the whole site, so the files this page was built with
// are gone: a part of the app it hasn't fetched yet (a lazy chunk, a worker) answers 404 and that feature fails. When
// a fetch like that fails, or the tab comes back into view, the page asks the site for its own entry file; a 404 means
// a newer version is live, and the app offers a reload (screens/NewVersion.svelte) instead of a half-broken page.
// No runes here: frames.ts imports `watched` and is itself loaded in a worker.

let entry: string | null = null;
let live = false;
const waiting = new Set<() => void>();

/** Starts watching, from main.ts with the entry's own `import.meta.url`. Not in the sealed app (one file, no site). */
export function watchVersion(url: string): void {
  if (__SEALED__) return;
  entry = url;
  // Vite's own signal that a lazy part of the app couldn't be fetched (a dynamic import or what it preloads).
  addEventListener('vite:preloadError', () => void checkVersion());
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void checkVersion());
}

/** `then` runs once a newer version is found live (at once if it already was). */
export function onNewVersion(then: () => void): () => void {
  if (live) then();
  else waiting.add(then);
  return () => waiting.delete(then);
}

/** Asks the site whether this page's entry file is still there. Offline or a server error says nothing. */
async function checkVersion(): Promise<void> {
  if (!entry || live) return;
  try {
    if ((await fetch(entry, { method: 'HEAD', cache: 'no-store' })).status !== 404 || live) return;
  } catch {
    return; // unreachable: not a new version
  }
  live = true;
  for (const then of waiting) then();
  waiting.clear();
}

/** A worker whose file can't be fetched fires `error` (with no message): a reason to check. Wraps `new Worker(…)`, so
 *  Vite still sees the worker, and the sealed build's swap (lib/sealed.ts) still matches it. */
export function watched(worker: Worker): Worker {
  worker.addEventListener('error', () => void checkVersion());
  return worker;
}
