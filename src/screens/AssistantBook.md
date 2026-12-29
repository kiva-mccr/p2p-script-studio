# `src/screens/AssistantBook.svelte`

"Update the rulebook", the second tab of Screen with an assistant (WL-6, lib/rulebook.md): 1 Copy the rulebook and
the comments ended since the last update, 2 paste the assistant's answer, tick the changes that are right, Save.

- **Used by:** `screens/Assistant.svelte`. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Every change starts unticked (Kiva's pick, 2026-12-29: "Tick each change"): Save is off until one is ticked.
- Save keeps the page as it was among its major versions, writes it, marks the copied comments taken in and picks the
  page for screening if it wasn't. Undo writes the old text back (a new page goes back to its title alone) and
  removes the taken-in file.
- The paste box is off until Copy: the answer names comments C1, C2… as they were copied.
- The rules and comments shown are the team's words: `data-hide` for Feedback's cover.
