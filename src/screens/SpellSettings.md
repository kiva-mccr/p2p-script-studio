# `src/screens/SpellSettings.svelte`

Settings › This computer › Spelling (SP-1): which English the spell check reads (British and American,
or one of British, American, Australian, Canadian). Both unless set (SP-3; Kiva, 2026-12-30). Kept in the browser with `keep` (`spelling` in lib/localsettings.ts).

- **Used by:** `screens/ComputerSettings.svelte`. **Tests:** `tests/e2e/spell.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The worker makes Harper again for a new dialect on the next check; nothing else needs telling.
