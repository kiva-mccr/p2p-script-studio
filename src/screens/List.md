# `src/screens/List.svelte`

The script list (mock-up 2): every script in the folder with its status, its length (AP-12, board 21), what waits for you (RV-14) and when it was last edited, newest
first; New script; Change folder; Files, to browse every script's files (`SharedFiles.svelte`, AS-1b).

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/list.spec.ts`, `listcache.spec.ts`, `assets.spec.ts`, `shared.spec.ts`,
  `readtime.spec.ts` (length and the mic's ring).
- **Tour:** none.

## Rules and pitfalls

- IM-1: the wiki window is fetched when opened (`{#await import()}`), not with the list.
- A row the pointer rests on is read ahead (`resting`, `readAhead`, TS-3, lib/readahead.md).

- What the list shows comes from `lib/scriptlist.svelte.ts` (AP-40): remembered in this browser, then checked
  against each script's file names and dates, reading only scripts that changed, rows on screen first (an
  IntersectionObserver on each row). Coming back to the window checks again. `aria-busy` on the table is true while
  it checks (tests wait for it). Leaving the list stops the checking, so it doesn't slow the script being opened.
- An empty list says why: no scripts yet, or the picked folder is one script's folder (it holds a `script.md`).
- The "2 missing" beside a script (EX-6) is counted after the list shows, so a big folder isn't held up; a script
  that can't be read shows no count.
- "2 flagged" (AP-9) is counted with the missing files, from the comment notes; flags on deleted rows don't count.
- For me (RV-14, board 43): the labels ("Your review", "N replies", "Sent back to you") are worked out with the
  counts (`lib/forme.ts`), so they appear a moment after the list. History is read only for scripts not approved.
  The All · For me choice is `list-for-me` in localStorage. A branch out for review (HI-4h) gets "Your review ·
  <branch>"; a click on that row chooses the branch (`chooseBranch`) and `arriveOnReview` before the link opens it.
- Last edited shows who saved last, then when (`who` from `lastSave` in lib/folder.ts, read from History's files,
  AP-6); the name is hidden on a narrow window (`data-hide`).
  In the example the time is the newest History entry's (`saved`), so its made-up dates show (KP-81): its files were
  all written a moment ago. A real folder keeps the file's own time, which an outside edit (Notepad) also moves.
- The length is kept as the takes' seconds plus the words in rows with none (`length` in `lib/scriptlist.svelte.ts`),
  so it follows the speaking speed without reading the script again; it matches how Play times it, except holds and
  SB-22's placeholder lengths for rows with no dialogue, which only the open script counts. Beside it, once a row has a take, the mic with its ring
  (#241, `MicRing.svelte`): the ring fills as rows get takes, a gap for each row still to record; whole and
  labelled "recorded" once every row with dialogue or a take has one. Two scripts with the same title can't be told apart by tests: give them others.
- Templates (AP-15, board 67): New script stays one click for a blank script; the arrow beside it opens a menu of the
  templates, then New template. Templates sort last, show "Template" as their status and are left out of For me.
  The menu closes on Escape or a click outside it. **Tests:** `tests/e2e/templates.spec.ts`.
- People (AP-31) opens `People.svelte`, beside Files.
- Wiki (AP-69) opens `WikiWindow.svelte` over the list.
- The gear beside ? (UX-18) opens `Settings.svelte` with `root` = the folder, so Citations shows; no `voiceWpm`, so
  Read time's "Use N" (the open script's takes) doesn't. It is a `.round` button (app.css), like ?. Tests pick it by
  its name, "Settings" (`settings.spec.ts`).
- Published (YT-1): a published row is taller, with the thumbnail, the video's title and date under the script's
  name, a blue Published chip (status only, not a link) and the screen icon (`WatchVideo`) in the thumbnail's top
  corner. The third view, Published, is a grid of the videos, newest first; a card opens its script. The videos come
  from `lib/listvideos.svelte.ts`, after the list shows. The view is kept in `list-for-me` ('' All, '1' For me,
  'published'). A row is a `.line` holding the row's link and the icon side by side. **Tests:** `tests/e2e/publishedlist.spec.ts`.
- A script counts as published whichever branch the video was made from (YT-1c): `isOut` is script.md's status,
  or a video.md that names an open branch (`line`), and then the chip names it. video.md is read only for scripts
  that are published or have open branches (`counts.lines`).
- For me shows `ListReplies.svelte` above the scripts (CM-5); with `list-replies` = 'tab' they move to a fourth
  switch, Replies (view 'replies', counted from the same `Replies`), and 'off' hides them. A kept 'replies' view
  with the tab gone shows For me.
- Archived (AP-80, Kiva's "little icon"): a script with status `archived` is left out of All (and its count), For me
  and Published (`isArchived`). The round archive-box button at the switch's right, shown only when there are some,
  titled "Archived scripts · N", lists them (`shelf`, not kept in this browser); any switch button closes it.
  **Tests:** `tests/e2e/archive.spec.ts`.
- Archived scripts are out of everything but the shelf: For me, the replies (`replies.waiting(kept)`) and the
  "Show all N" count use `kept`, not `scripts` (KP-68).
- Search (IM-2, Kiva's picks 2026-12-18): the box in the bar (`ListFind.svelte`) narrows the table to the scripts
  whose name or rows say the words, the name marked, "N rows" beside it and the first three rows under it
  (`FoundRows.svelte`); the line under the bar says what was found. Nothing found: "No script says …" with Clear the
  search. Not in Published or Replies. **Tests:** `tests/e2e/searchall.spec.ts`.
- Settings and the Files window are fetched when first opened (PF-23, `lib/lazy.ts`): they were most of the start-up
  download. A failed fetch closes the window and says so; the import rule `start-stays-small` (.dependency-cruiser.cjs)
  fails a plain import of either.
