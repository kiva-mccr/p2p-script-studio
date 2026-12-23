# `src/screens/TimelineLayout.svelte`

The switch in the timeline's bar, left of View (TL-1, Kiva's picks 2026-12-17, clickable mock-up
https://claude.ai/artifact/LaafX1oyu6isKRwTodusBd): Drawer · Full · Storyboard (BD-2, Kiva's pick 2026-12-18: Storyboard a choice, not a button of its own; TL-3, Kiva's Go 2026-12-22: Big preview is no longer a choice but Full's preview grown by its ⤢), one click to any, the one in use
pressed. `Layout` and `LAYOUTS` (the switch's and the ` key's order) live in lib/shownas.svelte.ts (a lib never imports a screen); the layouts themselves are styled in
`Timeline.svelte` (the section filling the window; the state and keys are lib/shownas.svelte.ts) and `TimelineTracks.svelte` (where the docked preview sits).

- **Used by:** `screens/Timeline.svelte`, open with something on it, in Write and Review. **Tests:**
  `tests/e2e/timelinelayout.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Plain buttons with `aria-pressed`, as KindChips: Bits UI is fetched only when a menu first opens.
- Its `title` names the ` key and Esc: a new key for the layouts goes there too.
