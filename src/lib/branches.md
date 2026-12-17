# `src/lib/branches.ts`

Branches that hold their own text (HI-4c, the third stage of HI-4; docs/studio-folder.md "branches/"). The user's
picks, 2026-12-09: a working copy per branch; script.md stays the first working branch, so nothing existing is
moved; Split Off asks for a name; a click on a line's name on History's timeline goes into that branch.
`splitOff` makes a branch from a version, `listBranches` reads them, `branchFolder` finds a working copy, and
`chosenBranch` / `chooseBranch` keep which branch this person works in, per script, in this browser.

- **Used by:** `lib/saving.svelte.ts` (opens the working copy), `screens/Editor.svelte` (Split Off, going into a
  branch, the top bar's name), `screens/History.svelte` (the lines' names). **Tests:** `tests/unit/branches.test.ts`,
  `tests/e2e/branches.spec.ts`.

## Rules and pitfalls

- A branch's working copy is shaped like a script folder on purpose: `script.md`, `.studio/changes/` and
  `.studio/editing/` inside `.studio/branches/<id>/`. Saving (lib/saving.md) hands that folder to the same
  functions as the script's own (`work`), so there is no second way of saving. Versions, comments, takes and
  assets stay in the script's folder, shared by every branch; a version says which branch it was saved in (`branch`).
- script.md is a branch with no record and no id (`''`). Older copies of the app know only that one, and never
  see the others: they must keep working unchanged.
- `splitOff` writes the working copy, then the branch's first version (`split`, same text as the version it starts
  from), then the record. A branch is listed by its record, so one half-made (a closed tab, a busy drive) is never
  offered; its leftovers are a folder nobody opens.
- Records are written once (`<time>_<id>.json`); the newest about an id counts, so a later rename or close is one
  more record, never an edit.
- A chosen branch that is no longer in the folder opens script.md instead, and the choice is forgotten (the Editor
  does it after `open`).
- The keeper and "… is editing" are per working copy: people in different branches never wait on one another, and
  only see who is in their own branch.
- A branch's name is the person's own words: `data-hide` wherever it shows.
- `renameBranch(dir, branch, typed, by)` writes the next record with the new name and `renamed` (who, the old name);
  nothing for an empty or unchanged name, or a closed branch. The Editor reads the records fresh before it, so a
  branch closed meanwhile isn't opened again by a rename made from History's older copy. `closeBranch` leaves
  `renamed` out: a close isn't a rename.
- `closeBranch(dir, branch, closed)` writes the next record: with `closed` (when), or without it to open the branch
  again (a join's Undo). Never removes anything.
- `land` / `landed`: a join into another branch (or a new one) is made by the Editor after the script has opened in
  that branch, so there is one way to join (`file.join`), in the working copy it belongs to. It is kept for the next
  opening only, in this tab; a reload in between drops it, and nothing was written yet.
- HI-9: `removeBranch(dir, branch, removed)` writes the next record with `removed` (or without it, for Undo);
  `listBranches` leaves deleted branches out; the Editor sends whoever had one chosen back to script.md only when
  `wasRemoved` says its newest record is a delete (a record still syncing isn't). The
  Editor writes the record before taking the split version away, and Undo puts the version back before the record,
  so a listed branch always has its first version. `stillEmpty` reads the working copy fresh: script.md is still
  the split's text (one that can't be read, or a copy not here yet, isn't empty), no change file waits, nobody else
  has it open. The same person in another tab is caught by its change files or a changed script.md. `leaveRemoved` / `removedLeft` hand a branch
  deleted while open to the next opening (History, with Undo), as `land` does.
- HI-4d: a branch starts as a draft: `splitOff` writes `status: draft` into the working copy and its `split`
  version when the version it starts from was in review or approved (only the front matter's line; a row saying
  "status:" is left alone). Without that a new branch thought it was in review with no send of its own.
- `reviewed` names the branch out for review for the top bar and Review's strip: it reads all of History (official
  names count every version) and the branch records, so the Editor calls it only when another send becomes the
  newest. A closed or missing branch is not out. `arriveOnReview`/`arrivedOnReview` is handed over once, like
  `land`: the Editor made for the branch gone into opens on Review.
- `arriveOnHistory`/`arrivedOnHistory` is the same for History: the ring dragged onto another line's newest save
  (the ring is you, 2026-12-17) opens the script there on History, so the ring is seen where it was dropped.
- `listBranches` gives who made and renamed a branch under their names of today (ME-1, lib/renamed.md).
