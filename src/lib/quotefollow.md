# `src/lib/quotefollow.ts`

A comment's quoted words followed while a Write field is typed in (CM-4, issue #785, the user's pick A): the field's
faint highlight (`TextField.svelte`, `.quotes`) stays on the words through every change. Mock-up
https://claude.ai/artifact/AzzSbQgPGGNM7VWkyjykC6.

- **Used by:** `screens/TextField.svelte`. **Tests:** `tests/unit/quotefollow.test.ts`, `tests/e2e/comments.spec.ts`.

## Rules and pitfalls

- The quote is found once, on focus, in the box's own text (with its marks, `**` and all), as WriteRow's click on a
  quote finds it (`indexOf`, the first match). A quote that spans formatting marks isn't found and isn't drawn while
  typing; out of the box the full highlight (lib/quotemarks.ts) still marks it.
- After that it is never looked for again, only moved (`follow`): retyping the same words elsewhere must not move it.
- The change is worked out as the stretch between the shared start and shared end of the old and new text, so a
  change in several places at once (renumbering, a fix from the spell card) counts as one stretch over them.
- Comments that arrive while the box is already typed in aren't marked faint until it is next focused.
