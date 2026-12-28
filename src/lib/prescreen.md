# `src/lib/prescreen.ts`

The pre-screen (WL-2a, Kiva's picks 2026-12-25: match by words, learn from saved lessons plus accepted suggestions,
nothing leaves the folder): what there is to look for (`pastOf` reads a lesson page, `pastFrom` an accepted
suggestion, `pasts` joins them) and `matches`, the rows that share enough words with one. No AI. The words are found
by MiniSearch (7.3.0, MIT), picked over our own loop for its tokens, prefixes and scores; it is fetched on the first
match, never at start-up.

- **Used by:** `lib/pastlessons.svelte.ts`, `lib/prescreenhides.ts` (`hideKey`). **Tests:** `tests/unit/prescreen.test.ts`,
  `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Words someone picked (a comment's quote, a suggestion's old words) match a row that has every telling one of them,
  in any order, in Dialogue or On screen. A lesson from a comment on a whole row matches a row sharing at least three
  of that row's telling words and four in ten of them. Common words (`STOP`) never count.
- A word over three letters also matches where it goes on ("simple" finds "simpler", "breath" finds "breathing");
  it does not find another form ("simply"). The same mistake in other words is missed: that is the known limit.
- A lesson page is read from its start only (4 KB, lib/lessons.ts): one cut off before its comment line is left out,
  never taken for a whole-row lesson.
- A row gets its best three matches at most (`PER_ROW`).
- A match is named by the comment it came from and the row (`hideKey`): a lesson and the accepted suggestion it was
  saved from are one thing to look for (`pasts`).
- Never matched (the fresh-eyes review, 2026-12-25): the row a suggestion or lesson was made on (`row`, set only for
  the script being looked at: a copied script has the same row ids), a row that already has a suggestion's new words
  (`fixed`: "the cell" → "the plant cell" kept flagging the fixed row), and the halves of "don't" and "it's" (the
  index drops exactly what `telling` drops, or `need` and the hits count different words).
- `fixed` is looked for as whole words (`hasWhole`): "use" in "because" passed for the fix. A lesson saved from a suggestion
  goes by the suggestion's row, not its own number, which is from the day it was saved.
- A whole-row lesson's row is read plain (`plain`): the page keeps formatting and links, whose addresses counted as
  telling words and raised `need`.
