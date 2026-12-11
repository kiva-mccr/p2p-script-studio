# `src/lib/plaintex.ts`

An equation (`$…$`, LaTeX) as plain readable text (`plainTex`), where KaTeX can't draw it (EQ-2): the on-screen title
over the timeline's preview until its picture is made or when KaTeX can't read it (`texImage`, lib/texpicture.ts), and in
the exported video when its picture can't be made (lib/video.ts); `partsText` in lib/caption.ts.

- **Used by:** `lib/caption.ts`, `lib/texpicture.ts`, `lib/video.ts`. **Tests:** `tests/unit/plaintex.test.ts`.

## Rules and pitfalls

- Sub- and superscripts become small characters only when every character has one (digits, + − = ( ) and a few
  letters); otherwise `_(…)` / `^(…)`, so nothing is lost. `^\circ` is a degree sign.
- Unknown commands keep their name without the backslash (`\foo` → `foo`); braces go. Nested `\frac` and the like are
  unwrapped from the inside, up to five levels.
- The result is plain text, drawn on a canvas or shown escaped by Svelte; never put it into HTML unescaped (SE-3).
- Chemistry (EQ-1): `\ce{…}` drops a number after a letter or bracket and draws its arrows (→ ⇌), `\pu{…}` keeps its
  unit as written, `\textcolor{…}` keeps only its words. The rest of mhchem (charges, states) stays as letters.
