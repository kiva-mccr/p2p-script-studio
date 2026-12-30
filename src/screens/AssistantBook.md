# `src/screens/AssistantBook.svelte`

"Update the rulebook", the second tab of Screen with an assistant (WL-6, lib/rulebook.md): 1 Copy the rulebook and
the comments ended since the last update, 2 paste the assistant's answer, tick the changes that are right, Save.

- **Used by:** `screens/Assistant.svelte`. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Every change starts unticked (Kiva's pick, 2026-12-29: "Tick each change"): Save is off until one is ticked.
- An edited rule ticks itself (WL-9, Kiva's pick, 2026-12-30); one put back keeps its tick. Each change is a
  `BookChange` (screens/BookChange.md).
- Save keeps the page as it was among its major versions, writes it, marks the copied comments taken in and picks the
  page for screening if it wasn't. Undo writes the old text back (a new page goes back to its title alone) and
  removes the taken-in file.
- The paste box is off until Copy: the answer names comments C1, C2… as they were copied.
- The rules and comments shown are the team's words: `data-hide` for Feedback's cover.
- Save never writes over a rulebook page that couldn't be read. Once the page is written nothing may fail the save
  (marking the comments taken in and picking the page are best effort), or a second Save would add every rule twice.
- Ticks and edits are by place in the list, so editing the answer or copying again clears them. Changes are read against the rules as copied, so
  a rule edited on another computer meanwhile is still read; Save adds that change as a new rule.
- When the wiki or the comments can't be read, the window says so in this tab too (fresh-eyes review, 2026-12-29).
- WL-10: what is left unticked at Save is kept as turned down, with why if said; "None are right" does it with no page
  written, and there a file that can't be written does fail, since nothing else was saved. Typing over a rule and then
  unticking it is turned down as the assistant worded it.
