# `src/screens/SwapZones.svelte`

Drag between (AS-31b, Kiva 2026-12-16, her picks on https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB: Use as and
drag): while a clip is carried, its row's block shows one zone per way it can become (its own place, joined to a
place, a clip on top, the whole place on top), the same list as its Use as menu.

- **Used by:** `screens/TimelineTracks.svelte`. **Tests:** `tests/e2e/swap.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It changes nothing itself: a dropped picture calls `onDrop(i)`; a strip's release is found by the stack
  (`data-swap-zone` under the pointer, `elementsFromPoint`, as the carried strip covers it), which calls the same swap.
- A swap only happens in the clip's own row: the zones show on that row's block alone.
- The zones' words are the ways' (places by number, never a file name), so Feedback's pictures need no `data-hide`.
