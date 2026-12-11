# `scripts/filesite.ts`

The files site's three steps (BX-9, src/lib/filesite.md). `changed`: the files repo's workflow asks it every hour
whether the pinned models or the newest big-example release differ from what the files site holds (its
`state.json`), and builds only then. `state <dir>`: written last in that build. `ready`: this repo's deploy asks it
before publishing the app, waits up to `FILES_WAIT` minutes for the files site to have the pinned models (the deploy
starts its Publish, KP-8), and fails (naming what to run) if it still doesn't.

## Rules and pitfalls

- The build itself is the scripts that were in the deploy: `models.ts <dir>`, `bigexample/serve.ts <dir>`,
  `hashes.ts <dir>`, then `filesite.ts state <dir>`; the files repo's workflow runs them in that order.
- Plain Node 22 (`--experimental-strip-types`), no build: imports keep their `.ts` extension.
- `changed` needs the GitHub API (the releases list): the workflow gives it `GH_TOKEN`. It picks the newest release as
  `bigexample/serve.ts` does, written again here rather than imported: any change under scripts/bigexample/ makes
  Big example build a new release.
