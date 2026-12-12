# `src/screens/Spin.svelte`

A small turning ring (AP-75): something is still being read or written. It takes the text's colour, or `--spin` for
its turning part (Loading sets it to the accent). `after` holds it back (ms), so a quick read never flickers.
It is hidden from screen readers: the words beside it, or a `title` on its wrapper, say what it means.

- **Used by:** `Loading.svelte`, `Header.svelte` (Assets while files are checked; Review and History while switching),
  `Planning.svelte` (the Comments count), `SharedFiles.svelte` (other scripts still being read), `ReviewComments.svelte`, `CommentCard.svelte`, `Take.svelte`.
- **Tests:** `tests/e2e/loading.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Inside a tab or button it must add nothing to the button's name: tests and screen readers find tabs by name
  ("History", exact).
- Every spinner in the app is this one; don't draw another.
