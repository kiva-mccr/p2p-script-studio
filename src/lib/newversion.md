# `src/lib/newversion.ts`

A tab left open across a deploy (KP-11): finds that a newer version went live, so `screens/NewVersion.svelte` can offer a
reload. `watchVersion(import.meta.url)` (main.ts) remembers the page's own entry file; `checkVersion()` asks the site
for it (HEAD, not cached), and a 404 means the site was swapped. Checked when Vite says a lazy part couldn't be fetched
(`vite:preloadError`), when a `watched(new Worker(…))` fails, and when the tab comes back into view.

- **Used by:** `main.ts`, `screens/NewVersion.svelte`, the workers' callers (`lib/backwards.ts`, `lib/frames.ts`,
  `lib/hear.ts`, `lib/listen.ts`, `lib/voicefile.ts`). **Tests:** `tests/e2e/newversion.spec.ts`.

## Rules and pitfalls

- The check asks for `index-….js?v=<now>`: Pages ignores the query, but a cache in front of the site (its CDN) may still
  answer 200 from the old file for a while under its plain name, and the failure that started the check would be lost.
- Coming back to the tab checks at most once a minute (every Alt-Tab would otherwise ask).
- Only a 404 for the entry counts: offline, a server error or a refused fetch shows nothing (a failed feature then
  says its own problem, as before).
- No runes: `frames.ts` imports `watched`, and `frames.worker.ts` loads `frames.ts`. Listeners (`onNewVersion`) instead.
- A new worker goes through `watched(new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' }))`: the
  inner call stays as Vite and the sealed build's swap (`lib/sealed.ts`) look for it. A worker left out still fails
  quietly after a deploy (the voice-over said "couldn't be put together", found by the test).
- Not watched (a deploy breaks them quietly, as before): the pdf.js worker (pdf.js starts it itself), the example's
  files (`?url` in lib/example.ts) and what the speech workers fetch inside themselves (the runtime's wasm). Tab
  return still finds the new version for those.
- Off in the sealed app: one file, nothing to swap.
- GitHub Pages removes the old build's files on deploy; a host that kept them would never answer 404, and the old tab
  would simply keep working on the old version.
