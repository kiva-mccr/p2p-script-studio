# `src/lib/roundprogress.ts`

How far through a review round the writer is (CM-1, issue #788, the user's pick A, mock-up
https://claude.ai/artifact/3BGUudCQHb5X2y1xLe73Kp): `roundProgress` counts the comments and suggestions made since
the last "Sent for review" and how many are resolved; `cheer` gives the line under the bar.

- **Used by:** `screens/Comments.svelte` (the bar at the top of Write's Comments). **Tests:**
  `tests/unit/roundprogress.test.ts`, `tests/e2e/comments.spec.ts`.

## Rules and pitfalls

- A round starts at the newest History entry "Sent for review" of the branch being worked in (the Editor's `roundFrom`,
  the same one Send back reads). No send yet, or no comment since: no bar.
- Held comments (On hold) and deleted ones don't count; a comment made before the send belongs to an earlier round.
- Compared as ISO strings (`when`), which sort as times do.
- The words of encouragement were kept by the user "for now" (2026-12-16): only at the start, halfway, one left and
  the end, so they never nag.
