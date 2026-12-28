# `src/lib/wordings.ts`

The selected words as each saved version wrote them (`wordings`), for Pick from before (CM-8, issue #787).

- **Used by:** `screens/SuggestPast.svelte`. **Tests:** `tests/unit/wordings.test.ts`.

## Rules and pitfalls

- A wording counts only where the text before and after the selected words is today's, so a version that changed
  other words of the cell isn't offered (picking it would put in more than the selected words held).
- Versions are read with `parseVersion` (rules/script-format.md); the same text saved again is read once.
- The warnings that a suggestion or comment may undo an earlier one (CM-8's note, CM-10) were taken out on 2026-12-28
  (CM-13, the user: "Let's remove it but leave the see past wordings"): don't bring them back without asking.
