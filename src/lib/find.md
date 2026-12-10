# `src/lib/find.ts`

Find and replace in a script (AP-32, board 44): every match in reading order (`findAll`), one or all replaced
(`replaceOne`, `replaceAll`), the replacement's capitals (`fitCase`), and static ranges for a field's matches in the
formatted text (`rangesAt`), for the marks, and a section title cut into plain pieces and matches (`titlePieces`, #190).

- **Used by:** `screens/Find.svelte`. **Tests:** `tests/unit/find.test.ts`, `tests/e2e/find.spec.ts`,
  `tests/e2e/longscript.spec.ts` (marks on drawn rows).

## Rules and pitfalls

- It matches the text as it reads: `visible` takes the marks out with the same patterns, in the same order, as
  `toHtml` in `format.ts`, and keeps where each letter sits in the raw text. Change one and change the other, or the
  marks land on the wrong letters.
- Equations are left out of `visible` and skipped by `rangesAt` (`.math`): KaTeX draws them as other text.
- Files lines: only plain words and a named link's name (`[name](url)`) are searched. File names and addresses never
  are, so a replace can't break a file.
- A match across marks ("photo**synthesis**") is replaced with the marks kept in front of or after the new words,
  whichever leaves the rest of the field reading the same.
- `fitCase` adds capitals (all, or the first) but never takes one away, so a name typed with a capital keeps it.
- `replaceAll` goes last to first, so the places of the matches before stay right. It goes one field at a time
  (AR-10c: replacing match by match read the whole field again for each, 590 ms slowed on the 240-row script): the
  text as it reads is worked out once per field, and again only after a replacement that touches a mark character
  (`MARKY`: in, next to or typed in the match), which could change how the marks pair up. A unit test replays
  hundreds of made-up fields both ways and needs the same text.
- `rangesAt` reads a field once for all its matches (AR-10b: one walk from the top per match, on 2,335 matches, was
  most of each letter's freeze). Its spans must be in order and must not overlap, as `findAll` gives them.
