# `src/screens/SpellSettings.svelte`

Settings › This computer › Spelling (SP-1): which English the spell check reads (British, American, Australian,
Canadian). British unless set. Kept in the browser with `keep` (`spelling` in lib/localsettings.ts).

- **Used by:** `screens/ComputerSettings.svelte`. **Tests:** `tests/e2e/spell.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The worker makes Harper again for a new dialect on the next check; nothing else needs telling.
