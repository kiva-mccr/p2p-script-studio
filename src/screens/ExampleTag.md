# `src/screens/ExampleTag.svelte`

"Example ▾" (or "Big example ▾") beside the name in the top bar while the example is open (RM-1, Kiva's Go
2026-12-23, mock-up https://claude.ai/artifact/PDo4tLrwTJHXKvQCwPPBAX). Its menu says what the old blue strip said
("Try anything: your changes stay in this browser and are never shared.") and holds its three buttons: Take the tour
(with a script open), Start over and Open your scripts folder.

- **Used by:** `screens/Header.svelte` (a script's bar), `screens/List.svelte`. **Tests:** `tests/e2e/example.spec.ts`,
  `tests/e2e/welcome.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- What it does is App's (`lib/examplebar.svelte.ts`): the tag only calls back, so Start over's swap and Undo stay
  in one place.
- The strip it replaces took 52 px of every screen at 1280×800 (site crawl 2026-12-23, KP-117).
- Closes on a press outside it, on Esc (focus back on the tag), and when an item is chosen.
