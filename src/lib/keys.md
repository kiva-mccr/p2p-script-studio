# `src/lib/keys.ts`

The one keyboard (AR-6): every key heard on the page goes through here, from one window listener per phase (capture
and bubble). A part of the app adds a layer of keys while it is on screen, `$effect(() => keys.on({ Escape: … }))`,
and the newest layer hears a key first. A handler that returns `true` took the key: the layers under it never hear it,
so Esc closes only the window on top. Combos are read by tinykeys (MIT, `parseKeybinding`, `matchKeybindingPress`).
`keys.watch(see)` only sees every key (Undo's "carried on", the follow and drawer scroll keys, glide, the folder ask).

- **Used by:** `screens/Window.svelte`, `Editor.svelte`, `Write.svelte`, `Comments.svelte`, `ReviewComments.svelte`,
  `Review.svelte`, `Export.svelte`, `Teleprompter.svelte`, `Tour.svelte`, `EditClip.svelte`, `Feedback.svelte`,
  `Header.svelte`, `HelpMenu.svelte`, `PlayerBar.svelte`, `MathField.svelte`, `Presence.svelte`, `List.svelte`, `TimelineView.svelte`; `lib/undo.svelte.ts`,
  `followrow.ts`, `drawerpush.ts`, `glide.ts`, `localfolder.svelte.ts`. **Tests:** `tests/unit/keys.test.ts`,
  `tests/unit/rules.test.ts` (no key listener of its own on the window or the document), and the key specs.

## Rules and pitfalls

- Written keys: "Ctrl+s" stands for ⌘ too (two presses, as in lib/shortcuts); a key written with no modifier hears it
  with any (the screens' own `e.key === 'Escape'` did); "Space" matches the character too; "*" hears every key.
- Return `true` only when the key was acted on. Anything else (nothing, `false`, a promise from an async handler)
  passes it down, as every listener heard every key before AR-6.
- A menu or a card registers only while open (`if (open) return keys.on(…)`), so it is on top of the window or
  screen it opened over. The effect must read nothing but the open flag: a re-run moves the layer to the top.
- `within`: a screen kept alive while another tab shows (Write) gives its box, and is deaf while that box is hidden.
- A part that must have a key before the page's boxes (Edit clip, Feedback's picking) is a `capture` layer and stops
  the event's propagation itself; the boxes' own `onkeydown` (a text field's Esc, Write's row keys) stay theirs.
- Watchers of every kind of input at once (lib/quiet.ts, away.ts, sense.ts, tabplace.ts: "the person did something")
  keep their own listeners: they never act on a key.
