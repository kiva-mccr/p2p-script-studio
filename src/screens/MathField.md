# `src/screens/MathField.svelte`

One equation in MathLive's field (MIT, pinned 0.111.4; EQ-1), with its symbol keyboard: `tex` in, `oninput` out,
`onleave` on Esc or Enter, `paint(hex)` to colour the selected part (or all of it).

- **Used by:** `EquationStrip.svelte`. **Tests:** `tests/e2e/equations.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- MathLive is imported only when a field is first shown (the visual helper on and the caret in an equation), never
  at start: its chunk is large. Both helpers off, `math-field` is never defined (equations.spec.ts holds it).
- Set the value only after `customElements.whenDefined('math-field')`: before that the element keeps nothing. Never
  set it while the field has the focus, or the caret jumps as the person types.
- Ctrl+Z in the field is MathLive's own: Write's `stepKey` leaves a `math-field` alone, as it does other boxes, or
  Write's undo changed the text under a field that doesn't take changes while focused.
- It can fail to load (a new deploy's chunk names, the network): it says so in the strip and tries again next time.
- `data-hide` on the field: its contents are in a shadow root Feedback's Cover can't look into.
- Its fonts are KaTeX's (`fontsDirectory = null`, katex.min.css loaded with it) and it makes no sounds: nothing is
  fetched from another site, and the page's policy (lib/csp.ts) needed no change.
- MathLive's ☰ menu lays a see-through cover over the whole page (`[part=menu-toggle] > [role=presentation]`, in
  the field's shadow root) and closes when it is clicked. A press on the cover over the field or ☰ itself didn't
  close it, and MathLive shut the menu on Esc itself, then the Esc reached our `keydown` and left the equation. `shut`
  (pointerdown, capture) and an Esc capture layer of `lib/keys` click the cover instead: the menu closes, the
  equation stays open.
- MathLive's symbol keyboard pads `body` by its height but doesn't scroll: on `geometrychange` the nearest scrolling
  box (or the page) scrolls so the field sits `KEYS_GAP` above it.
