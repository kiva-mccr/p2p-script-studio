# `src/screens/SpeakerList.svelte`

The speaker list (AR-7d, the user's pick 5C, mock-up https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq): a click on a
row's speaker opens the cast under it, the narrator first and the row's speaker ticked; one for the whole app, in
`App.svelte`. Rows ask for it through lib/speakerlist.md.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/speakers.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Bits UI's `DropdownMenu` with a `RadioGroup`, as the right-click menu (screens/ActMenu.md): the arrows, a first
  letter, Enter, Esc, focus and staying on screen are the library's. It opens under the chip through `customAnchor`.
- Loaded with `import()` after the page is up, as ActMenu; the two share Bits UI's chunk and `src/menu.css` (Bits
  UI draws at the end of `<body>`, outside any screen's styles).
- Esc is a capture layer of `keys` while open, which stops the key itself (ActMenu's lesson: else the player or a
  take heard it too). Closing gives the focus back to the chip, so a first letter can follow.
- While open Bits UI holds the page's pointer (`pointer-events: none` on `<body>`): a click outside closes it. Tests
  click outside with `page.mouse`, since a locator's click refuses a covered page.
- "Type a letter to pick" atop the list (HP-5) is the `speaker-list` helper's, or the ask's `hint`; it is a plain
  line (`.act-head` in menu.css), not an item, so the arrows and letters pass it by.
- A name is the person's words: `data-hide`, except "Narrator".
