# `src/screens/GeneralSettings.svelte`

Settings › General (AP-76). Screen: Hide help text (AP-43, board 64, `lib/helptext.ts`). Read time (AP-12, board 21):
the speaking speed with − and + (10 at a time), and "Use N", the takes' speed, when the script has takes and N isn't
the speed already.

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/helptext.spec.ts`, `tests/e2e/readtime.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The line under Hide help text is never marked `help`, so it can be found again; the other hints are.
- The speed box sets the speed on change (leaving the box or Enter), then shows the speed as kept (60 to 400).
