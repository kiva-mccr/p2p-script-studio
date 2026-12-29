# `src/lib/drive.svelte.ts` and `src/lib/driveswap.ts`

The drive going and coming back (LF-2b, LF-2c). `doubt()` is told when something couldn't be read or saved; if the
team's folder doesn't answer, the scripts kept here take its place (`openAway`). It is then asked every 15 s, and on
coming back to the window, whether it is there; if so the edits are sent and it is open again. `drive` is what the
screens show. drive.svelte.ts is the part in the start-up download; driveswap.ts does the work.

- **Used by:** `App.svelte` (`watchDrive`, `lookForEdits`, `openAway`, `settled`), `screens/List.svelte`,
  `screens/Header.svelte`, `screens/Editor.svelte`, `screens/DriveLine.svelte`, `lib/session.svelte.ts`.
  **Tests:** `tests/e2e/drivedown.spec.ts`.

## Rules and pitfalls

- driveswap.ts, with lib/awayfolder.ts and lib/sendback.ts, is fetched once the folder on this computer is open, not when
  the drive goes: the network may be gone with it.
- Nothing asks after the drive while all is well: a failed read or save does. An open script nobody types in doesn't
  notice.
- Both ways the open script is closed first and opened again (`swap`, App.svelte), so it is never in two folders. Going
  back waits for 10 s without a key, or a click, and for a take, a file being copied in, the teleprompter or an open window to be done.
- A drive that hangs can hold the script's last save for ever: closing waits 8 s. What was typed is in this browser.
- The closed script's saver is stopped (`stopSaving`): its retry, once the drive was back, wrote the old text over what
  others had written meanwhile (found by the fresh-eyes review).
- After a try to send that failed, the folder kept here is made again: it remembers what is kept, and part was sent.
- Edits of an earlier visit that can't be sent yet are tried again, and the list says they are waiting (`waiting`).
- `scripts-away` (navigator.locks) is held shared by each tab working from here, and alone by the one that sends: a
  script open here in another tab could note an edit just as its list is let go of. The other tabs are told
  (BroadcastChannel) and close theirs; one that can't in 20 s means trying again a minute later.
- While any tab is away, lib/mirror.ts copies nothing over what is here.
- The browser asking for its OK again (`NotAllowedError`) isn't the drive being down.
- The OK for the folder on this computer can be taken back too: the script then shows Allow editing (lib/awayfolder.ts asks
  the real folder), and going back waits for a click that asks for it, or the script closed and opened every minute.
- The folder on this computer can't be changed while edits wait in it (screens/LocalSettings.svelte).
- A take whose own saving failed as the drive went is still held by the page and written to the drive when it is back
  (lib/voice.svelte.ts), unless the row has a newer one by then; it doesn't show here meanwhile.
- The Published video page is locked meanwhile (KP-119) and is opened again after each swap (`videoPage`, lib/videokept.md).
- Going back waits for a video being made (`during`, lib/videomake.svelte.ts): closing the script would have ended it.
