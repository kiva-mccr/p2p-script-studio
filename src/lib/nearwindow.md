# `src/lib/nearwindow.svelte.ts`

The one window that keeps only what is near the view in the page (AR-1b: taken out of `rowwindow` so the comment
cards use the rows' own, not a copy). `NearWindow` knows a list of ids; one far from the view is drawn by its screen
as an empty box of the height it last had (`isFar`, `heightOf`; `drawing()` says some near ones still wait to be drawn), and `{@attach w.near}` on the thing and on its box
(or on one slot that holds either) lets it watch them. The speed-aware drawing (CR-10b) is here.

- **Used by:** `lib/rowwindow.svelte.ts` (the script's rows, with the page), `lib/cardwindow.svelte.ts` (comment
  cards, in their own scroll box). **Tests:** `tests/unit/nearwindow.test.ts` (which start as boxes),
  `tests/e2e/longscript.spec.ts`, `longreview.spec.ts`, `longcards.spec.ts`.

## Rules and pitfalls

- `pause(true)` while its screen is put aside (TS-1, lib/aside.md): elements out of the page all read as far, which
  would make every one a box of 0 px. What the observer says meanwhile is ignored; shown again, it reports what came
  near.

- A third long list uses this, never its own observer: give it the `data-` name carrying the id, how near, a guessed
  height, how many to draw first, and `inBox` when the list scrolls in a box of its own.
- `are(ids, from, fresh)` is for a list shown whole at once (the rows: `fresh` starts over, '' is something always
  drawn); `know(ids, from)` is for a list that fills and changes while shown (the cards): an id not seen before
  starts as a box unless among the first, one that left is forgotten. Both turn the window off at `from` or fewer.
- Code that needs a far thing's own elements calls `await draw(id)` first; it stays drawn until it has come near
  once (or 3 s), or the observer's first look, before the jump's scroll, would make it a box again.
- `held(el)` says a thing is in use and must not become a box (the default: the cursor inside, or an open window).
  What a thing keeps in itself (a box being typed in, something unfolded) is lost when it becomes a box, so a list
  whose things keep more passes its own.
- With `inBox` the view is the nearest box that scrolls above the first thing watched, found then; the observer and
  its scroll listener go when the last thing is unwatched, so the next screen finds its own box.
- Drawing: the observer only queues; a frame pump draws while the view moves under 2.5 px/ms, in view and ahead of
  the scroll first, within 6 ms a frame (`flushSync` each), and makes a thing a box only after 0.8 s far. A jump
  (more than a view in one scroll) counts as still.
