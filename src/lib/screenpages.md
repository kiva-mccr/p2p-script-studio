# `src/lib/screenpages.ts`

Wiki pages to screen against (WL-2g, Kiva's picks and Go 2026-12-28, mock-up
https://claude.ai/artifact/P65Y8Uz8v1mZGrvrRRuFBC): `rulesOf` reads a page (a style guide, wording rules) as rules for
the text copied to an assistant, and `readPicked` / `pickPage` keep which pages those are for everyone in the picked
folder (`.studio/screenpages/`, docs/studio-folder.md).

- **Used by:** `screens/Assistant.svelte`, `lib/assist.ts` (the types). **Tests:** `tests/unit/screenpages.test.ts`,
  `tests/unit/studiofolder.test.ts` (the file's bytes), `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Each list item is a lesson without a comment (Kiva, 2026-12-28: "these could be treated as lessons just without the
  relevant comment"), with a code of its own like any lesson's, so a note names the rule and not just the page: Kiva's own wording
  rules are one long flat list (2026-12-28). A page with no list goes along as words, and its notes name no rule.
- An item under another, or under a line ending in a colon ("Never say:"), is copied and shown with that line's words;
  alone, a banned word read like a wanted one (found in review).
- `flat` takes off marks only in pairs: `plain` took every `$` and `*`, and a rule about the sign lost it.
- `pickPage` fails while the newest file can't be read whole, or a change made meanwhile would wipe everyone's picks.
- A page whose file name has a `#` (made outside the app) opens the page named before it, as a citation does.
- A code is made from the rule's words, not its place: an answer pasted after rules were added or moved still names the
  right one. A rule reworded in between isn't found, and its note shows as the screening editor's.
- The picks are the folder's, not a script's: `root`, never `dir`. A change goes on top of the newest file, and its time
  is always later than that file's, whatever this computer's clock says.
- A page renamed or deleted stays in the picks under its old path: the window shows it as not found, to take off.
- The team rulebook's counts after a rule (WL-6, lib/rulebook.md) are left out of its words and its code, so the code
  stays the same when the counts change.
- Real wording rules never go in this repo's tests or docs: made-up ones only.
