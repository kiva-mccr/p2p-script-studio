# `src/lib/tabnew.svelte.ts`

An open script's tab counts, out of `Editor.svelte` (CR-6): a `TabNew` holds what's new for you on Write (`write`)
and Review (`review`) since you last had each open in this browser, History as last read (`versions`) and how long
the script has been in review or approved (`age`). The sums are `lib/tabcounts.ts` and `lib/statusage.ts`.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/unit/notes.test.ts`, `tests/unit/tabcounts.test.ts`,
  `tests/e2e/tabcounts.spec.ts`.

## Rules and pitfalls

- Review's count is worked out only in `read` (on opening, with the check, on a change of tab or status), never per
  key: it reads History. Write's follows the threads.
- `read(listed)` takes History as the check's sync just listed it (PF-8), so a round lists it once.
- `look(tab)` marks a tab seen: the Editor calls it on entering and leaving a tab, and on leaving the script. The
  key is made from the folder and path given when it is made, so it still works while the Editor is closing.
- `age` reads the saver's `seen`, so each check brings it up to date.
- HI-4d: `versions` is the open branch's own (`ofBranch`), so the counts, the age and the round's start never count
  another branch's saves; `out` is the branch out for review whichever branch is open. Both come from one read.
