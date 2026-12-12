# `src/screens/Loading.svelte`

"Reading comments…" with a spinner (AP-75, mock-up "Loading signs", pick A): put where the content will appear,
in place of what would otherwise say something untrue meanwhile ("No open comments", a row with no take) or nothing
at all (a blank screen). `aria-live`, so screen readers hear it, but not `role="status"`: tests find the save state
with `getByRole('status')`, and a page of "Reading the take…" lines broke them under load. `big` centres it on an empty screen, `inline` puts it in a
line of text.

- **Used by:** `Editor.svelte` (opening the script), `Comments.svelte`, `ReviewComments.svelte`, `WriteRow.svelte`
  (the take), `Assets.svelte`, `History.svelte`, `List.svelte`, `Wiki.svelte`, `People.svelte`.
- **Tests:** `tests/e2e/loading.spec.ts` (reads held back by name with `window.hold`, writes with `window.holdWrites`).
- **Tour:** none.

## Rules and pitfalls

- It shows only after `after` ms (half a second): a fast folder looks as it always did. Tests wait for it with
  `toBeVisible`, which waits that long anyway.
- Show it only for the first read of something. The background checks re-read all the time; a spinner on each would
  flicker on a slow drive.
- The Editor's `<main>` is `aria-busy` until the comments and takes are read: a test that measures the page's height
  waits for it, since the take lines come and go (timeline.spec's push past the bottom).
- A read that fails must end the wait too (the Editor's `openFailed`, `.finally` on the files check), else it turns
  forever beside the error.
