# `src/lib/exampleparts.ts`

The example's other two scripts (BX-24, Kiva 2026-12-29: "different smaller examples for different things or parts of the
tutorial"), beside "How Photosynthesis Works" (writing and reviewing): "Follow One Raindrop" (approved; five rows of the
big example's rain episode, for the timeline: a cut on a word, a hold, a reversed clip, a clip on top stitched to a
word, a placeholder) and "Why Is the Sky Blue?" (a published upright Short with its video page, for finishing). Their
words and files are in `docs/example/`; the History and comments are made here.

- **Used by:** `example.ts` (`fillScripts`), so the big example's build too. **Tests:** `tests/e2e/example.spec.ts`,
  `scripts/bigexample/build.test.ts`.

## Rules and pitfalls

- Loaded with `import()` when the example is made: kept out of the start download.
- `savesBefore` is handed in, since importing `example.ts` here would be an import loop. It throws when a save's words
  are no longer in `script.md`: change the two together.
- Never change a row's dialogue: the takes were recorded from it (made by the big example's build before BX-24; the
  script that drew the sky's pictures, `sky.py`, is in Git history up to PR 1003).
- Raindrop's clips are WebM (960 px, about 1.5 MB in all), so the test browser plays them, cut from NASA's footage. A stitched
  word is the word as Whisper heard it: "vapour" is "vapor" in the take, so row 3 cuts on "air".
- `misty-forest-old.jpg` is named by no row on purpose (AS-3's "Not used in any row").
