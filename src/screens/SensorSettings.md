# `src/screens/SensorSettings.svelte`

Settings > Speed sensors (CR-7): a switch that turns the sensors built into the code on (`lib/sense.ts`), the count of
readings so far, Download (the table as `speed-sensors-<date>.csv`, through the browser's downloads) and Clear.

- **Used by:** `screens/ComputerSettings.svelte`. **Tests:** `tests/e2e/sensors.spec.ts`.

## Rules and pitfalls

- The switch is for this page only: a reload turns the sensors off again, and nothing is saved (the user, 2026-12-09).
- Download and Clear show only when there are readings. Turning the switch off keeps the readings, so they can
  still be downloaded.
- The table holds names and numbers only (lib/sense.md): nothing here may add the script's words to it.
