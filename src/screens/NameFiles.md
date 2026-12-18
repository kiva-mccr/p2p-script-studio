# `src/screens/NameFiles.svelte`

"Name the files" (AS-10, layout A of the mock-up, Kiva 2026-12-10), from the "Name files one by one · n" button in
Assets: each file with a camera's name in turn, large, with its first row's words and a box for its new name. Back,
Skip, and Rename and next (Enter); Esc or × closes. After the last file the window closes.

- **Used by:** `screens/Assets.svelte`. **Tests:** `tests/e2e/namefiles.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The list is taken when the window opens, so a renamed file stays in it for Back (shown under its new name).
- A rename goes through `renameAsset` (lib/naming.md) and is offered for Undo with `again`, so it is also a Ctrl+Z
  step in Write. The Undo toast sits under the window's dimmed page: it shows after the last file, when the window
  has closed; an earlier rename is taken back with Ctrl+Z in Write.
- File names and the row's words are in `data-hide` (Feedback's Cover). The example has no camera names, so
  `cover.spec.ts` doesn't reach this window.
- The picture is a photo, a PDF's page 1 or a video's still (lib/preview.ts), revoked when the file changes.
- A splat's preview URL is its file (GS-1): it gets the name fallback, never an `<img>` of it.
