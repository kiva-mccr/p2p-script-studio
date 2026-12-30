# `src/lib/menus.ts`

One small menu at a time (KP-124, Kiva 2026-12-30: the right-click menu opened under the spelling card and both stayed).

- **Used by:** `screens/ActMenu.svelte` (`closeMenus`), and every menu drawn by Bits UI's `DropdownMenu`: `ActMenu`,
  `SpellMenu`, `AddMenu`, `SpeakerList`, `CommonPicks` (`menuOpen`). **Tests:** `tests/e2e/menus.spec.ts` "KP-124",
  `tests/e2e/spell.spec.ts`.

## Rules and pitfalls

- Bits UI closes a menu on a left press outside it only (`isValidEvent` turns away `button > 0`), so a right-click left
  it open under the new one. A new `DropdownMenu` calls `menuOpen` from an `$effect` while it is open: that gives it Esc
  and this. `rules.test.ts` holds it.
- A close may be a promise: the spelling card hands its answer back a moment after it goes, and a second card opened
  before that was closed by the first one's answer.
