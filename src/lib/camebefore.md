# `src/lib/camebefore.ts`

"What came before" (CM-14, the user: "We are showing them what came before and how, it's essentially an analyzed version
of that nodes specific words or total changes"; mock-up https://claude.ai/artifact/RU8wejXWW8cLf7JrQ79Mby): how a row, or
the words selected in it, came to read as they do (`cameBefore`), and that in numbers (`tally`). Counted from
History's versions and the comments; nothing is written.

- **Used by:** `screens/CameBefore.svelte`. **Tests:** `tests/unit/camebefore.test.ts`.

## Rules and pitfalls

- The words are followed back version by version with the `diff` package (`spanBefore`), so changes to the rest of the
  line don't lose them. A change that reaches past the words is shown whole, and from there on back nothing can be
  picked (`pick` null): putting it back would change more than the selected words.
- Words that came in later than their row end there: that step is `first`, not a change.
- A change was made between two saves (`since` to the version's own time), up to 5 minutes or much more apart. A comment or
  suggestion led to it only if it was settled, was on those words, and fits that time (`led`). An open comment or a
  rejected suggestion never does.
- Say only what is known: a change saved while the script was in review with no cause found has no `how` (it wasn't typed
  in Write), and a branch's or a restarted History's first version names nobody (its rows are older).
- Images & files has no words to follow: only the whole row.
- Versions are read with `parseVersion` (rules/script-format.md); the same text saved again is read once.
- Neutral on purpose: the warnings that a suggestion or comment may undo an earlier one (CM-8's note, CM-10) were taken
  out on 2026-12-28 (CM-13, the user): don't bring them back without asking.
