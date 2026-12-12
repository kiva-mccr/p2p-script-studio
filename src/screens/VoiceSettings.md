# `src/screens/VoiceSettings.svelte`

Settings › Voice-over (AP-76): the Microphone drop-down (AU-3, `lib/mic.ts`; our own list since AU-5, board 33, so
"(default)" sits on the right of the computer's default mic), the three clean-up switches (AU-4, board 31,
`lib/cleanup.svelte.ts`), and in the sealed app Speech models (`SealedModels.svelte`).

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`, `tests/e2e/cleanup.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The picked mic stays in the drop-down while it is unplugged, marked "(unplugged)", so it still shows as picked.
- The Microphone list is a button (role combobox) and a listbox: its keys are on the button, like a browser's
  drop-down. Esc there closes only the list (it marks the key handled, and the window's Esc skips handled keys).
