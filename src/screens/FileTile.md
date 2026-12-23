# `src/screens/FileTile.svelte`

One file as a tile of the asset browser (AS-37; in Reuse a file since AS-1): its picture, its name and what uses
it. A video's picture skims under the pointer and shows its length, a sound shows its waveform
(`SoundWave.svelte`), anything else its kind in letters. What the pictures are comes from the screen's `TilePics`
(lib/tilepics.svelte.md).

- **Used by:** `screens/SharedFiles.svelte`, `screens/Assets.svelte`. **Tests:** `tests/e2e/shared.spec.ts`, `tests/e2e/assets.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The tile is the button (class `tile`): the screen decides what a click, a double-click and a key do, and gives its
  right-click list as `actsOf` (on the cell, so the See it big icon is inside it).
- `place` left out: no tick ring and no `aria-pressed` (browsing). `onSee` left out: no See it big icon.
- `children` is drawn in the cell after the tile, not in the button: a button can't hold another. The cell is
  `position: relative`, so the screen places what it draws there.
- A file's name is in `data-hide` (Feedback's Cover).
- A drawn page carries its kind in a corner (`kind`, Kiva's pick 2026-12-21); a file with no picture shows its kind's
  icon and name (`iconOf`, `kindName`); a text file its first lines as a little page (`sheet`), set at --text-xs and
  scaled to 60% (no type under 11px is set, rules.test.ts).
- `iconOf` (a file's kind as an icon) is exported from the module script: Write's timeline strip (TimelineFiles, TL-4)
  draws the same icons.
