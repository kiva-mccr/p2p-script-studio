# `src/screens/SealedUpdate.svelte`

Update… in the sealed app's ? menu (SE-13, mock-up agreed 2026-12-02): a window in the page with three steps. Copy the
Download sealed page's link; drop the downloaded file in, or Choose… (Chrome's Open window, starting in Downloads),
which is checked (the sealed P2P Script Studio, newer, same, older or can't be compared, its fingerprint); then Put it in
place of this one writes it over the app's own file and reloads the tab.

- **Used by:** `App.svelte` (when `__SEALED__`, on `update.asked` from `HelpMenu.svelte`). **Tests:**
  `tests/e2e/sealedupdate.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The first time, Chrome's Save window picks the app's own file (named as the open tab's); after that the file is
  remembered (`saveFile('self')`, lib/remember.ts) and the step is Chrome's Allow. A remembered file that moved or
  changed falls through to the Save window.
- A drop's file handle must be asked for during the drop (`getAsFileSystemHandle`), or Chrome forgets it; a dropped
  file without one still updates, but the copy can't be removed afterwards.
- An older file is allowed with a warning (going back a version, the user's pick).
- The path and the file's name are `data-hide` (Feedback's Cover): a Windows path names the person.
- Tests can't click Chrome's Save or Open windows: `sealedupdate.spec.ts` swaps them, and IndexedDB's file handles
  (test Chromium crashes reading one back), for files in private storage.
