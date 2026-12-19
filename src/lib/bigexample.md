# `src/lib/bigexample.ts`

The big example (BX-2): the water-cycle episode built by `scripts/bigexample/` (BX-1), fetched from the app's own
site into the browser's private storage as a folder called "Big example". The deploy puts the newest release's files
at `big-example/<tag>/<n>`, numbered, with their real paths in `big-example/files.json` (`lib/bigfiles.md`). Get
(with progress and Cancel), Open, Start over (with progress and Undo) and Remove. Once it is all in, See the example
opens it in place of the small one (BX-16, `seeExample` in App.svelte) until it is removed.

- **Used by:** `App.svelte`, `screens/BigSettings.svelte`. **Tests:** `tests/e2e/bigexample.spec.ts`.

## Rules and pitfalls

- Fetched from the files site (BX-9, lib/filesite.md), the one address beside its own the policy allows; GitHub's
  release downloads send no CORS header, so the release's zip can't be fetched directly.
- Pages drops files whose names start with a dot (`.studio/`), so the served files are numbers and `files.json`
  names them.
- A file already there at its full size is skipped, so a Get cut off (or cancelled) picks up where it stopped.
  `localStorage studio.big-example` holds the tag only once every file is in; a newer tag on the site is not fetched
  by itself.
- Start over gets the files again from the site (the whole 150 MB): the old copy is kept until the next Start over,
  so Undo brings it back. Removing waits for files being written (`removeWhenFree`, `lib/example.md`).
- The sealed app has no private storage and can't fetch: BigSettings shows download steps instead.
