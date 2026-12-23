# `src/lib/history.ts`

A script's history: one JSON file per version in `.studio/versions/`, and older ones packed 100 to a file in
`.studio/chapters/` (PF-13, lib/chapters.ts) (docs/studio-folder.md), written once and never changed. Also what changed between two versions: a title ("Edited rows 3 and 4") and each changed field.

- **Used by:** `lib/scriptlist.svelte.ts` (`sinceSend`), `lib/folder.ts`, `lib/saving.svelte.ts`, `screens/Editor.svelte`, `screens/History.svelte`, `screens/Print.svelte` (through Editor); `recentVersions` by saving and the Editor. **Tests:**
  `tests/unit/history.test.ts`, `tests/e2e/history.spec.ts`.

## Rules and pitfalls

- HI-7: `oldTakes` says which of today's takes an old version can play (screens/HistoryPlayer.md): a take fits a
  row when it read that row's words (`text`); one saved without its words is held to the row as it reads now.

- HI-5: `summary` titles a save that only changed how the video looks by what it did ("Cut the video in row 3",
  "Styled rows 2 and 3", lib/styled.md) before any other title; `touched` says so too (`style`), for the timeline's
  ticks. `changes` lists the video's settings (`shape`, `preview text`) beside the title and status.

- File names only sort to the second. Versions made in the same second are ordered parent first (by how many
  versions lie before them); sorting by name alone put them in a random order (bug found while building).
- A file that can't be read (half-synced) is skipped, never an error.
- Each file is read once (HI-3, `lib/versioncache.ts`): later calls only list the folder and read new files, so
  calling `listVersions` often is cheap. Files the browser kept are found by name (PF-2), so no old file is
  opened at all. Calls for one script wait for each other: when a script opens several
  screens ask at once, and without that each did the slow first read (2,000 versions: about 3 s each).
- `recentVersions` (PF-11) is what an open script reads (saving, Review's note and round end, the tab counts, holds,
  RV-15's marks): back to the newest send, and, when no review ended after it, back to the review end or send before
  (whichever is newer); with `since` (the last visit here), back to that too. Its tests check every user gives the
  same answers as with the whole History. One known difference: a review that ended before two sends in a row is
  no longer found, so Review then shows no "What's changed" round (the last round's end is that old). Official
  numbers count every official version, so Send for review, Print, the exports and History use `listVersions`.
  Anything new on an open script that looks further back needs `listVersions` too.
- `sinceSend` (PF-3) reads names newest first, 25 at a time, and stops at the newest "Sent for review": the script
  list's For me needs nothing older (the newest send, review change and hold end are all at or after it). Versions in
  the same second as the send come too (names keep only the second). With no send, it reads everything. Its tests
  check For me gives the same answers as with the whole History; keep it so if `forMe` starts using older versions.
- Files not kept are read eight at a time (PF-10, `lib/atonce.ts`); `known` is filled in name order afterwards, so
  the answer never depends on which read finished first.
- History is the single files and the chapters together, a version counted once by its file's name (PF-13).
  `readBack` reads single files first, then lists chapters only if they weren't enough (newest first): a chapter holds
  only versions older than every loose single file. A version in the same second as the oldest needed may sit in a
  chapter, so those are looked at too when the oldest needed is the oldest single file's second.
- Rows are matched by id, so a moved row is not "edited".
- A row's `Change` carries its `row` id and `field` (as comments name it, `on_screen`), so History can put a comment
  under it (RV-6); a removed row has only `row`.
- Official versions (kind `official`, or a send for review or approval with `official: true`, RV-9: `isOfficial`)
  get their name from `versionNames` (#240): their `series` (r, w, ap) and its count, by the order they were made;
  never stored. Ones with no `series` (made before #240) keep v1, v2 …, counted on their own: never give an old file
  a series, or the names everyone has seen would move. `officialName` says which one the script still is
  (printing), or '' once anything has changed since the newest. `nextName` is the next of a series. "Changed" is `sameScript`: the
  `status` and `authors` lines are left out, since a send, approve or a save by someone new changes them.
- `sendVersion` decides what a send makes: the next r name, or `still` the newest one when nothing changed, however
  that one was made (the user's rule: never a duplicate).
- `message` (RV-8, RV-13) is written only when there is one; `notes` (#248) only on a send back that carries other
  reviewers' notes. `reviewNote` is the newest review change, if it was a send
  with a note; sent back or approved since means none. `backNote` is the newest review change if it was a send back
  (note or not), for the top of Write's Comments tab.
- `reviewEnd` is the newest `review` entry whose note starts "Sent back" or "Approved" (also "Approved, 2 still
  open"), never a send: a second round compares with when the first ended. `sinceReview` matches rows by id, like
  `describe`, so a moved row is not changed (RV-4).
- `touched` is the rows a version edited or added, by number (a dot's label) and by id (which saves share a dot),
  for the timeline (HI-4a, lib/tree.md); it shares
  `compareRows` with `describe`, so the two never disagree. It takes texts, not scripts (AR-2).
- AR-2: `summary` and `touched` read only the rows two versions differ in (`rowSpan`, lib/rowspan.md), numbered from
  the rows above them; whole scripts when `rowSpan` gives up or no row changed (the status, title or sections may
  have). `summary` keeps each title for the visit, by both ids and checked against both texts. `rowspan.test.ts`
  holds both to reading whole.
- `heads` are the versions nothing was made from: two mean two saves at the same time. A merge version has two
  parents, or more when it is a join (HI-4b: the newest version, then each one cells were taken from).
- `isSend` and `holdEnds` (RV-19): a send for review is a `review` entry noted "Sent for review"; holds on comments
  end at the next send or official version, but not at an approval's (#240), as before approvals made versions.
- HI-4d: `recentVersions(dir, since, branch)` finds the sends and ends of that branch only (`''` is script.md; a
  branch never sent starts at its `split`), and always reaches the newest send of any branch, because that is how
  `outForReview` says which branch is in review. The list still holds every branch's versions in that stretch:
  `ofBranch` keeps one branch's. Without `branch` it is as before (pack's and the script list's tests use it so).
- `outForReview` trusts the user's rule that one branch is reviewed at a time: the newest send of any branch, unless
  that same branch's review ended after it. Another branch's end never ends it.
- YT-1: a published video is an official version of its own series, `p` ("p1 · Published"), with the `link` as
  pasted and `was`, the status Unpublish puts back. "Unpublished" (`isUnpublish`) is a plain review entry. Neither
  brings comments on hold back (`holdEnds`).
- HI-9: `unchanged` says whether a version may be deleted (its text is its first parent's, a split always; no send,
  approval, published video, start or outside entry; no version lists it as a parent and no branch starts from it,
  `from`). `takeVersion` removes its single file (null when it is packed into a chapter or gone) and forgets it in
  this visit's memory; `putVersionBack` (Undo) writes the same name again. Both leave a news note.
- The lists the screens are handed (`listVersions`, `recentVersions`, `sinceSend`, `lastSave`) give each version
  under the name its author has now (ME-1, lib/renamed.md); packing reads them as written.
- Archive and Unarchive (AP-80) are `review` entries that only put a script away and back (`isShelf`): `reviewNote`,
  `backNote`, For me and the status's age look past them (`newestReview`), and a send archived since (not
  unarchived) is not out for review (`outForReview`).
