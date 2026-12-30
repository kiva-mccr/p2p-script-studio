# `src/lib/ruleguide.ts`

Rules for the rules (WL-10, Kiva's picks and Go 2026-12-30; mock-up https://claude.ai/artifact/JQQnJzZ8RpWbYHFvuoo8bq):
how the rules of the team rulebook are to be written, on the wiki page "Rules for the rules". `guidePack` is the text a
person copies: the instructions and what people did with each suggested rule. The answer is read by `readChanges`
(lib/rulebook.md) with P numbers, and `applyGuide` writes the ticked changes to the page.

- **Used by:** `screens/RuleGuide.svelte`, `screens/AssistantBook.svelte`. **Tests:** `tests/unit/ruleguide.test.ts`,
  `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- `BUILT_IN` stands until the page has a list item of its own. A page with its title alone (after Undo) counts as none,
  and the first save writes the built-in ones on it, or a CHANGE to one would have nothing to change.
- Only how to write a rule is on the page. The answer's form, NEW and CHANGE and "never write script text" stay in
  `bookPack`: a page edited badly must not leave an answer the app can't read.
- The page is never offered for screening a script (`pickable`, lib/screenpages.ts): its rules are about rules.
- The answer keeps the rulebook's four fields, with "-" for "not when", so one reader does both, one block included.
- Whole files of picks go in a copy (`sendingOf`), since a file is learnt from or not.
- Never who picked. The comments behind a pick are looked up by id, not kept again in the pick; one gone is left out.
- Whether a real assistant's instructions lead to better rules has not been measured (docs/known-gaps.md).
