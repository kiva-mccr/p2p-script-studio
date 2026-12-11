# `src/lib/equations.ts`

Equations beyond drawing them (EQ-1, mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1): `loadKatex` (KaTeX,
its stylesheet and mhchem's `\ce` and `\pu`, loaded once), `drawTex` (draws one, or marks a broken one), `reason` (why
KaTeX can't read one, in plain words), `equations`/`equationAt` (where a field's equations are, which one the caret is
in), `SAMPLES` (∑ Equation's menu) and `COLOURS`/`colour` (colour a term, as `\textcolor`).

- **Used by:** `lib/format.ts` (`renderMath`, so Write, Review, History, Print, the wiki and notes all get chemistry),
  `screens/TextField.svelte`, `screens/EquationStrip.svelte`. **Tests:** `tests/unit/equations.test.ts`,
  `tests/e2e/equations.spec.ts`.

## Rules and pitfalls

- script.md keeps plain `$…$` whatever the helpers: `\ce`, `\pu` and `\textcolor` are LaTeX, saved as typed.
- `equations` must find exactly what format.ts's `$…$` pattern finds (`/\$([^$\n]+)\$/`): the caret's equation, the
  strip and a click on a drawn equation count on the same numbering.
- `reason` reads KaTeX's English messages; equations.test.ts renders real broken equations, so a KaTeX that words them
  differently fails there, not silently.
- A broken equation keeps its code as text (`.math.bad`, a wavy line from app.css) with the reason in `data-why`:
  Review shows it with a pseudo-element, so quotes and Find never see it in the text.
- The colours are written into the LaTeX as hex (`#2a5bd7`…), so they are the app's own colours copied on purpose:
  a colour changed in app.css does not change one already saved.
