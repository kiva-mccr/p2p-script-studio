# `src/lib/exported.ts`

The script as exported (AR-3): the one walk of the script that every export reads. Before it, eight loops went over
the script and rows were numbered in nine places.

- `walk(script)`: the blocks in order, a section or a row with its number; `numbered` (rows only), `numberedById`
  (for exports that start from the timeline's blocks).
- `standOf(front, version)` ("r3 · Approved", or "Draft") and `today()`: the title lines of Print, Fountain and
  Final Draft. `oneLine`, `wordsOut` (strike, links and equations as plain words, citations out), `readSeconds`.
- `screenplay(script, how)`: each row with the export's settings applied (number, files, who speaks), for Fountain,
  Final Draft and their preview, which each only write it their own way.
- `saidInTime(script, blocks, length)`: the rows that are said with their block on the timeline and their words
  (heard or estimated); `timedWords` turns them into what `lib/subtitles.ts` cuts. Subtitles from the timeline and
  the video's text both use it.

- **Used by:** `lib/fountain.ts`, `lib/fdx.ts`, `lib/editxml.ts`, `lib/videotext.ts`, `lib/voiceexport.ts`,
  `lib/voicejoin.svelte.ts`, `screens/Print.svelte`, `screens/Subtitles.svelte`, `screens/ExportScreenplay.svelte`,
  `screens/ExportVoice.svelte`. **Tests:** `tests/unit/exported.test.ts`; `rules.test.ts` holds that no export walks
  `script.blocks` or `rows(script)` itself.

## Rules and pitfalls

- A new export, or a new thing an export needs from every row, starts here. A row's text still comes from
  `shown(row)` (lib/shown.md); this file only says which rows, in what order, with what number and when.
- `screenplay` gives texts trimmed but otherwise as typed: Fountain forces action lines and keeps blank lines in
  dialogue, Final Draft makes a paragraph a line, the preview draws HTML. Don't clean them here.
- `n` is 0 and `files` is empty when the setting leaves them out, so a writer tests the value, not the setting.
- Nothing is kept between calls: an export screen works from a script that isn't being typed in, and a walk of 300
  rows costs well under a millisecond. Don't add a cache keyed on the script: its blocks change in place.
- Measured before and after on a 300-row script: /mnt/project-files/perf/ar-3 in the project's files.
