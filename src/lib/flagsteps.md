# `src/lib/flagsteps.svelte.ts`

Write's flags count and ‹ › (AP-9, mock-up 22), handed to the top bar (`screens/Header.svelte`), where they sit beside
Play (RM-1, Kiva's Go 2026-12-23, mock-up https://claude.ai/artifact/PDo4tLrwTJHXKvQCwPPBAX). They took a line of
their own above Write's table (about 70 px at 1280×800).

- **Used by:** `screens/Write.svelte` (fills it), `screens/FlagSteps.svelte` (draws it in the top bar, in Write). **Tests:**
  `tests/e2e/citations.spec.ts`, `tests/e2e/flags.spec.ts`.

## Rules and pitfalls

- Write empties it when it closes (`clearFlagSteps`), so another script's bar never shows the last one's count. The
  empty `step` is made in this file: an arrow made in Write kept the whole script screen in memory (memory.spec).
- The stepping stays Write's (`step`): it knows the rows, draws a far row first and scrolls to it.
