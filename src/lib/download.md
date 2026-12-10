# `src/lib/download.ts`

`download(fileName, data)`: a file the app made (an export) is handed to the browser to save. Moved out of
`Export.svelte` when each format got its own file (AR-3).

- **Used by:** the export screen's formats (`screens/Export*.svelte`). **Tests:** the exports' browser tests
  (`tests/e2e/export.spec.ts`, `voice.spec.ts`, `editexport.spec.ts`, `video.spec.ts`, `subtitles.spec.ts`).

## Rules and pitfalls

- The object URL is freed after 10 s: long enough for the browser to start saving, even a large video.
- A file from the script's folder is opened with `lib/openfile.ts` instead, which decides what may show in a tab.
