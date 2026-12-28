# `src/lib/leaving.ts`

`closing(work)` and `closed()`: what a script screen still writes as it closes (the Editor's `leave()` and its "… was
here" file), so the example's Start over and Undo (`App.svelte`) can wait for it before swapping the folder.

`saver(save)` and `saved()`: each open script's way to save what is waiting (lib/session.svelte.ts registers it from the
start of opening, NV-1), so "New version" Reload (KP-11) saves before the page goes. Its `busy` says when the screen can't be closed (`inUse()`,
asked by lib/driveswap.ts before it does), and `during(work)` counts files being copied in (`copyingIn()`).

- **Used by:** `screens/Editor.svelte`, `lib/session.svelte.ts`, `App.svelte`. **Tests:** `tests/e2e/example.spec.ts` (Start over, with Undo), `tests/e2e/newversion.spec.ts` (Reload saves first).

## Rules and pitfalls

- Folder handles name a path: a closed screen's late write lands in whatever folder now has that name. Before Start
  over or Undo the App first closes the screens (`swapping`), then awaits `closed()`, then swaps; otherwise the
  closing Editor saved its text (and a "folded" note) into the copy Undo had just put back, and the edit was lost.
- A failed write is swallowed here; the Editor reports its own problems.
