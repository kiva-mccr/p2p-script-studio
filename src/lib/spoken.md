# `src/lib/spoken.ts`

Words lit as they're spoken (AU-14, mock-up agreed by the user, option B): `spokenTimes` (when each dialogue word the
model heard is said, from the take's `words`), `spokenAt` (the word at a moment), `wordRange` (that word in the drawn
cell), `SpokenMark` (lights it every frame while the player plays, as the `spoken` highlight) and `timingNote` (the line
under a take).

- **Used by:** `screens/Write.svelte` and `screens/Review.svelte` (`SpokenMark`, and `timingNote` with
  `screens/WriteRow.svelte`). **Tests:** `tests/unit/spoken.test.ts`, `tests/e2e/spoken.spec.ts`.

## Rules and pitfalls

- Never lit by an estimate (the user: "Do not light by estimate"): a take not heard, a word the model didn't hear
  (`matchHeard` null), and the pauses between words light nothing. Not `heardWords`, which spreads unheard words by
  letters for the cuts.
- The hearing is done ahead (the Editor's `toHear`, every take in Write), so Play only reads saved times: no model
  runs while playing.
- Looked at every animation frame from `player.now` (the sound's own clock), not the player's 100 ms `elapsed`.
- The word in the cell is found by its letters and how often it came before (`plain`), so formatting marks and links
  between don't shift it; only its letters and digits are lit, not the comma after.
- A citation's mark (`<sup class="cite">`) sits against its word with no space, so its text is left out of the walk;
  read in, "factory¹" was "factory1" and the cited word was never lit.
- The highlight has `priority` 1, over a comment's yellow. A row being typed in hides its drawn text, so nothing shows
  there while typing.
- A re-drawn cell (typing elsewhere, `{@html}` again) leaves the old range out of the page: `#range.isConnected` is
  checked each frame and the word marked again.
