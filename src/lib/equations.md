# `src/lib/equations.ts`

Equations beyond drawing them (EQ-1, mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1): `loadKatex` (KaTeX,
its stylesheet and mhchem's `\ce` and `\pu`, loaded once), `drawTex` (draws one, or marks a broken one), `reason` (why
KaTeX can't read one, in plain words), `noDollars` (a `$` from MathLive made `\char36`, so it can't end the
equation in script.md), `SAMPLES` (∑ Equation's menu) and `COLOURS`/`colour` (colour a term, as `\textcolor`).

`texSpot` (EQ-2) is an attachment that draws one equation into an element, its plain form (lib/plaintex.ts) until
KaTeX loads or if it can't read it: the on-screen text over the timeline's preview.

- **Used by:** `lib/format.ts` (`renderMath`, so Write, Review, History, Print, the wiki and notes all get chemistry),
  `screens/TimelinePreview.svelte` (`texSpot`), `lib/texpicture.ts` (`loadKatex`),
  `screens/TextField.svelte`, `screens/EquationStrip.svelte`. **Tests:** `tests/unit/equations.test.ts`,
  `tests/e2e/equations.spec.ts`.

## Rules and pitfalls

- script.md keeps plain `$…$` whatever the helpers: `\ce`, `\pu` and `\textcolor` are LaTeX, saved as typed.
- Where a field's equations are is format.ts's `equationSpans`/`equationAt`, the same scan as `toHtml` (a `$` inside
  bold or a link is the bold's): the caret's equation, the strip and a click on a drawn one count on that numbering.
  A plain `/\$…\$/` over the raw text disagreed with the page (`**costs $5** then $E$`), found by the fresh-eyes review.
- `colour` treats a stretch as one `\textcolor` only when its first group closes at the very end (`closes`):
  `\textcolor{…}{a} + \textcolor{…}{b}` is two terms.
- `reason` reads KaTeX's English messages; equations.test.ts renders real broken equations, so a KaTeX that words them
  differently fails there, not silently.
- A broken equation keeps its code as text (`.math.bad`, a wavy line from app.css) with the reason in `data-why`:
  Review shows it with a pseudo-element, so quotes and Find never see it in the text.
- The colours are written into the LaTeX as hex (`#2a5bd7`…), so they are the app's own colours copied on purpose:
  a colour changed in app.css does not change one already saved.
