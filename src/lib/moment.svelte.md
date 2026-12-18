# `src/lib/moment.svelte.ts`

A moment of the script shown again from far off (DR-2): `moments.at` is the Timeline on the page (`startOf` a row,
`show` a row and the seconds into it), null with none. A comment's file that is a frame of the preview has
"Show 0:12" through it.

- **Used by:** `lib/framedraw.svelte.ts` (sets it), `screens/Attached.svelte` (reads it). **Tests:**
  `tests/e2e/framedraw.spec.ts`.

## Rules and pitfalls

- Kept as given (`$state.raw` behind a getter and setter), never wrapped: the Timeline that goes clears it only if
  it is still its own, so Write's going after Review's came doesn't clear Review's.
- `startOf` reads the Timeline's layout when it is called, so a label made from it ("Show 0:12") follows the script.
