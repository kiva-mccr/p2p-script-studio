# `src/screens/TimelineSettings.svelte`

Settings › Timeline (ST-1; in This computer until then): Videos kept in memory, in MB (PF-22,
`lib/videokeep.svelte.ts`).

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/videokeep.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The memory box sets the cap on change, then shows the cap as kept (0 to `MEMORY_MAX`).
