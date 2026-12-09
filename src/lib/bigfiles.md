# `src/lib/bigfiles.ts`

Where the big example's list of files is served (`big-example/files.json`) and its shape: the release tag and each
file's real path and size. Shared by the app (`lib/bigexample.ts`) and the deploy step that writes it
(`scripts/bigexample/serve.ts`).

## Rules and pitfalls

- No imports: the deploy runs `serve.ts` with Node's type stripping, which can't follow the app's `$lib` paths or
  Svelte files.
