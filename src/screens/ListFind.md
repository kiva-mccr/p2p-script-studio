# `src/screens/ListFind.svelte`

The script list's search box (IM-2, mock-up and Kiva's picks 2026-12-18): words typed narrow the list's table to the
scripts whose name or rows say them. It hands List the scripts found with their rows (`found`), what was found in
words ("2 scripts · 3 rows · looking through 4 of 12…", `said`) and whether scripts are still being read (`looking`).

- **Used by:** `screens/List.svelte`, in the bar, on All, For me and the archived shelf (not Published or Replies).
  **Tests:** `tests/e2e/searchall.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- lib/searchall.svelte.ts is imported when the box is first used, so the list's start-up download doesn't grow.
- Esc in the box empties it. The words are not kept: a reload starts with an empty box.
- The scripts are looked at again whenever the list's own look changes them (coming back to the window), cheaply:
  only a script.md with a new size or date is read.
- Leaving (the list, or for Published or Replies) stops the reading (`ScriptWords.stop`, as the list's own) and
  empties `found`, `said` and `looking`; List also shows them only in its table views (a search left on Published
  showed "No script says …" over the grid, review of PR IM-2).
- The search's code failing to fetch (a tab left open across a deploy) says so in the status line, asking for a
  reload: the next word typed tries again, but Chromium can keep a failed module failed (it did in CI for PR 909).
