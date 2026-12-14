# `src/screens/SensorSettings.svelte`

Settings > Help and debugging > Speed sensors (CR-7; its own section since ST-2, it was in This computer): a switch that turns the sensors built into the code on (`lib/sense.ts`), the count of
readings so far, Download (the table as `speed-sensors-<date>.csv`, through the browser's downloads) and Clear.

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/sensors.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The switch is for this page only: a reload turns the sensors off again, and nothing is saved (the user, 2026-12-09).
- "Watch the picture while it plays" (PB-17, lib/pictures.md) is a switch of its own (Kiva's pick, 2026-12-10: reading
  pixels costs a little). Its readings go in the same table, so it turns the first switch on, and goes off with it.
- Download and Clear show only when there are readings. Turning the switch off keeps the readings, so they can
  still be downloaded.
- The table holds names and numbers only (lib/sense.md): nothing here may add the script's words to it.
