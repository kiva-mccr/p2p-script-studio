# `src/screens/SensorSettings.svelte`

Settings > Speed sensors (CR-7): a switch that turns the sensors built into the code on (`lib/sense.ts`), the count of
readings so far, Download (the table as `speed-sensors-<date>.csv`, through the browser's downloads) and Clear.

- **Used by:** `screens/ComputerSettings.svelte`. **Tests:** `tests/e2e/sensors.spec.ts`.

## Rules and pitfalls

- The switch keeps the sensors on after a reload (`sensors.on(true)`), in this browser only, until turned off.
- Download and Clear show only when there are readings. Turning the switch off keeps the readings, so they can
  still be downloaded.
- The table holds names and numbers only (lib/sense.md): nothing here may add the script's words to it.
