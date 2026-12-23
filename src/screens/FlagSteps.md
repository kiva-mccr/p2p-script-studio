# `src/screens/FlagSteps.svelte`

Write's "2 flagged ‹ ›" (AP-9, mock-up 22) in the top bar, beside Play (RM-1, Kiva's Go 2026-12-23, mock-up
https://claude.ai/artifact/PDo4tLrwTJHXKvQCwPPBAX). It was a line of its own above Write's table.

- **Used by:** `screens/Header.svelte` (in Write only). **Tests:** `tests/e2e/flags.spec.ts`, `citations.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The count, the flag stepped to and the stepping are Write's (`lib/flagsteps.svelte.ts`): Write draws a far row
  before scrolling to it. Tests find it as the group "Flags"; keep the name.
