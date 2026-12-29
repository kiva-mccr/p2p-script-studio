# `src/screens/Comments.svelte`

Write's Comments tab (RV-13, board 37 idea A): the open comments and suggestions as cards (`CommentCard.svelte`) to
reply to, resolve and accept or reject while editing, then Resolved. The send back's notes sit at the top while
the script is a draft again: the sender's, then the other reviewers' (#248), formatted, their tick boxes tickable
(`NoteText.svelte`; each tick is a file in `.studio/notes/`, read again at each `looks`). New comments are started in Review only.

- **Used by:** `Editor.svelte`, inside the side panel (`Planning.svelte`). **Tests:** `tests/e2e/comments.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The round bar's class `.round` once picked up app.css's round icon button look (a 36px circle) and squashed its
  words into a column; app.css now draws that look on `button.round` only (tests/unit/rules.test.ts).
- The round bar (CM-1, lib/roundprogress.md) sits at the top while the script has been sent for review at least once
  and a comment has been made since (`since`, the Editor's `roundFrom`). It counts from `all`, so a card resolved a
  moment ago counts at once though it stays in place with Undo.

- `active` is bound to the Editor (`talking`): a bubble or a quote in Write sets it and bumps `goTo`, and this
  scrolls that card into view and flashes it (`flash` in `lib/quotehit.ts`, yellow since RV-29). `lit` (from the
  Editor) are all the cards on a clicked quote's words, lit with `active`; picking a card here clears it. The scroll follows `goTo`, not `active`, so asking for the card that is
  already selected scrolls back to it (RV-17; a quote now, since the bubble of the chosen row unselects it, issue #235); clicking a card sets it and asks the Editor to scroll Write to its
  row (`onShow`).
- Decided, resolved and held cards stay in place with Undo (`recent`, a `Linger`) for 5 seconds, each on its own
  timer, then move into Resolved or On hold (RV-18, RV-19), sliding away (`out:slideAway` on the `.slot` wrapper).
  Deciding the same one again restarts its timer; the timers are cleared when the tab unmounts. Tests drive the
  wait with `page.clock`: wait for "On hold." (the note written) before running it, since the wait starts only then.
- Put on hold, the card being read is let go of (`onHeld`), so its words lose their mark; a click on it under On hold
  marks them again (KP-123).
- On hold (RV-19): a folded "On hold · n" between the open cards and Resolved; `ends` comes from the Editor.
- #780: a closed branch's open comments set aside here fold under On hold (`SetAside.svelte`), left out of the open
  cards and of the keys that step through them (`isOpen`).
- "Use in script" (RV-12) is on open cards whose row still exists; the Editor copies the file (`onUse`).
- Alt+N / Alt+P (AP-44, `stepComment`): a window key, so it works while typing in Write; it picks the next open card
  as a click would (`onShow` takes Write to its row) and scrolls the card into view. Only while this tab is shown.
- Where a card is: "row 3, Dialogue", or "row 3" for a comment on the whole row.
- Sorted (RV-16): `lib/commentsort.ts`; the switch (`SortSwitch.svelte`) sits at the top once there are any comments,
  sharing Review's remembered choice. By Type, an `h3.kind` heading starts each kind in the open list.
- Only the cards near the panel's view are drawn (AR-1b, `lib/cardwindow.md`), as in Review: a far card is an empty
  box in its slot (`[data-card]`), and `cardOf(id)` draws it before the scroll and the flash.
- The pre-screen's line (WL-2a, `PastLessons.svelte`, lib/pastlessons.svelte.md) sits under Resolved: made here, read
  when the tab opens and at each `looks`.
- `ready` false (the Editor hasn't read the comments yet): "Reading comments…" in place of "No open comments." (AP-75).
- A card whose words are typed over in the cell still being typed in (CM-2, lib/typingcell.md) stays in the open
  list, faded, with "Resolves when you leave this cell: old → new" (`leaving`), worked out from the cell's text when
  typing started and now, as the resolve will be.
