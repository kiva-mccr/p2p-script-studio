# `src/screens/HoldPicture.svelte`

The working picture of the `row-hold` helper in Settings › Help and helpers (HP-4): three made-up rows that really move, by
the grip or by a held press. `on`: the grip is faint on every row and the ring says "Hold to move"; without, the grip
shows only under the pointer and the ring says nothing.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here touches a script: the rows are its own list, moved with `Carry` (lib/carry.ts) as Write's are.
- It has its own `Lift`, told by `hint` whether to say the words, so each picture shows its side whatever the switch says.
- Esc calls off a carry and must not close Settings (the library takes the key; settings.spec.ts checks it).
- A row has class `thing`, so a double-click on it never switches the helper (HelperSettings' `pick`).
- The rows are told apart by their words (the key), so two must never read the same.
- The made-up rows must not use the example script's words (see KeysPicture.md): they are about a river.
