# `src/lib/undo.svelte.ts`

The one Undo toast (UX-1, board 72). An action calls `offer({ what, back })`; the toast shows `what` with Undo (or
`label`, after the broom when `icon` is 'broom', AS-3) for 5 seconds (UX-16; 10 before), or until the person carries on (`carryOn`: a key or a click anywhere but
the toast), and a newer offer replaces it. Write's deletes, pastes and section changes, a take deleted or
recorded again, a file removed from a row, and Restore in History all go through it, and so does the People window:
there is one, `undo` (made once; `undo.test.ts` holds it). Its words and button are `screens/UndoMessage.svelte`.

- **Used by:** `screens/Editor.svelte` (the toast is `screens/Toasts.svelte`), `screens/Write.svelte`, `screens/WriteRow.svelte`,
  `screens/People.svelte`. **Tests:** `tests/unit/undo.test.ts`, the Undo tests in `tests/e2e/editor.spec.ts`.

## Rules and pitfalls

- `back` must put things back by itself (blocks, a take's files, a person's file): the toast doesn't know what changed.
  A take's sound is read into memory before it is deleted or replaced (`voice.hold`), so Undo writes the same bytes.
- `take` clears the toast before running `back`, so a second click can't run it twice. A `back` that fails is
  reported by the caller (the Editor shows the message).
- A screen that offers Undo calls `$effect(() => undo.listen())`: `carryOn` watches keys (lib/keys.ts, capture) and clicks while
  it is open, and the offer cleared when it closes. `carryOn` runs in the capture phase, so a step that offers a new Undo runs
  after it and its toast stays. The toast needs `data-undo`, or clicking Undo would close it first. Tab and lone
  modifiers don't count (keyboard users reach Undo with Tab).
- Clicks are caught on `click`, not `pointerdown`: the People window is centred, so the toast going on pointerdown
  moved Done out from under the pointer and the click was lost.
- e2e tests set `undo-for` to 30 s (playwright.config.ts) so a slow save can't hide the toast before a test clicks
  Undo; the 5 s test in editor.spec removes it.
- Ctrl+Z in Write is `lib/steps.ts`, not this toast; undoing a step there clears the toast. An offer with `again` (a
  take) is also a Ctrl+Z step: the Editor's `offer` pushes it and its button undoes it through the steps.
- Deletes in a row (Write's deletes, pastes, section changes, Replace all) are undone one after another from the toast
  (the user, 2026-12-04; before, only the newest could be): the Editor keeps each delete with its Ctrl+Z step as a
  mark (`Steps.top`), Undo takes that step back through the steps and offers the one before it, but only while each is
  the next step back. If anything else was done between, Undo takes that one step back where it is and the run ends.
  That run is `lib/deletes.ts` (CU-2).
- Comment cards keep their own Undo on the card (RV-7, RV-19, the user's earlier boards); they don't use this.
