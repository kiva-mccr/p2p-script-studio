# `src/lib/spell.svelte.ts`, `src/lib/spell.ts` and `src/lib/spell.worker.ts`

Our own spell check (SP-1; Kiva, 2026-12-14: Edge's squiggles in our boxes couldn't be clicked, "I would rather use
ours"). Harper (Automattic, Apache-2.0, `harper.js`) checks a field's words in a worker, on this computer, offline;
the field underlines what it finds and a click on an underlined word opens `screens/SpellMenu.svelte`. Spelling only
(Kiva's pick); British and American both count as right (`USUAL`; SP-3, Kiva 2026-12-30) unless Settings › This
computer › Spelling picks one English (`SPELLING`). The script's own words
are `lib/words.ts`; Ignore lasts for this tab.

- `spell.ts`: plain parts, the worker's ask and answer (`Ask`, `Answer`, `Miss`), `inBoth` and `blank`.
- `spell.svelte.ts`: `spell`, the one worker, the open script's words, Ignore, and `ready`.
- `spell.worker.ts`: Harper's `LocalLinter` with the slim binary, made again when the dialect changes. One ask at a
  time, in order (`queue`): asks that come while Harper is being made wait for it, never make a second one.
- **Used by:** `screens/TextField.svelte`, `lib/spellbox.ts` and `screens/MarkdownBox.svelte` (the Markdown boxes, SP-1b),
  `screens/Editor.svelte` (`open`, for every tab of the open script), `screens/SpellSettings.svelte`.
  **Tests:** `tests/unit/spell.test.ts`, `tests/e2e/spell.spec.ts` (Harper for real), `tests/e2e/sealed.spec.ts`.

## Rules and pitfalls

- Harper reads one English at a time, so `both` keeps two linters in the worker. A word is a miss only when both say
  so (`inBoth`); the American one is asked only when the British one found something. Fixes: British first.
- `blankMarkdown` (a Markdown box) also blanks `[[Page]]` links, inline and fenced code, a picture's or file's line and
  front matter.
- `blank` turns what isn't words into spaces letter for letter (equations with their dollars, found as `toHtml` finds
  them; citation tags; a link's address; `<u>` tags; bare web addresses), so every word keeps its place and an
  equation's code is never underlined (EQ-4).
- Harper's spans count as JavaScript does (UTF-16; checked with an emoji before the word). The worker still drops a
  word whose span doesn't hold it, so a wrong count shows no mark rather than a wrong one.
- `dedup: false`, then only the `Spelling` kind: with dedup on, "teh" at a sentence's start is a capital letter
  problem and its misspelling is dropped.
- The browser's own spell check stays on until ours first answers, and comes back if Harper can't be made (`broken`)
  or the worker dies (`ready`): a field is never left with none. A text that fails to check only gets no marks.
- The worker answers only asks: the sealed app hands every new worker the speech runtime (lib/sealedruntime.ts), and
  that message, read as an ask, once switched ours off for good (seen on CI, PR 760).
- The worker sorts the misses and drops any that overlap: the field draws them one after another.
- Add writes the word's file; if the shared folder can't be written, the word is taken back (underlined again) and
  the field says so in a `Notice`.
- The wasm is 20 MB (about 8 MB downloaded), fetched the first time a field is typed in and then cached by the
  browser. In the sealed file it is inside the page (the file went from about 36 MB to about 72 MB).
- Tests can stand in for Harper with `window.studioSpell` (none does today: the e2e tests use the real one).
