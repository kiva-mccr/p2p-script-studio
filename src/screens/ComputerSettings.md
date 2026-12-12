# `src/screens/ComputerSettings.svelte`

Settings › This computer (AP-76): what is this machine's alone. The folder on this computer (LF-1,
`LocalSettings.svelte`), Timeline: Videos kept in memory, in MB (PF-22, `lib/videokeep.svelte.ts`), and Speed sensors
(CR-7, `SensorSettings.svelte`).

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/localfolder.spec.ts`, `tests/e2e/videokeep.spec.ts`,
  `tests/e2e/sensors.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The memory box sets the cap on change, then shows the cap as kept (0 to `MEMORY_MAX`).
