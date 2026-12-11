# `src/screens/MathField.svelte`

One equation in MathLive's field (MIT, pinned 0.111.4; EQ-1), with its symbol keyboard: `tex` in, `oninput` out,
`onleave` on Esc or Enter, `paint(hex)` to colour the selected part (or all of it).

- **Used by:** `EquationStrip.svelte`. **Tests:** `tests/e2e/equations.spec.ts`.

## Rules and pitfalls

- MathLive is imported only when a field is first shown (the visual helper on and the caret in an equation), never
  at start: its chunk is large. Both helpers off, `math-field` is never defined (equations.spec.ts holds it).
- Set the value only after `customElements.whenDefined('math-field')`: before that the element keeps nothing. Never
  set it while the field has the focus, or the caret jumps as the person types.
- Its fonts are KaTeX's (`fontsDirectory = null`, katex.min.css loaded with it) and it makes no sounds: nothing is
  fetched from another site, and the page's policy (lib/csp.ts) needed no change.
