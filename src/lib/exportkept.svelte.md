# `src/lib/exportkept.svelte.ts`

The export screen's remembered settings (EX-9, AR-3): `kept(key, defaults)` gives a format's settings as `$state`,
read from this browser and saved again whenever one changes; `creditsSwitch()` is the one Credits switch that Print,
Fountain and Final Draft share.

- **Used by:** the export screen's formats (`screens/Export*.svelte`) and `lib/exportsession.svelte.ts`.
  **Tests:** `tests/e2e/export.spec.ts` (settings come back after a reload).

## Rules and pitfalls

- Call it in a component's setup or a class made there: it starts an `$effect`.
- Saved settings are merged over the defaults, so a setting added later gets its default; text that isn't JSON gives
  the defaults.
- The keys are the ones the exports always used (`export-fountain`, `export-fdx`, `export-voice`, `export-edit`,
  `export-video`, `export-subtitles`, `export-credits`): renaming one forgets everyone's settings.
- Print keeps its own older keys (`print-notes`, `print-lines`, …) in `ExportPrint.svelte`.
