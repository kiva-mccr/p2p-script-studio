# `src/lib/speakerlist.svelte.ts`

The speaker list's go-between (AR-7d, the user's pick 5C): a row's speaker (screens/WriteRow.svelte) asks for the one
list (screens/SpeakerList.svelte) with `speakerList.open({ chip, names, current, pick })`, and `byLetter` is the first
letter's pick, with the speaker focused and the list closed.

- **Used by:** `screens/WriteRow.svelte`, `screens/SpeakerList.svelte`. **Tests:** `tests/unit/speakerlist.test.ts`,
  `tests/e2e/speakers.spec.ts`.

## Rules and pitfalls

- `hint` (HP-5) says whether the list starts with "Type a letter to pick"; left out, the `speaker-list` helper
  decides. Only the picture in Settings › Help and helpers passes it.
- `open` answers false until the list has loaded (`ready`, set by the list itself): the row then steps to the next
  speaker, as every click did before AR-7d, so the chip is never dead.
- The narrator is `''` and is shown as "Narrator" (`shown`), so N picks the narrator.
- The same letter again goes on to the next speaker with it, from where the row is now; a name no longer in the
  credits starts from the top.
