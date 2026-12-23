# `src/lib/examplebar.svelte.ts`

Whether the example is open, and App's three things to do in it (Take the tour, Start over, Open your scripts
folder), shared from `App.svelte` to the "Example ▾" tag in the top bars (`screens/ExampleTag.svelte`, RM-1).

- **Used by:** `App.svelte`, `screens/ExampleTag.svelte`. **Tests:** `tests/e2e/example.spec.ts`.

## Rules and pitfalls

- RM-1 (Kiva's Go 2026-12-23): the example's blue strip (issue #203) took 52 px of every screen; it is now a tag
  beside the name in the script's top bar and the list's, which stay at the top of the window, so you still always
  see you're in the example and can take the tour again, start over or leave.
- `on` is false outside the example: App sets it back on leaving, so a real folder's bars show no tag.
- `inScript`: Take the tour is only offered with a script of the example open (the tour plays on its script).
