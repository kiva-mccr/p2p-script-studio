# `src/lib/saving.svelte.ts`

One open script on disk (`Saving`, made by `lib/session.svelte.ts`, `file` in `screens/Editor.svelte`), saved as change files (FX-2,
docs/studio-folder.md): it opens the script, saves this person's typing as a change file within 30 s or on Ctrl+S,
folds in everyone else's every 5 s (`sync`), writes this person's "… is editing" file, and, on the keeper's computer,
writes script.md, the keeper's note and History. The page and its messages are the Editor's: `notice` hands a message
back, `onEntry` says a status change's entry was written. `script`, `dir`, `status`, `clash`, `editors`, `problem` and
`folding` are `$state`, so the Editor's page follows them.

- **Used by:** `lib/session.svelte.ts`, `screens/Editor.svelte`. **Tests:** `tests/e2e/editor.spec.ts`, `conflict.spec.ts`, `handoff.spec.ts`,
  `history.spec.ts`, `review.spec.ts` (through the Editor; it needs a folder, so no unit test). The row-by-row work is
  `lib/changes.ts` (unit-tested).

## Rules and pitfalls

- Opening reads script.md's text from the file `scriptAt` found it by (TS-3, two drive calls fewer), and reads it
  again with `readScript` if that fails (it changed in between) or a branch is opened.

- `leave()` (going to Review or History, leaving the script) does nothing more once the save is done when the text is
  the newest History entry this page knows (TS-2): before, each switch listed History, read script.md and the change
  files even with nothing typed (about 1 s on a drive at 150 ms a call). The keeper's look for an outside edit comes
  with the next check instead.

- The page's text for an undo step, a fold or the safety copy is written from the page as it is, inside `untrack`
  (CR-3): `$state.snapshot` of the whole script on every key cost more than writing it. Only a save takes a copy,
  since it changes it (the author, empty sections).
- Ctrl+Z (`steps`, lib/steps.md): the Editor's edits come in through `edited` (a step, then `changed`); `step` puts
  one back in place. Every change to the page that isn't this person's calls `steps.sync` (`#show`, the author added
  on a save, a status change); Restore and its Undo are steps (`#show(text, true)`).

- A branch (HI-4c, lib/branches.md): `open(path, branch)` sets `work`, the folder the text, the change files and
  "… is editing" are in: the script's own (`dir`), or `.studio/branches/<id>/`. History stays in `dir`; every entry
  made here names the branch (`#add`) and follows the newest entry of this branch (`#mine`), never the newest of
  all. Anything new that reads or writes the text, a change file or an editing file takes `work`, not `dir`.
- `saved(before, after)` is called after each change file of this person's is written (RV-24: the Editor resolves
  comments on deleted rows and replaced words). Never for others' changes folded in.

- `restore` returns the text as it was before (for Undo, UX-11) or null; `putBack(text)` saves it again as an ordinary
  save, with no History entry of its own.
- `join(text, from)` (HI-4b) is a restore's twin: the script becomes `text`, saved as usual, then a `merge` entry
  "Joined lines" whose parents are the newest version and each version cells were taken from (`also` in `#entry`).
  It returns the text before, for Undo.
- A failed save, restore or publish records its error with `problem()` (AP-41) for the copy icon. The copy OneDrive
  keeps beside script.md is headed "Two copies of this script were found": other sync tools may name copies alike.
- Nothing but the keeper writes script.md, and no file is ever written by two computers (the field test on a Windows
  network drive: "Couldn't save" over and over, FX-1, then the user's design, FX-2). The user ruled out locking.
- `shared` is the script as everyone has it (script.md plus every change folded in, this person's saved ones too). A
  save is `diff(shared, page)`; a change from someone else is folded into `shared` as it is and into the page with
  this person's unsaved typing kept. Saves and `sync` run one at a time (`#saving`), since both change `shared`;
  the opening's sync too (KP-34: a save typed while a slow folder opened ran beside it, and History got two entries
  for one edit; tests/unit/openline.test.ts). One that throws rejects for its caller only (`#inLine`): the line goes
  on, or a failed sync would stop every save after it.
- A stale change (from well before script.md was written, `STALE_AFTER`) that clashes keeps script.md's side. Its
  `text` is worked out from the fold before `merged` is replaced: a `text` calling `merged.text` after the swap called
  itself for ever, and opening never ended (AR-9a; handoff.spec's "a keeper closed after writing script.md").
- The keeper is the earliest `since` among fresh editing files (this person included); it's worked out again at each
  check, so the next takes over when the keeper leaves or its laptop closes (3 min, `FRESH_FOR` in lib/editing.ts).
- The keeper also packs History into chapters (PF-13, `#tidy`, lib/pack.md): one step after its work, never awaited,
  so a save never waits for a chapter; again at the next check while there's more, else every 10 minutes.
- Back from away (PF-14, `back()`): `since` becomes now, so the person rejoins as the newest and a keeper who took
  over meanwhile stays keeper. A laptop that slept over 2 minutes comes back away too, so its first touch does the same.
- `load` keeps the blocks that didn't change as the same objects (`keepSame`, KP-24): `#show` after a fold, on
  opening too, otherwise made every row of Write anew and the box clicked or typed in lost its cursor. A row someone
  else changed is still new, so its boxes are drawn again.
- `#show` replaces the page's script, which clears the save timer (`load`); it calls `changed()` again when the page
  still has unsaved typing. Restoring the old timer id instead left saves stuck at "Editing…".
- Saving waits up to 30 s from the first keystroke, not from the last: typing on doesn't put it off. Tests set
  `save-every` to 1.5 s in the browser's storage (playwright.config.ts); a test of the real 30 s removes it.
- Typing not saved yet is kept in the browser's storage (`unsaved:<folder>/<path>`, with the `shared` it was typed
  on) a second after each change, and folded back in on the next opening here.
- A change file over a minute older than script.md that the keeper's note doesn't list: the keeper closed between
  writing script.md and its note. Its clashes go to script.md's side without asking (see docs/studio-folder.md).
- History is read with `recentVersions` (PF-11): starting History and each entry need only the newest version (and
  the heads). Send for review, `version()` and `nextVersion()` read it all (`listVersions`): official names count
  every official version.
- History: entries are made by the keeper every 5 minutes, and by anyone on leaving, opening History, sending for
  review, restoring and publishing, each after the newest entry. `#record` waits for History to start (`#started`).
  It keeps the History it listed (`#listed`, with its new entry); `listed()` hands that over once, so the 5 s check
  doesn't list History a second time for the tab counts (PF-8). `#sync` clears it first, so it is never an old round's.
  Leaving, opening History, Print, the exports and Send for review go through `saveWaiting`, which also waits for a
  save already being written, and one queued behind it.
- A failed save tries again every 6 s, unless the browser took back its OK to edit the folder (`hasAccess` false):
  retrying can't fix that (the browser asks only from a click), so the status is `locked` and the top bar's Allow
  editing calls `allow()`. Writes are retried quietly first (`lib/files.ts`); a failed save names the browser's error
  (`problem`) for the top bar. Tests fake the lost OK (`fakeAccess` in `tests/e2e/editor.spec.ts`).
- A save leaves empty sections out of the file, on a copy: never out of `script`, or a section emptied while its
  title still has the cursor would vanish under it (AP-22; `screens/Write.svelte` removes it on blur).
- Review status (RV-3): Send for review, Approve, Send back to writer set `status:` and save at once (after
  `leave()`), then add a `review` History entry; a send's entry is also the next official version (`official: true`,
  `series: 'r'`) unless `sendVersion` says nothing changed since the newest (RV-9); an approval's always is
  (`series: 'ap'`, #240). Publish gives `series: 'w'`. The button names contain "Write" (Send back
  to writer), so tests pick the Write tab with `exact: true`.
- `started` (AP-38, `lib/started.ts`): taken on opening; every place that folds someone else's change into `shared`
  calls `started.follow(before, after)`, so "Before you started" shows only this person's own changes. A new place
  that changes `shared` from others must do the same.
- HI-4d: the saver reads `recentVersions` for its own branch, so what it hands the tab counts (`listed`) reaches
  that branch's round.
- `apart()` saves a change to the page that is not a step of its own (AS-10: a file renamed with its rows): the act
  offered with it is the step, so Ctrl+Z takes back the file and the text together.
- YT-1: `publishVideo(link)` and `unpublishVideo()` are `setStatus` with the entry's `link` and `was`; `was` is read
  from the branch's newest "Published" entry in the whole History, never guessed. Both return whether it was saved.
- Archive (AP-80): `shelve(true)` sets `archived` with History's "Archived" entry holding the status it had (`was`);
  `shelve(false)` puts that back from this person's newest "Archived" entry (a draft when none is found). Unarchive makes
  no official version (no r, ap or p) even when it puts back in review, approved or published: the series is skipped
  for the note "Unarchived".
- Edits made while the drive was down that clash with someone's (lib/sendback.ts) wait under `unsent:`, apart from
  `unsaved:`: typing while the script opened would have replaced them. They go once saved or picked between.
- `stopSaving(folder)` ends every saver made for it so far (a drive that went), `stop()` this one: a retry later would
  write old text over newer.
