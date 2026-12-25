# `src/lib/pastlessons.svelte.ts`

The Comments tab's side of the pre-screen (WL-2a, lib/prescreen.md): a `PastLessons` holds what there is to look for,
what was set aside, and `found`, the matches for the rows as they are now.

- **Used by:** `screens/Comments.svelte` (makes it, runs `read` and `look` from effects), `screens/PastLessons.svelte`.
  **Tests:** `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Lessons come from `heads` (lib/lessons.svelte.ts), filled by the read the bookmarks already make: the Lessons
  folder is never read a second time for this.
- Every other script's accepted suggestions are read once for the picked folder while the page stays open
  (`everywhere`), one script after another: one accepted elsewhere later shows after a reload. The browser keeps
  comments it has read (lib/comments.ts), so only the first visit on a computer opens each file.
- Two getters, `where` and `now`: `read` follows only the folder, so typing never reads `.studio/prescreen/` again.
- `look` waits 0.4 s after the last change and builds the index again; a slower answer never replaces a newer one (`#run`).
- A lesson saved from a comment still open in this script is left out: its card is already in the list.
