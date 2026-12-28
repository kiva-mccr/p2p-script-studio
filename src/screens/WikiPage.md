# `src/screens/WikiPage.svelte`

One wiki page (AP-69, board B): one box of live Markdown (LM-1, `MarkdownBox`, lib/livemd.md), formatted, the caret's
line showing its marks, with pictures and calculators (`WikiFile`) drawn in it and `[[Page]]` links that a click
follows; "Cited in" (scripts and rows) and "Linked from" (pages); "Save as a major version", Versions (an old version
shown read-only with `lib/wikitext.ts`) and Bring this version back.

- **Used by:** `Wiki.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A lesson's page (WL-3) is drawn by `LessonView.svelte` until Edit page (Done goes back); its file is the same text.
  Opened at a heading, or changed past its written shape (`readLesson` null), it is the text box as any page. While it
  shows as a card there is no Add: a file goes in at the caret.
- "Count its list as lessons" (WL-3) adds the page to Screen with an assistant's own list (lib/screenpages.md), so each
  line of its lists is a lesson in the wiki and in the copy; never a mark on the page itself.
- WK-2's pair of helpers (Kiva 2026-12-17): `wiki-add` on is the Add dropdown by the title; `wiki-dots` on (on to
  begin with) is a ⋯ beside it holding Versions and Save as a major version, and the ways to add first when Add is
  off; with it on, the line under the title has neither link. Both off, the ways to add are the row of outlined
  buttons above the title, as before WK-2.

- Until the text is read the title is `named`, the one the wiki's list read (KP-86): the file's name flashed first.
- A first `# Title` that repeats the page's name is hidden in the box until the caret goes to it (`title`).
- A heading asked for by a link is found in the text (`toHeading`), once the box is made: the box draws only the lines
  near the view, so it can't be found in the page.
- Each picture or calculator is a `WikiFile` mounted inside the box (`fileView`), unmounted when CodeMirror drops it.
- The page is read again when the box is clicked into, or the wiki says it was edited, with nothing of ours waiting
  (`fresh`): typing must start from the newest text, or the merge keeps a colleague's old and new line both.
- Saves 1.5 s after typing and on leaving; the page is read again first and someone else's save meanwhile is combined
  with `combinePlans` (their new lines after yours), as the plan does. A failed save tries again every 6 s.
- No History for every save (the user): only "Save as a major version" keeps one. Bring back keeps the page as it is
  now as a version first.
- The ways to add are one Add dropdown by the title (WK-2, issue #776, the user's pick B; `AddMenu`): Choose a file…
  copies a file from the computer into wiki/assets; Reuse a file… opens the asset browser in its wiki mode; Build a
  calculator… opens its brief. A file goes in as `![[name]]` on its own line after the caret's line, put into the box itself:
  with a table lined up on screen only (LM-4), a place in the box isn't that place in `text`. Versions sits in
  the line under the title, beside Save as a major version: the page has no row of tools of its own.
- Each HTML piece is wrapped in `data-hide`, not the whole page, so a calculator's caption (the app's words) shows in
  Feedback's picture.
- "wiki: page" (AR-10): each page from the click until its text is read and drawn (`shows`, as the page stays
  mounted from one page to the next).
- WK-1: a `WikiFile` in the box is handed `swapHere`: when a calculator's new picture is swapped in, this page
  changes its own text and saves it through its one saver (`changed`), and `swapWikiFile` leaves it out. Writing the
  open page from outside and then saving raced two saves on one `onDisk` (the fresh-eyes review).
  Build a calculator… opens `CalcHelp` (the brief and the starter file).
