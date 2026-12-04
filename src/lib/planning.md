# `src/lib/planning.ts`

The planning panel's file (AP-24): reads and writes `plan.md` beside script.md, and combines two saves made at once.

- **Used by:** `screens/Planning.svelte`. **Tests:** `tests/unit/planning.test.ts`, `tests/e2e/planning.spec.ts`.

## Rules and pitfalls

- A script with no plan.md reads as '' (only NotFoundError; any other error is thrown, so a busy OneDrive isn't
  taken for an empty plan and written over).
- `planLines` and `flipTick` (Review's tick boxes, RV-26) know a tick box only as "- [ ] " or "- [x] " at a line's
  start, as `format.ts` writes it; `flipTick` changes nothing on any other line.
- `combinePlans` keeps yours and adds the lines they added; what they deleted stays. Nothing typed is lost.
- `placeIn` (AP-71) turns a double-click's shown words back into a place in plan.md: it walks the line letter by
  letter, skipping what isn't shown. Shown text that isn't in the source (an equation) runs it to the line's end.
