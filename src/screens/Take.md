# `src/screens/Take.svelte`

A row's voice-over take under its dialogue (AU-1): ▶ and its cropped length, the bar, Outdated, words a minute, who
and when. Write passes `onCurrent` (× on Outdated, AU-8) and `onDrop` (× to delete); Review leaves them out and only
listens (AU-9).

- **Used by:** `WriteRow.svelte`, `Review.svelte`. **Tests:** `tests/e2e/voice.spec.ts`, `play.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `about` joins words a minute, "from <file>" for a take made from a sound file (#228) and who and when, with " · ".
- Tests find it by its classes (`.take .about`, `.old`): keep them.
- The delete × shows on hover of the row (`:global(.row:hover)`), so the parent's row must have the class `row`.
- `note` (AU-14, `lib/spoken.ts` `timingNote`): on its words. "Words timed from the take" (help text) is in ▶'s
  tooltip since RM-1 (Kiva's Go 2026-12-23: a line of its own made every row taller); "Timing the words…" with a
  spinner, or why they aren't lit, is a line under the take. Nothing while a take waits its turn.
- `at` (0 to 1) is the parent's: the script's player's place when it is on that row, else 0.
