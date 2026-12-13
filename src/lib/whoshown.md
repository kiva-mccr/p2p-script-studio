# whoshown.ts

Which rows name their speaker above the dialogue (UI-4, Kiva's go 2026-12-13): Write and Review ask it, so the two
show the same names. Write has no Speaker column since.

## Rules and pitfalls

- A name shows where a named speaker starts: after another speaker or the narrator, or on a section's first row.
- The narrator is never named, and a script with one voice (every row the same speaker, or all narrator) names no
  one: the user's rule, "when there is only one speaker it should not display".
- It hands back the rows themselves (a `Set`), so a screen asks `shown.has(block)`; work it out once per script
  change in a `$derived`, never per row.
