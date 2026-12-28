# `src/screens/DriveLine.svelte`

The line over the script list while the drive is down, and once after it is back: how many edits were sent, or which
script has a place to pick (LF-2b, LF-2c; lib/drive.svelte.ts).

- **Used by:** `screens/List.svelte`. **Tests:** `tests/e2e/drivedown.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The mock-up's one time ("Up to date as of 4:52 PM") isn't said: each script was last kept at its own time.
- What the return did is said until the list is left.
- An edit is a row, a comment, a take, the plan or the video's page; a script made here counts its rows.
