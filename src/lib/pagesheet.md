# `src/lib/pagesheet.ts`

The printed page's size, margins and footer for Print and the Storyboard, as a stylesheet adopted in code (`@page`
with margin boxes for the footer and "Page N of M").

- **Used by:** `screens/Print.svelte`, `screens/Storyboard.svelte`. **Tests:** `tests/unit/pagesheet.test.ts`,
  `tests/e2e/print.spec.ts`.

## Rules and pitfalls

- Never a `<style>` tag: the Content Security Policy (SE-1) refuses it. An adopted `CSSStyleSheet` is allowed.
- The footer is a CSS string: `\`, `"` and `<` are escaped, or a title could end the string (or the rule).
- The `$effect` that adopts it returns the clean-up, so the rule goes when the screen closes (the page prints normally
  after).
