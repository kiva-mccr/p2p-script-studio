# `src/lib/clicks.ts`

One click or two (AR-7, the user's pick D, 2026-12-10): double-click edits any name; where a click on the name already
does something, `click(e, act)` holds it for 260 ms and `double(e, edit)` drops it and edits instead.

- **Used by:** `screens/HistoryTree.svelte` (a branch's name: a click works in it), `screens/FilesCell.svelte` (a
  link's name: a click opens it). **Tests:** `tests/unit/clicks.test.ts`, `tests/e2e/branches.spec.ts`,
  `tests/e2e/editor.spec.ts`.

## Rules and pitfalls

- A double-click that edits counts as a use of the `pencils` helper's gesture for Learning mode (HP-6).
- Only for a name that both acts on a click and can be edited. A name whose click does nothing takes a plain
  `ondblclick`; a thing that can't be edited keeps its plain `onclick`, with no wait.
- The wait is one timer for the whole page, never one per element: a screen that draws again between the two clicks
  would lose a timer of its own, and the click's job would run under the edit.
- A click from the keyboard (`detail` 0: Enter or Space on a button) acts at once: there is no second press to wait for.
- A link checks for Ctrl, Shift, Alt, ⌘ and the middle button itself and leaves those to the browser, before `click`.
- A double-click slower than the wait (Windows allows 500 ms) finds the click's job already done: it then does
  nothing more, never the job and the edit both (the first fresh-eyes review, CR-12).
- Every name edited by a double-click is also edited by F2 while it has the keyboard, so it never needs a mouse
  or a pencil (CR-12: with the pencils helper off there was no way by keyboard).
- No library: twenty lines, and nothing on npm does only this.
