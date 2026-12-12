# `src/screens/ColourPicker.svelte`

The colour picker behind Any colour in Settings › You (ME-1): svelte-awesome-color-picker 4 (MIT, made for Svelte 5),
picked by the user from three shown working (2026-12-12; Zag's and Pickr were the others). Shown in the page, no
see-through slider, the colour typed as hex only.

- **Used by:** `screens/YouSettings.svelte` (a dynamic import, the only one). **Tests:** `tests/e2e/you.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The library is imported only here, and this file only through `import()`: it and its two helpers (colord,
  svelte-awesome-slider) stay out of the site's first file.
- `onPick` is told on every move; keeping the colour is YouSettings' job (once the hand lets go).
- Its look comes from its `--cp-…` variables, set here from tokens.css.
