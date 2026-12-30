# Status: where the work stands

Read this before starting a step (CLAUDE.md points here). Keep it short: Now, Next, Waiting on the user. A finished
step is ticked in ROADMAP.md (search by its ID), not listed here. Rewritten short on 2026-12-13 (KP-20); the long
history is in git (`git log -- .claude/status.md`), cut again on 2026-12-28.

## Now
- Nothing half-built. Last landed (2026-12-30): KP-124, a right-click on a misspelled word is one menu (fixes and Paste together); before it SP-3, the spell check takes British and American spellings; before it WL-10, rules for the rules (what is kept or turned down improves how rules are written); before it WL-9, suggested rules reworded in the rulebook's tick list, and WL-8, an assistant's answer pasted as one block is read whole; before it WL-7, a lesson applies or doesn't, and why; before it KP-123, an on-hold comment's card lights its row, and WL-6, the team rulebook (Screen with an assistant's second tab), after
  research and experiments on how the assistant learns best. Before it, BX-24, three small examples, each with its part of the tour, and a
  lighter big example.
- The documentation was checked against the site and corrected on 2026-12-29, through PR 1005.
- Before that (2026-12-28): the pre-screen's lessons and assistant notes (WL-2e to WL-5) and working
  while the drive is down (LF-2). Everything done, with the user's picks and mock-ups: docs/roadmap-done.md.
- The code audit of 2026-12-28 (PRs 965 to 998) fixed ten bugs and logged KP-119 to KP-121 (KP-119 done 2026-12-29); the next one starts after
  its PR.

## Next
- Nothing agreed is waiting to be built: the user ranks what is open (below).
- UI style: UI-1 to UI-7 are done; the user fiddles with the design system artifact and each change lands in
  tokens.css (ROADMAP.md "A new UI style").

## Waiting on the user
- PP-1 to PP-11 (script, draft and storyboard research, 2026-12-23, ROADMAP.md): Kiva to rank; PP-1 to PP-4
  have mock-ups and cards in the thread "Research what makes the best script and storyboard tool".
- The work-PC check list: Part 1 (speed) read 2026-12-14 (KP-12; PB-23 not fixed there, KP-41, KP-42); Part 2's
  16 checks (KP-1) and edge://gpu on the work PC still to come. A real headphone unplug (PB-27) on the home PC.
- WK-1 (a wiki calculator's picture into the files): Take a picture and Replace tried in real Chrome or Edge
  (docs/known-gaps.md).
- AP-36: which pop-up opened away from where they looked (they don't remember; open until seen again).
- LF-2: a real outage of the network drive in Edge on Windows.
- GP-1 to GP-6 (holes in the roadmap, 2026-12-29, four with mock-ups): Kiva to rank; cards in the thread "Find and mock up roadmap gaps".
- Unranked, all in ROADMAP.md: KP-99 (Photoshop's half), KP-117, KP-118, KP-120, KP-121, WL-2b to WL-2d, SW-3, DR-4, BX-19, PL-2, SM-5,
  TA-1, PF-24 to PF-29, OR-1, OR-2, OR-4, OR-5.

## Standing notes
- New problems go in ROADMAP.md "Known problems" (KP-*), not only docs/known-gaps.md.
- README is short: a feature's line goes in docs/features.md (readme.test.ts). A new file in src/screens/ needs a
  `- **Tour:** none.` line or a `tourStep` card (tour.test.ts).
