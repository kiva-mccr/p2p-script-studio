# `src/lib/remember.ts`

What the browser remembers between visits: your name (localStorage), the picked folder and the folder on this computer (IndexedDB, `'folder'` and `'local'`; LF-1). Also the
browser check, the folder picker and the permission calls. `recall` and `keep`: small choices (Print's, the
teleprompter's, the Write screen's folded columns, the microphone in Settings, the comment sort, changed keyboard shortcuts) in localStorage.

- **Used by:** `App.svelte`, `lib/example.ts`, `screens/Setup.svelte`, `screens/Header.svelte`, `screens/Teleprompter.svelte`, `screens/Write.svelte`, `screens/SortSwitch.svelte`, `lib/shortcuts.svelte.ts`. **Tests:** `tests/unit/remember.test.ts`,
  `tests/e2e/setup.spec.ts`.

## Rules and pitfalls

- `keep` and `saveName` tell `watchKept`'s listener the key (LF-1): `lib/localfolder.svelte.ts` copies settings to the
  folder on this computer. A setting written to localStorage any other way is not copied.

- A folder handle can only be stored in IndexedDB, never as text. The store is idb-keyval's (`idbStore`, AR-14),
  under the same database and store names as before, so a folder picked earlier is still remembered.
- The Chromium used for tests here crashes when it reads a folder handle back out of IndexedDB. The e2e tests
  swap that for the folder's name (`tests/e2e/folder.ts`); the real round trip is only confirmed in real Chrome.
- After a browser restart Chrome may ask for permission again (`hasAccess` false): that is the "Welcome back"
  screen, not the first-time one.
