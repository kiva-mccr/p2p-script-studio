# `src/lib/lazy.ts`

A window or screen's own file, fetched the first time it is opened (IM-1), shared by every later use. If the fetch
fails (a dropped connection, or a deploy that renamed the file), `failed` runs, so the opener clears its flag and
shows a notice, and the failed fetch is forgotten, so opening it again tries again.

- **Used by:** `screens/Editor.svelte` (Review, History, Export, Print, Storyboard, Teleprompter, Credits, Tour, Wiki,
  Plugins), `screens/List.svelte` (Settings, the Files window: PF-23). **Tests:** `tests/unit/lazy.test.ts`.

## Rules and pitfalls

- Each `{#await}` of a lazy screen has a `{:catch}` (empty: the notice comes from `failed`). Without one, a failed fetch
  left its flag set: `busy` stayed true (Space and Esc lost to the player) and Print or Storyboard could not be tried
  again (found by the 2026-12-17 code audit).
- `failed` runs inside a promise, not while the page is drawn, so it may set state.
- A failed `import()` may be kept by the browser for that address until the page loads again (the HTML module map;
  seen in CI, not locally, PF-23): asking again is right, but a second try can fail the same way without a fetch.
