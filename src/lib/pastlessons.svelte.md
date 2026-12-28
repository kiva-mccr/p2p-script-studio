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
- `everywhere` includes this script: its other branches' accepted suggestions (the tab's own threads are the open
  branch's); `pasts` keeps each comment once.
- A read of what was set aside that began before a Doesn't apply or its Undo is dropped (`#asides`), or the card came
  back, and begun again; the notes have a count of their own (`#reads`), as that press says nothing about them. A second press while the first is being written does nothing (`#writing`).
- A lesson saved from a comment still open in this script is left out: its card is already in the list.
- WL-2f: `flags` are an assistant's notes (lib/screening.md), the newest pasted answer's, read with what was set
  aside. One is open while its row is there, nothing was decided on it and, when it names words, the row still has them:
  typing the words away resolves it. `hide` takes a match or a flag.
- `discard` (WL-4) clears every flag of the answer read last, also those not shown (set aside, words gone); `found` stays.
  A newer answer read while the discard is being written stays, and the folder is read again after.
- `everyPast` is the same lessons and accepted suggestions for the copied text (screens/Assistant.md), with what was set
  aside (WL-5): the open script's are read again each time, so a decision made a moment ago is in it, and a swap used
  but not kept yet; other scripts' are as first read on this page.
- WL-5: `flags` are the open notes and `resolved` the others (lib/notelearn.md). `learn` keeps a used swap once it has
  stood 6 s, past an Undo; typing starts the wait again.
