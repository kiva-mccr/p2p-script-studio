# `src/lib/selfupdate.ts`

The sealed app updates itself (SE-13, mock-up agreed 2026-12-02): the build's stamp in a sealed file, how two builds
compare, the open file's name and folder, the fingerprint, writing the new file over the app's own, removing the
downloaded copy, and the note that carries "updated" across the reload.

- **Used by:** `screens/SealedUpdate.svelte`, `screens/SealedUpdated.svelte`. **Tests:** `tests/unit/selfupdate.test.ts`,
  `tests/e2e/sealedupdate.spec.ts`.

## Rules and pitfalls

- The stamp is `<meta name="sealed-build" content="392 2026-12-02T13:29:44Z">` (or `dev`), written by `sealPage`
  (lib/sealed.ts) from the same version as the ? menu's. Only the first 16 KB are read. Its name must not start with
  `script-studio-`: the For IT test reads every such string as an IndexedDB database's name.
- Builds compare by when they went live, not the PR number. A dev build compares with nothing ("can't be compared"),
  but can still be placed: tests run on dev builds.
- `replaceSelf` writes only over a file with this tab's own name *and* this build's stamp, and never over the
  downloaded copy (`isSameEntry`): a wrong pick in Save is refused before anything is written. Chrome's Save window
  makes an empty file for a new name: the window takes it away again.
- The written file replaces the old one in place, so its path, shortcuts and pins stay; the reload then opens the new
  build. Properties stored on the file itself (created date, Windows' "Unblock") start fresh: a page can't keep them.
- "Updated" lives in sessionStorage, which the reload keeps, and is removed as it is read (the card shows once).
- The copied link is the Download sealed page as `#update-sealed` (`UPDATE_LINK`), never the .html itself, which would
  open as a page. There the download is named with its version (`updateFileName`, script-studio-sealed-2026-12-02-pr383.html):
  with the plain name it landed on top of the app in Downloads (the user, 2026-12-02). The first install keeps the plain name.
