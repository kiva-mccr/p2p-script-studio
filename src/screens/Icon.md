# `src/screens/Icon.svelte`

Every icon in the app (UI-7, Kiva's pick, 2026-12-14: Lucide, typed characters swapped too, filled when on;
mock-up https://claude.ai/artifact/JdxP529yw7u3EMFGRgzGia). `<Icon of={IcFlag} on />`, the icon imported one at a
time as `import IcFlag from '@lucide/svelte/icons/flag'`, so only the icons used are shipped.

- **Props:** `of` (the Lucide icon), `size` (default `1em`, so an icon takes its button's font size, as the typed
  character before it did), `on` (filled in: a set flag, Play), `label` (only for an icon that says something no
  text beside it says; otherwise it is hidden from screen readers and the button's `aria-label` speaks).
- **Tour:** none.

## Rules and pitfalls
- One line weight for all: `strokeWidth` 2.5 on the 24 grid (Kiva's pick of four drawn on the real screens,
  2026-12-14: 1.75 felt too thin), set once by `setLucideProps` in App.svelte, never by a screen. Never a second weight, never a hand-drawn `<svg>` icon
  or a typed character (× − + ▶ ↓ ⠿ ✓ ▾ ⋯ ‹ ›) standing in for one: `rules.test.ts` fails both. Pictures that are
  not icons (History's timeline, a waveform, the Settings pictures) are drawn as before.
- Import each icon from `@lucide/svelte/icons/<name>` with an `Ic` name (`IcX`, `IcPlay`): the package's index
  compiles all 1,600 icons in dev, and the prefix keeps them apart from the app's own names.
- `on` fills the icon's own outline with `currentColor`: right for shapes that close (flag, play, circle), wrong for
  open ones (an arrow); use it only for on states.
