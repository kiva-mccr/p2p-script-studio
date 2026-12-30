# `src/lib/assist.ts`

Screening with an assistant (WL-2f, Kiva's Go 2026-12-28): `pack` makes the text a person copies into an assistant
their workplace has approved (instructions, the lessons by code, the brief, the script's rows), and `readAnswer`
reads the assistant's answer back as flags (`Note`). No AI in the app and nothing sent by it: the clipboard, by hand.

- **Used by:** `screens/Assistant.svelte`; `lib/screening.ts` and `lib/pastlessons.svelte.ts` (the `Note` type).
  **Tests:** `tests/unit/assist.test.ts`, `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Kiva's rule (2026-12-26: "NO WRITING", "suggestions sometimes, but full out writing, hell no"; pick 2026-12-28:
  "Short swaps, up to 8 words"): the instructions ask for flags only, and `readAnswer` holds it whatever the
  assistant does: a swap over `SWAP_WORDS` is left out (its flag stays, counted in `swaps`), and a note over 60 words
  isn't read. Never loosen the limit in the instructions alone.
- WL-8: some assistants answer in one block, and only its first entry was read, the rest lost without a word. `entries`
  puts each ROW (and the rulebook's NEW and CHANGE) on its own line first, whether or not a space is left between
  them. Only capitals, and only after a whole entry or plain words, so a field that says "new" isn't cut in two.
- The answer is read as plain words, line by line, only lines in the asked form (`ROW n | words | note | swap |
  lesson`); the rest is passed over. Nothing in it is ever markup, a link or an action: the screens draw it as text.
- What is copied: rows' dialogue and on screen as plain words, the lessons' one-line titles, the brief, the picked wiki
  pages' words (WL-2g, lib/screenpages.md), the script's
  title. Speakers' names only when ticked. Never who commented or decided, files, or notes on
  the script; from `.studio/` only the words of an assistant's notes set aside or used (WL-5).
- With no page picked the text is the one from before WL-2g, word for word. With pages, the assistant is told to skip a
  rule it can't judge from words (Kiva's own list has rules on inflection and pauses), or it guesses at them.
- A lesson's code (`codeOf`) comes from its comment's id, not its place in the list: an answer pasted after more
  lessons were saved still names the right ones. Two lessons whose ids end alike share a code; the first wins.
- Words the assistant quotes that aren't in the row (it reworded them) make the flag one on the whole row, not a
  line that can't be read: the flag is still worth seeing.
- The built-in brief says never to flag someone else's quoted words (WL-6): in the 12-29 experiment every way of
  remembering still flagged a forecaster's quote about twice a run.
- The brief is the wiki page `Screening guide` (docs/wiki.md) when there is one, else `GUIDE`.
- The example line in the instructions uses no word of the example script: a word the app's own text shares with
  the example stops being a giveaway for Feedback's cover test (cover.spec.ts failed on "everyday").
- Rows are named by number in the copied text, so `readAnswer` takes the numbers as they were at Copy (the window
  keeps them per script): a row added above before the paste would move every flag one row down.
- The instructions' own example line is passed over (a whole chat pasted back), a `|` in a row is copied as `/`
  (the fields are split on `|`), and quoted words are looked for loosely (`hasWords`: spacing, case, curly or
  straight quote marks), or exact quotes turned into whole-row flags that never cleared.
- A line that names a row in another form ("ROW 1-2 | …", "Row 3: …") counts as one that couldn't be read; a table
  row (`| ROW 2 | … |`) is read. Two flags on one row with the same note but other words are two flags.
- WL-5: what was set aside with "Doesn't apply" is copied too (`aside` this script's, `elsewhere` the others'), so
  it isn't raised again; a note whose words have since changed is left out. Never written as "ROW 2 | …" or "Row 2: …":
  a whole chat pasted back would read them as flags. With nothing set aside the text is as it was before.
