# `src/screens/CiteSettings.svelte`

Settings › Citations (AP-8, board 3): the mark in the text (Numbers, the default, or Author and year) and how the
Sources list is written (APA 7, the default, MLA 9, Chicago, Plain). For the whole team: saved to
`wiki/citations.json`, unlike the rest of Settings (this browser only).

- **Used by:** `Settings.svelte` (only inside a script, which passes the picked folder). **Tests:**
  `tests/e2e/citations.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The mock-up's style list is a native `<select>`: tests that read the microphone list's options scope them to
  its listbox (`settings.spec.ts`), or they would count these too.
