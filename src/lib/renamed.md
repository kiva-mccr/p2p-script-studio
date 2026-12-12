# `src/lib/renamed.ts`

A person's earlier names (ME-1, the user's pick 2026-12-12: "older work follows the new name"). Every record keeps
the name its writer had that day, and no file is rewritten: a rename is one note in the folder's people (`was`,
lib/people.ts), and records are shown under the name the person has now. `setRenamed(people)` takes the table,
`nowNamed(name)` answers for one name, `asNow(record, 'who')` for a record.

- **Used by:** `lib/who.svelte.ts` (sets the table), and the readers the screens are handed records by:
  `lib/comments.ts` (`listNotes`), `lib/history.ts` (`listVersions`, `recentVersions`, `sinceSend`, `lastEditor`),
  `lib/editing.ts` (`readEditing`), `lib/branches.ts` (`listBranches`), `lib/backnotes.ts` (`readBackNotes`); also
  `lib/forme.ts` (`pick`), `lib/script.ts` (`withAuthor`), `App.svelte`, `screens/PersonDot.svelte`.
  **Tests:** `tests/unit/renamed.test.ts`, `tests/e2e/you.spec.ts`.

## Rules and pitfalls

- Names are mapped where records are handed to the screens, never where they are kept: the caches (this visit's and
  the browser's) and the chapters History packs hold each record as written. A new reader of people's names in
  `.studio/` hands its records through `asNow`; `versionsNamed` and `chapterContents` (packing) must not.
- With the names mapped there, the many `who === me` checks (your own comment, your own visit) need no change: `me`
  is the name you have now, and so is `who`.
- `asNow` gives the record itself when nobody in it was renamed, else one copy, the same one each time until the
  table changes: screens key and remember by object.
- A name someone has today is never another person's earlier name (the second Sam, after the first became Sam K).
  Their own name in other letters ("sam" to "Sam") is mapped, since the checks compare letter for letter.
- `once(record, shown)` is the remembering behind `asNow`, for a record with names deeper than its own fields (a
  version's notes, a branch's `renamed.by`); `named` is the same mapping without remembering, for use inside it.
- `metName`/`wasMet`: every name read in a record or a summary this visit, so Settings › You can refuse the name of
  someone who wrote here without a file among the people (found in review: two people would have become one).
- A version's `who` can be several people ("Sam and Ana"): each is mapped.
- Plain values only, no `$state`: workers reach the readers that import this (rules/security.md).
- Not mapped, on purpose: names typed into the script itself (a flag, a finder, a credit's name, a speaker), a wiki
  version's file name, a saved lesson's text, and the `who` of the people files themselves. A script's `authors`
  line takes the new name with that person's next save (`withAuthor`).
- A table that arrives after records were read (someone else renamed while a script is open) shows on the next read;
  your own rename loads the page again so nothing stale is left (App.svelte).
