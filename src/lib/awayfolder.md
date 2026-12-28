# `src/lib/awayfolder.ts`

The scripts kept on this computer dressed as the team's folder (LF-2b), so every screen works on them as they are while
the drive is down. `awayFolder(name, kept, copies, list)` makes it, `isAway(dir)` (`src/lib/isaway.ts`, small enough for the start-up download)
tells it from a real folder.

- **Used by:** `lib/drive.svelte.ts`, `lib/sendback.ts`; `isAway` by `lib/saving.svelte.ts`, `lib/scriptlist.svelte.ts`,
  `lib/prune.ts`. **Tests:** `tests/unit/awayfolder.test.ts`, `tests/e2e/drivedown.spec.ts`.

## Rules and pitfalls

- It has the team's folder's name: typing not saved yet (`unsaved:<name>/…`) and the list's memory go by it.
- A file not changed here has the date it has in the team's folder (`.kept`), not its copy's: the list's fingerprints
  and "a change older than script.md" go by dates.
- Big files are known from `.kept` and read from `copies/`; one that was never copied, or was cleared, isn't there.
- Every write is noted first (lib/journal.ts). A save's change file isn't sent as a file, only its text is: what counts
  is the text everyone had before (`currentText`), taken at the first change file or script.md written.
- Renaming, moving and deleting the team's files is refused (`WAITS`), but for a take. `prune.ts` `move` asks `isAway`
  before it copies, or a refused rename would leave a second file behind to be sent.
- It answers for the browser's OK as the folder on this computer does: always "granted" left a save failing for ever.
- No wiki: it isn't kept here, and a page written now would hide the team's.
- History isn't packed here (lib/saving.svelte.ts): packing removes version files, which are the drive's.
