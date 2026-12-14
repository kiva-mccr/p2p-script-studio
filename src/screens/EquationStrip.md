# `src/screens/EquationStrip.svelte`

The strip under a Write cell while it is typed in (EQ-1, mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1).
With the caret in an equation: MathLive's field ("Type equations visually" on, `MathField.svelte`) or a live preview
of its code (off), and four colour dots (colour a term). Elsewhere: ∑ Equation, an empty equation (its samples
menu went on 2026-12-14, the user's pick: MathLive's ☰ menu has Insert).

- **Used by:** `TextField.svelte` (when given `equations`). **Tests:** `tests/e2e/equations.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- All its buttons, the colour dots too in visual mode, keep the text box's focus and selection (`mousedown` prevented), as the formatting toolbar's do: the
  code mode's colour wraps the selected code, and a sample goes where the caret was.
- The strip floats under the cell (`.pop.under`, as the citation card); the citation card wins when both would show.
  ∑ Equation alone sits just above the cell's right end instead (`.pop.over`): under the cell it covered
  "▸ Before you started" (started.spec.ts on PR 633).
- The preview draws through `drawTex`, so a broken equation shows its reason while it is typed.
