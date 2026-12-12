# `src/screens/PlaceLine.svelte`

A collage's pictures as a numbered line in the timeline panel, with a link between neighbours (AS-12, Kiva's pick A
on the mock-up https://claude.ai/artifact/Lf5eQmQPAMzJHcQxeWjFFj): + makes the second picture play after the first
in the same place of the collage, the chain gives each its own place again. A picture carried onto another (or moved
with ← and →) goes where that one is: the order they play in. Its own file so TimelinePanel.svelte doesn't grow.

- **Used by:** `screens/TimelinePanel.svelte` (only in Collage, with two pictures or more).
  **Tests:** `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It keeps nothing: `onLink` goes into the row's Timeline line (`same place <path>`, lib/timeline.md) and `onMove`
  into its Files and that line together (`movePicture`, lib/collage.ts; the panel's `setPlaces`).
- The line is the order and the links stay where they are: a picture moved along it takes the place (and the
  sharing) of the spot it lands on, so the places keep their sizes. Kiva saw exactly this on the mock-up.
- The carrying is Lift's (Lift.md), a Lift of its own as the timeline is outside Write's: each chip is the library's
  `Draggable` and a `Droppable` that takes one, with class `grip` so it lifts as soon as it moves. No bin: a chip let
  go outside the line goes back.
- The small pictures are Timeline's `picture` snippet; the file names are in the `aria-label` only (Feedback's Cover
  sees no text).
