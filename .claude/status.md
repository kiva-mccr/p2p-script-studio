# Status: where the work stands

Read this before starting a step (CLAUDE.md points here). Keep it short: Now, Next, Waiting on the user. A finished
step is ticked in ROADMAP.md (search by its ID), not listed here. Rewritten short on 2026-12-13 (KP-20); the long
history is in git (`git log -- .claude/status.md`).

## Now
- Filed bugs (the user's go, 2026-12-13): NV-1 (typing lost just before the new version's Reload), then KP-30 (one
  `readVersion` that mends repeated row ids), KP-27 (a double Stop leaves recording stuck), then KP-24, KP-28, KP-16.
  Each in ROADMAP.md "Known problems"; at most two building at once.
- AS-16 (the asset browser up to modern editors, the user's go 2026-12-13): four steps, one PR each. AS-16a (kind
  chips, forgiving Find) is done; AS-16b, c, d next, in that order.

## Next
- Simpler code: SM-1, SM-2 and SM-4 are done, SM-5 was looked at and left; SM-3 and SM-6 wait to be ranked.
- UI style: UI-1 to UI-5 are done; the user fiddles with the design system artifact and each change lands in
  tokens.css (ROADMAP.md "A new UI style").

## Waiting on the user
- The work-PC check list (KP-1, KP-12, PB-23's reading) and a real headphone unplug (PB-27) on the home PC.
- AP-36: which pop-up opened away from where they looked (they don't remember; open until seen again).
- Unranked ideas: IM-1 to IM-6, FT-1, ME-2, PL-2, SM-3, SM-6.

## Standing notes
- New problems go in ROADMAP.md "Known problems" (KP-*), not only docs/known-gaps.md.
- README is short: a feature's line goes in docs/features.md (readme.test.ts). A new file in src/screens/ needs a
  `- **Tour:** none.` line or a `tourStep` card (tour.test.ts).
