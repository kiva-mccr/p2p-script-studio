# `src/lib/searchall.svelte.ts`

Search across every script (IM-2, Kiva's picks 2026-12-18): the script list's box finds words in each script's name
and in its rows' Dialogue, On screen and Images & files. `rowTexts` reads a script.md into rows as shown (`shown`:
marks and citations out; Files as a note's words, a link's name, a file's name), `hitsIn` gives the rows that say
every word, marked, and `nameMatch` a script's name, marked. `ScriptWords` (one per folder, `wordsIn`) reads the
scripts for the tab.

- **Used by:** `screens/ListFind.svelte` (loaded only once the box is used), `screens/FoundRows.svelte` and
  `screens/Marked.svelte` (types only). **Tests:** `tests/unit/searchall.test.ts`, `tests/e2e/searchall.spec.ts`.

## Rules and pitfalls

- One typo per word is forgiven, as in Files' Find (lib/browse.ts), but only uFuzzy's `intraMode: 1` (a wrong,
  extra, missing or swapped letter): Files' second search, letters left out of a short word, matched too much prose.
  A three-letter word still forgives two letters swapped ("sae" finds sea).
- Every word must be in one row, in any order; the row shows the column with the most words marked. Too many words
  for uFuzzy to try every order (it gives null): a plain "contains" instead, as browse.ts does.
- uFuzzy's `info` with no match has no `ranges`: read `info?.ranges?.[0]`, never `info.idx`.
- `word` is the text as written in the row, not as typed: Write's Find is a plain match, so a typo typed on the list
  still finds the word there.
- Only script.md is read (Kiva: the script's own words, not comments, History or other branches), with
  `parseVersion` (text from the folder). A script is read again only when script.md's size or date changed; nothing
  is written, nothing kept past the tab. A script that can't be read is skipped and looked at next time.
- A long text is cut to start a little before its first match ("…"); FoundRows shows two lines at most.
- A look asked for while one runs reads the newest call's scripts after it (the shelf opened while For me was being
  read), and `left` counts that look's scripts only. `stop()` starts no more reads.
