# `src/lib/videopage.svelte.ts`

Export › Published video while it is open (YT-1): `VideoPage` holds video.md's fields as typed (`video`) and where
the saving stands (`state`: reading, saved, saving, failed, unread). `changed()` saves a moment after the last key,
`save()` at once, `leave()` what is still waiting when the export screen closes.

- **Used by:** `screens/Export.svelte` (makes it, for the top bar's date), `ExportPublished.svelte`.
  **Tests:** `tests/e2e/published.spec.ts`.

## Rules and pitfalls

- The fields are saved as typed, whether or not Publish was pressed (Kiva's words).
- One write at a time (`#writing`), and a key typed during a write stays in the page: only fields still as they were
  sent take the file's value back.
- `unread`: video.md is there and couldn't be read. Nothing can be typed until Try again reads it, so it is never
  written over blind.
- `video-save-after` (lib/knobs.ts) shortens the wait in tests.
- `away` (KP-119): the drive is down and nothing can be changed. Either the script was opened from this computer, or a
  save failed (or took over 8 s) and the drive didn't answer; without scripts kept here the page asks for it itself.
- What is typed is kept in the browser until it is saved (lib/videokept.md); after a failed save the next one lets a
  teammate's change stay, as time has passed.
- Read through `videoNow`, never `readVideo`: a drive that is gone says "not there" too, and the page came up blank.
- A drive that hangs answers late, or never (found by the fresh-eyes review): a save or a read begun before the page was
  locked is given up (`#turn`, `videoPage.outages`), asked once more just before the file is put in place, or it wrote
  the old text over a teammate's; whoever waited for it is let go (`#giveUp`), or no later save ever ran; and each try
  to unlock has a time limit.
- A key typed during a write: the kept copy is cleared only when nothing newer is typed, and a field a teammate won takes
  their value even while you type in it, or the next save put yours over theirs.
- What waits but can't be written while the file can be read is shown as "Couldn't save", never as unread.
- `stand`: the script is Published already when its date is written, so a lock in between keeps the date to send.
- A save still pending at the second look, the drive there (`SLOW` twice), is given up too. `sent` is what such a save
  was writing: found in the file later, it is your own, not a teammate's.
- A save that fails sets `failed` even once the page was left: Publish waits for it, and went on without its link.
