# `src/lib/people.ts`

Credits and contacts (AP-31, board 50): the folder's people (`.studio/people/` at the top of the picked folder, one
file per change, the newest counts) and a script's credits (a `credits:` line of JSON in its front matter).

- **Used by:** `screens/Credits.svelte`, `screens/People.svelte`, `lib/who.svelte.ts`, `screens/Contact.svelte`, `lib/merge.ts`,
  `lib/share.ts`, `screens/ExportPrint.svelte`, `screens/ExportScreenplay.svelte`, `screens/Editor.svelte` (Print). **Tests:** `tests/unit/people.test.ts`,
  `tests/e2e/credits.spec.ts`.

## Rules and pitfalls

- Files are written once, never edited (OneDrive sync): a change or a removal is a new file. Names carry a random
  part after the person's id, so two changes in the same second never share a name. The newest is found by `when`
  (milliseconds), never by file name: two changes in one second sorted by their random part (failed on CI: a new
  person's usual role, saved just after their contact details, lost to them).
- A credit keeps the person's name as well as their id, so the script and its exports read without the folder's list.
  There is no renaming yet, so the two can't drift.
- The front matter line is JSON on one line (frontValue reads one line); a line that can't be read gives no credits.
  No credits takes the line out.
- Two saves at once never clash over credits (`mergeCredits`): the side that changed wins; both changed, theirs with
  yours on top.
- Exports show names and blurbs only, never contact details (they may leave the team).
- `creditedOn` reads only each script's front matter (`scriptFronts`, AR-10g), never the whole script or its
  History: People and Credits only want the credits.
- `.studio/` at the top starts with a dot, so `listScripts` never takes it for a script.
- `as` (#221) is a credit's short name for this script: who says a row (`Speaker:` in script.md). Written only when
  set (`creditData`), so a script with no speakers keeps its credits line as before. `speakers` lists them in the
  credits' order; renaming one renames their rows (Credits.svelte).
- `colour` and `was` (ME-1): a person's own colour (a set colour's number or `#rrggbb`) and the names they had before,
  each written only when set, so other people's files read as before. Only Settings › You sets them (`savePerson`'s `own`): any other save of a person who is in the
  folder takes them from the folder as it is now, so a People or Credits window opened before someone renamed
  themselves or chose a picture never undoes it (found in review). People's Undo of a removal keeps the caller's. A colour that isn't one is dropped on reading and writing (it goes into a style).
- `picture` (ME-1b): the person's small square picture as a data: address (lib/portrait.md), riding along the same
  way. `isPicture` holds what counts: a JPEG, PNG or WebP data: address of at most 60,000 letters; anything else (a
  web address, an SVG, something typed by hand) is dropped on reading and writing, since it goes into an `<img>`.
- `pictureBy` (ME-3): who added the picture for this person from Credits (`helpPicture`); only with a picture. A
  picture without it is the person's own (every picture from before ME-3) and `canHelpPicture` says no: the user
  wants helpers only to help, never to override. `helpPicture` reads the folder afresh first, so an own picture chosen
  meanwhile is kept (false). Their own picture (Settings › You, lib/who.svelte.ts `change`) drops `pictureBy`; a
  rename keeps it. Two people writing in the same moment: the newest file counts, as for every person change.
- People are renamed in Settings › You (lib/who.svelte.md). A credit still keeps the name it was given: a script's
  credits say the earlier name until the credit is added again (known-gaps).
