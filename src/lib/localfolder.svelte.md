# `src/lib/localfolder.svelte.ts`

The folder on this computer (LF-1, docs/local-folder.md): `local` (`$state`: the folder, whether the browser lets the
app use it now, whether its settings were just taken), finding it at the app's start (`startLocal`), picking it
(`chooseLocal`), the browser's OK again (`allowLocal`), stopping (`forgetLocal`), and the one-time offer
(`offerLocal`, `skipLocal`). It also copies each changed setting to the folder.

- **Used by:** `App.svelte`, `screens/Setup.svelte`, `screens/LocalOffer.svelte`, `screens/LocalSettings.svelte`,
  `screens/Settings.svelte`. **Tests:** `tests/e2e/localfolder.spec.ts`.

## Rules and pitfalls

- Optional everywhere: with no folder, or no OK, every caller goes on from the browser's storage as before. Nothing
  may wait on it or fail because of it.
- `startLocal` runs before any screen: settings are read at import by many modules, so when the file's differ the
  page is loaded once more (`local-taken` in sessionStorage stops a second time). Taken later (a pick or Allow in
  Settings), they show from the next opening and Settings says so (`local.found`).
- The picker and the permission prompt open only from a click: `chooseLocal` and `allowLocal` are called straight from
  the handler. Welcome back's one click asks for both folders, both asks started before either
  is answered (screens/Setup.md).
- With no Welcome back (the team's folder opened by itself) or after it failed to get the OK, the first click or key
  in the app asks (`askAtFirstClick`, the user's pick, 2026-12-09), once a visit: refused, Settings has Allow. It
  never loads the page again, since the person is already at work: settings found show from the next opening.
  A test whose fake wants the OK again must expect that ask on its first click.
- Settings changed while there is no OK set `local-waiting`: at the next OK the browser's go to the file first.
- It is never the team's folder, inside it, or around it (`related`). The example's folder can't be asked, and passes.
- Tests: every spec but localfolder.spec starts with the offer skipped (`local-folder` in playwright.config.ts); the
  fake picker hands out "On this computer" from private storage (`tests/e2e/folder.ts`), and `settings-every` shortens
  the one-second wait before a write.
