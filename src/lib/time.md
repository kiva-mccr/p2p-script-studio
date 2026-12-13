# `src/lib/time.ts`

Times and bytes as text, one of each (CR-8 part 4): `clock` ("1:42", "1:02:03" past an hour, "" with no time),
`stamp` (a subtitle file's "00:01:02,345"), `two` (two digits), `hex` (a digest's fingerprint) and `sizeText` ("176 KB", "2.3 MB", "1.8 GB": every size on
every screen, 1,024 bytes a KB; SM-4 folded seven screens' own ways into it, some of which counted 1,000,000 bytes a MB).

- **Used by:** every screen that shows a length (Write, Review, the list, the timeline, Export, the teleprompter,
  previews), `lib/share.ts`, `lib/subtitles.ts` and `lib/editxml.ts` (`stamp`), `lib/pasted.ts` (`two`),
  `lib/history.ts`, `lib/sealedmodels.ts`, `lib/selfupdate.ts` (`hex`), `lib/comments.ts` and every screen that shows a size (`sizeText`). **Tests:**
  `tests/unit/time.test.ts`, `tests/unit/comments.test.ts` (`sizeText`).

## Rules and pitfalls

- No library: each is a line or two, smaller than any package that does it, and dates use the browser's own `Intl`
  (lib/when.ts).
- `clock` was two before (readtime's had no hours and wrote nonsense for an unknown length; preview's had hours): a script
  over an hour now reads "1:02:03" everywhere, not "62:03".
- Edit clip's cut times (`timeText`, hundredths, lib/clipedit.ts) and Subtitles' tenths are their own: they are typed
  back in, and read in that shape.
