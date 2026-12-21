# `src/screens/DrawerLine.svelte`

The drawer's one line under the tracks (TL-2c, out of TimelineTracks.svelte): the picked row, hold or placeholder
with its length and how many clips sit on top, "Play from here", and "Change it in Full".

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/timeline.spec.ts`, `tests/e2e/inset.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Kiva's pick "In Full only" (2026-12-21): the drawer only follows along. Nothing here changes a clip; the panel,
  the lines for clips on top and every setting are in Full and Big preview.
- One height whether or not something is picked, so picking a tile never moves the drawer or the script above it.
- The buttons never wrap (`white-space: nowrap`): Feedback's picture of the page draws its words a hair wider on
  some computers (GitHub's runner), and "Change it in Full" came out on two lines there (feedback.spec, 2026-12-21).
- A clip on top picked in the drawer shows as "Clip on top · name" with only "Change it in Full" (TL-2d): no Play
  from here, no count.
