# `src/lib/markcolours.ts`

Each person's comments marked in their own colour (ME-2): the words a comment is on get a light tint of the colour
its writer picked in Settings › You (ME-1), stronger for the comment being read, and a line under them in that
colour. Someone who hasn't picked a colour keeps the yellow (`comment`, `comment-on` in app.css). `markName` gives
the highlight a comment's words go in; `markLine` the line a card's quote has on its left; `paints` the colours
themselves; `luminance` is WCAG's sum (also used for a dot's letter, lib/who.svelte.ts).

- **Used by:** `screens/Review.svelte`, `screens/Write.svelte` (through `QuoteMarks`' `name` and `rank`),
  `lib/who.svelte.ts` (`who.line`: a quote's line in CommentCard and History; `luminance` for a dot's letter).
  **Tests:** `tests/unit/contrast.test.ts` (every set colour and a grid of any colours, pale ones too, checked with
  colord), `tests/e2e/commentcolours.spec.ts`.

## Rules and pitfalls

- A CSS highlight can't take its colour from the element it is on (a `var()` set on a cell doesn't reach
  `::highlight`), so each colour gets two highlights of its own (`comment-c1`, `comment-c1-on`; `comment-c9ad9c6`
  for a colour of the person's own) and their rules go in one stylesheet made here (`adoptedStyleSheets`), the first
  time the colour is met. The site's policy allows it: it is not a `<style>` tag (checked in e2e on the built site).
- Only the person's own pick colours their comments (`who.pick`), not the colour a dot takes from a name before
  anyone picks: no pick means yellow, so yellow still says "a comment" for a team that never opens Settings › You.
- The contrast floor holds for any colour: words on a mark reach 4.5:1 (a pale colour gets a stronger tint, still
  light), and the line under them 3:1 on the page (a pale colour's line is darkened until it does). The set colours
  are dark enough to be their own line.
- colord is not used here: it stays out of the start-up download (only the colour picker loads it); the test checks
  these sums with it.
