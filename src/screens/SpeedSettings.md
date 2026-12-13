# `src/screens/SpeedSettings.svelte`

Settings › Speaking speed (ST-1; General's Read time until then, AP-12, board 21): the words a minute the read time
is worked out at, with − and + (10 at a time), and "Use N", the takes' speed, when the script has takes and N isn't
the speed already.

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/readtime.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The speed box sets the speed on change (leaving the box or Enter), then shows the speed as kept (60 to 400).
- The box is labelled "Words a minute": the section's own heading already says Speaking speed.
