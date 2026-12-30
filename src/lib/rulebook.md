# `src/lib/rulebook.ts`

The team rulebook (WL-6, Kiva's picks and Go 2026-12-29; research and mock-up
https://claude.ai/artifact/SmfXoo2dozSY6h3DBjJYAV, https://claude.ai/artifact/GbkkqwCUVqdKvhVRweGUJk): one wiki page of
rules, "Team rulebook", that an assistant the workplace approves keeps up to date from every comment that ended, in
every script. `gather` reads the folder, `bookPack` is the text a person copies, `readChanges` reads the answer back,
`applyChanges` writes the ticked ones to the page, and `addTaken` keeps which comments were taken in
(`.studio/rulebook/` of the picked folder, docs/studio-folder.md).

- **Used by:** `screens/AssistantBook.svelte`, `screens/BookChange.svelte`. **Tests:** `tests/unit/rulebook.test.ts`, `tests/unit/studiofolder.test.ts`
  (the file's bytes), `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Why a rulebook (the 12-29 experiment, made-up data, project folder assistant-learning/): with 3 bookmarks it caught
  25 of 25 planted slips, today's lessons 14; pasting every comment 23.5 at three times the length. Unchecked, the
  assistant made 4 rules of 19 from everyday chatter: that is why nothing is saved without a person's tick (Kiva's pick).
- What ended: comments resolved, suggestions accepted or rejected, not deleted, with the cell as it read when the
  comment was made (`line`, or the row's `cells`) and the replies. Never who commented or decided (Kiva's rule for
  copying), never files. An assistant's own notes aren't comments: only what was set aside goes along.
- Small edits, never a rewrite (ACE's "context collapse"): the instructions ask for NEW and CHANGE only, and nothing
  drops a rule; a person deletes one on the page by hand.
- A rule's code is from its words (lib/screenpages.md), so the counts `applyChanges` writes after it (`_(raised 3 ·
  set aside 1)_`) are taken off before the code is made (`COUNTS` there): a rule keeps its code from one update to
  the next, and the notes that went by it can be counted. The counts are the assistant's notes decided on that name
  the rule by its words (`countsOf`): a rule reworded starts again from none.
- A CHANGE is read only for a rule copied (the codes at Copy), and the answer's C numbers only for comments copied: the
  window keeps both per picked folder while the page is open. A change whose rule is no longer on the page (edited
  meanwhile) is added as a new rule, never lost.
- An answer in one block is read as if each NEW and CHANGE had its own line (WL-8, `entries` in lib/assist.md).
- At most `MOST` comments go in one copy, oldest first; the rest wait for the next update. Only the ones copied are
  marked taken in.
- `EXCEPTIONS` are "Not when"s to pick in the tick list (WL-9, Kiva's ask 2026-12-30), five of ours; `exceptionsOf`
  adds the ones the rules copied already have. A rule under another, or with two, gives the last one's words.
- Every list item of the page is a rule it can change, indented ones too, in place (WL-10). The assistant sees a rule
  with the line it sits under ("Never: …"): those words are taken off its answer, and a new rule never goes under such
  a line, where it would mean the opposite, but under "More rules". Lines indented under an item ("Not when: …") are
  part of it, as `rulesOf` reads them.
- `updatePage` stops when the page's file is there but can't be read, also when the wiki's list left it out: it was
  written over as if new.
- A row's words are only its dialogue and on-screen text: never the speaker's name or the files, and a comment on
  the files column copies no words of the row (fresh-eyes review, 2026-12-29).
- `bare` strips only a pair of marks that wraps the whole field: `Never write "basically"` keeps both quote marks.
- `applyChanges` takes each item's code from the whole page's `rulesOf` (a lead-in line ending in ":" is part of the
  rule, and unindented lines go on from an item), matched by the item's own words: a code worked out from the item
  alone would miss its CHANGE and duplicate the rule.
- WL-7: a lesson or note said to apply or not, with why, is a review of the update like a comment that ended
  (`judgedIn`), so it has a C number a CHANGE can name (its "not when" would not be read without one), is taken in
  once, and lets an update be copied when no comment ended. One without a reason only counts. The page's own counts
  stay "raised · set aside"; how often a rule was said to apply goes in the copy only.
- WL-10: each update's file also keeps what was done with every suggestion (`picks`: kept, reworded, or left unticked,
  which is turned down, Kiva's pick), as the assistant worded it; a file with `learnt` names the files the rules for the
  rules learnt from. `takenIn` reads both at once. A `picks` that can't be read never hides the file's comments.
- `bookPack`'s part on how to write a rule comes from lib/ruleguide.ts; the answer's form stays here.
