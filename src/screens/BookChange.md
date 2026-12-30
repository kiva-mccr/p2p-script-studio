# `src/screens/BookChange.svelte`

One change in "Update the rulebook"'s tick list (WL-9, Kiva's picks and Go 2026-12-30, mock-up
https://claude.ai/artifact/DvejxfHPRao7FUPvRjjeg5): its tick, the rule to reword in place (double-click, F2 or the
pencil), its "Not when" as a dropdown with "Write your own…", and the comments it comes from in a popup.

- **Used by:** `screens/AssistantBook.svelte`, which keeps the ticks and edits. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Enter or leaving the box keeps the words, on one line; Esc drops them and must not reach the window, which it would
  close. A rule left empty stays as it was; an empty "Not when" is no exception.
- The words are not in the tick's `<label>`: a double-click there would tick and untick on its way to the box.
- The dropdown always holds the assistant's own exception, so a pick can be taken back without Put back.
- The popup is a popover (the browser's top layer) placed by CSS anchors: inside the list's own scroll it would be
  cut. Only the open one's button is the anchor, so one name does for all. Its scroll is a box inside it, so `glide`'s
  bar is in the top layer too.
- It says the script, the words, the comment and how it ended, never who (as the copy does). A comment deleted since
  the copy is left out.
- WL-10: also a change to the rules for the rules (`noun="pick"`, no `excepts`: no "Not when" to pick), and "Why not?"
  on an unticked one where `onWhy` is given. What the popup shows is made by the caller (`Behind`).
- The "Why not" line is open while `why` is given, so a new answer closes it. The cursor goes in only when the button is
  pressed: it used to be taken from whoever was typing elsewhere. Esc there drops the reason, never the window.
