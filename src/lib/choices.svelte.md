# `src/lib/choices.svelte.ts`

A remembered choice that can change under its reader (AR-8b): `choices.get(key)` is `recall` that Svelte follows, and
`choices.set(key, value)` is `keep` that tells every reader. The Settings window writes other screens' choices through
it, and the screens that can be open behind the window read theirs through it, so both stay in step.

- **Used by:** `screens/ScreenChoices.svelte` (Settings), `screens/Review.svelte`, `screens/List.svelte`,
  `screens/Assets.svelte`, `lib/visitmarks.svelte.ts`, `screens/Editor.svelte` (the side panels).
  **Tests:** `tests/unit/choices.test.ts`, `tests/e2e/settingslist.spec.ts`.

## Rules and pitfalls

- A key is kept in the browser exactly as before (`remember.ts`), so a choice saved by an older copy still reads.
- A screen that cannot be open behind Settings (the export screen, the teleprompter) may keep reading with `recall`
  when it is made. One that can (Review, the script list, Files, the side panels) reads with `choices.get` in a
  `$derived`, never a copy in `$state`, or the window's change would not show until the screen is made again.
- `keep` alone does not tell readers: a key read through `choices.get` is written through `choices.set`.
