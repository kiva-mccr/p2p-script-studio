# P2P Script Studio roadmap: done steps

The ticked steps of ROADMAP.md, moved here by SM-6 (2026-12-16) under the same headings, so each session reads
less. IDs stay as they were: search here by ID (for example `KP-54`). Open steps, the guardrails and the Decisions
stay in ROADMAP.md; a step ticked there later moves here in the same way.

## Phase 1: script format

- [x] **SF-1** The script format: three-column Markdown (dialogue, on screen, images and files), rows numbered per
  shot, front matter (title, status, authors), asset references. A short spec and one sample script.
  Built: docs/script-format.md and a made-up example (docs/example/). The user picked one section per row
  (`## 1 <!-- id: … -->` with `Dialogue:`, `On screen:`, `Files:` labels) over a Markdown table, which cannot hold
  several paragraphs in a cell. Optional `# ` sections group rows. One folder per script (`script.md`, `assets/`,
  `.studio/`). Row ids keep comments and history attached when rows move; numbers are renumbered on save.
- [x] **SF-2** The folder layout: each save and each comment as its own file, the "… is editing" marker, and how a
  change made outside the app (Notepad, a deleted history folder) is spotted and logged in History.
  Built: docs/studio-folder.md. Files in `.studio/` are written once, never edited (`editing/` aside). Versions
  are full copies with parents and a fingerprint; an entry at most every 5 minutes of editing plus on leaving,
  review, restore and merge (the user agreed). Outside changes and a deleted `.studio/` get their own entries.
  Conflicts (two newest versions, or OneDrive's `script-*.md` copies) are merged row by row. "… is editing"
  refreshes every 30 s and is ignored after 2 min. Comments, replies and suggestions are one file each; resolve,
  accept and reject are new files about them. Your name is typed once per computer.
## Phase 2: the core app

- [x] **AP-1** Set-up: stack, tests, GitHub Pages deploy, CI that skips docs-only pushes.
  Built: Svelte 5 + TypeScript with Vite (picked by default: small and readable; React and plain JS offered);
  Vitest for logic, Playwright for the app in Chromium; tests.yml and deploy.yml skip `.md` and docs-only pushes.
  The browser tests run on 4 machines at once, and a pull request of notes only skips them.
  A placeholder page reads the link (`#/Episode%2003`) through src/lib/route.ts.
- [x] **AP-2** First-time screen: OneDrive set-up instructions ("Add shortcut to My files"), pick the folder,
  remember it.
  Built as mock-up 1 plus what was proposed: a name field (kept in the browser), "Before you start" folded under
  the button, a Chrome-or-Edge note for other browsers, and a "Welcome back" one-click screen when the browser
  asks for permission again. "Change folder" in the header goes back. The user approved building on to an MVP
  (AP-2 to AP-5) unattended, merging once checks pass.
- [x] **AP-3** Open a script from a link.
  Built: `#/<script folder>` opens that script, also straight after set-up; Copy link in the editor; a link to a
  script that is not there says so (renamed, or not synced yet).
- [x] **AP-4** The script list: name, status, last edited by and when.
  Built as mock-up 2: title (or folder name), status dot, when, newest first; New script (makes the folder and a
  `script.md` with one empty row); re-read when the window gets focus. Not yet: "by whom", which needs History's
  files (AP-6). Picking one script's folder by mistake is explained.
- [x] **AP-5** The three-column editor: edit, add, move and remove rows, link assets, autosave.
  Built as mock-up 3, without the Write · Review · History switch and Export until those exist. Sections can be
  renamed, added, moved and deleted. Files: choose a file (copied into `assets/`), paste a link, or describe it.
  Saves 1.5 s after typing stops; adds you to `authors`. Someone else's save shows up on its own; if you had
  changes waiting, it asked "theirs or mine" (replaced by the row-by-row merge in AP-7). No history entries yet (AP-6).
  The column headings stay at the top while scrolling, and there are no browser dialogs: deleting shows Undo,
  messages sit at the bottom of the window; images show a thumbnail in the Images & files column (all asked by
  the user after the MVP).
- [x] **AP-6** History: every save, who and when, what changed, restore; outside changes logged.
  Built as mock-up 5 with a Write · History switch (Review joins it in RV-1). Entries as SF-2 says: at most every 5
  minutes of editing, on leaving the script or opening History, on restore; a new script's first version; a
  script.md that doesn't match the newest version is logged "Changed outside the app". A script with no history
  starts with "History starts here" (wording changed from "started again", since scripts made before AP-6 have
  none). The list now shows who edited last. Not yet: History for comments (RV).
- [x] **AP-7** "… is editing" and conflict resolution: colliding saves shown side by side, pick per row.
  Built as mock-up 6. Saves at the same time are combined row by row (rows matched by id); only a field both people
  changed is shown side by side to pick, then saved as a "merge" version with both as parents. Caught three ways:
  on saving over someone's change, two newest versions on opening, and a OneDrive copy beside script.md (removed
  once combined). "Sam is editing" shows in the header from `.studio/editing/`; a closed laptop's last save is
  credited to its owner. Picks are per field (dialogue, on screen, files), finer than per row.
- [x] **AP-8** Citations (asked by the user): attach a source to what a row says or shows (title, author or
  publisher, link, date), numbered in the row and gathered into a Sources list at the end of the script; exports
  carry them (print, the video description). The format change (SF-1) and the look are agreed before building.
  When built, a "Needs a source" flag (AP-9) clears itself once its row gets a source.
  Mock-up (its own artifact, https://claude.ai/artifact/BGPFAJqbJ4MWWPTWMyQZPz), the user's answers (2026-12-04):
  cite words or a whole row; a source holds title, author, publisher, link, date, an excerpt (text or a picture) and
  an optional note; sources live in the shared wiki (AP-69, one page each under `wiki/sources/`) and are reused
  across rows and scripts; picture credits are sources too. The mark is a team setting, numbers `[1]` by default or
  author and year `[Lima, 2023]`; the Sources list's style is a setting too, APA 7 by default (MLA, Chicago, Plain).
  Print (PDF) has them as an option; subtitles, teleprompter, the video and other exports, and on-screen text leave
  them out. The video description's Sources list is shelved for now.
  Built (2026-12-04) as drawn: Cite on the formatting toolbar (Dialogue, On screen) opens one picker for the wiki
  (Sources, then Wiki pages; + New source saves `wiki/sources/<key>.md` and cites it); the tag `[@key]` (a page:
  `[@wiki/Page#Heading]`) goes after the selected words; the caret in a tag shows its card (Open link, Change source,
  Remove citation); Review shows the marks and the card without buttons. A file's credit: solid quotes beside its × (a red X
  until credited, then a blue check; replaced © on 2026-12-05, the user's pick), then "Credit [1]". Settings › Citations (inside a script) saves `wiki/citations.json` for the team. Print: "Citation
  marks in the text" and "Sources page at the end", both on by default; plain wiki pages left out of print.
  Citations are left out of everything read, counted, timed or exported. Format: docs/wiki.md, docs/script-format.md.
- [x] **AP-9** Flags (asked by the user): a writer flags a row to come back to, with an optional note ("check this
  fact"); flagged rows are marked in the editor, counted in the list, and can be stepped through and cleared. Where
  a flag is stored (in `script.md` or `.studio/`) and the look are agreed before building. Refined (the user
  agreed): built together with AP-8, with a "needs a source" flag that clears itself when a citation is attached,
  so fact-checking is a list to step through. Built as mock-up 22 (the user picked "Build now, as drawn", before
  AP-8, with the suggested choices): flags are `flag` / `unflag` notes in `.studio/comments/`, never in script.md
  (no History version, no clash, not in exports); the flag button under a row's number shows on hover and focus,
  with an optional note and a "Needs a source" quick note; ‹ › above the table steps through them; Review shows them
  without buttons; the list says "2 flagged"; they come first in the check before Approve. "Needs a source" clearing
  itself waits for AP-8.
- [x] **AP-10** Official versions (asked by the user): publish a named, numbered version (v1, v2 …; w1, w2 … since AP-60) from History;
  History shows official versions and folds the small saves between them into one line until opened. Mock-up:
  board 7. Built as drawn (the user picked "Yes, as drawn", not also on Approved): a version of kind `official`
  named by the person; numbers come from publish order. History opens on the newest official version, which is
  compared with the one before it.
- [x] **AP-11** Formatting (asked by the user): bold, italic, underline, strikethrough, links, LaTeX equations and
  clear formatting, from a small toolbar over selected text (and Ctrl+B, I, U, K). Kept as plain marks in
  script.md (`**bold**`, `*italic*`, `<u>underline</u>`, `~~strike~~`, `[link](…)`, `$equation$`), shown as formatting
  when not being typed in. Mock-up: board 8. Built as drawn (the user: "perf"), before RV-2: the toolbar appears
  over selected text; Review and History show formatting too. Equations use KaTeX, loaded only when a script has
  one. Comment quotes are marked with the browser's highlights, so a quote can cross formatting.
- [x] **AP-12** Read time (suggested, the user agreed): the word count as minutes, for each section and the whole
  script, at a speaking speed the person sets. Later feeds the teleprompter (EX-2), SRT (EX-5) and storyboard
  timings (SB-1). The look is agreed before building. Also asked by the user: the script list shows each script's
  length, the read time or, where every row has a take, the recorded voice-over's length.
  Mock-up: board 21, agreed with the extras and one change (the user: top bar "1 of 6 · 0:04/13:42"). Built: each
  section's read time at the right of its title (Write and Review), dialogue only; the top bar shows the whole
  length, "0:25", or with takes "1 of 6 · 0:04/0:25" (since AP-27 "0:04/0:25", beside Saved; the whole is takes plus read time for the rest, as Play times
  it). Settings > Read time sets the speaking speed (− +, 60 to 400, kept in this browser), the same speed as the
  teleprompter, Play and Copy for Teams, and offers "Use N", the takes' average speed. The script list's Length
  column: read time, or the recorded length with a mic once every row has a take.
- [x] **AP-13** Paste a draft (suggested, the user agreed): pasting several paragraphs into Dialogue makes one row
  for each paragraph (drafts written in Word). Built: each line of the pasted text is a paragraph (blank lines and
  spaces around them dropped); the first goes where the cursor is, the others get new rows below, and what followed
  the cursor ends the last one. One line pastes as usual. The Undo bar ("Pasted as n rows.") puts it back.
- [x] **AP-14** Keyboard flow (suggested, the user agreed): Tab between cells, Ctrl+Enter for a new row below,
  Alt+Up / Alt+Down to move a row, so writing never needs the mouse.
  Built: Tab and Shift+Tab go between the text boxes only (section titles, Dialogue, On screen), past the row's
  buttons and files; Ctrl+Enter adds a row below (or a section's first row, from its title) and puts the cursor in it;
  Alt+Up / Alt+Down move the row (or section) and the cursor stays where it was.
- [x] **AP-15** New script from a template (suggested, the user agreed): New script can start as a copy of a script
  the person picks (its sections and rows, not its history or comments). The look is agreed before building.
  Built (board 67, the user's changes: an easy way to make a template, and nothing intrusive): New script stays one
  click; an arrow beside it opens a menu of templates and New template. A template is a script with `template: true`,
  listed last with "Template" as its status, never under For me. Starting from one copies its sections, rows, words
  and the assets/ files the rows use; not History, comments, takes, the plan or credits.
- [x] **AP-16** A better place for the save status (asked by the user: where it sat, between Send for review and
  Export, "felt awkward and not matching"). Three places mocked up (board 17); the user picked A: the status sits
  right after the script's name, like Word and Google Docs. The voice-over total shortens to "3 of 4 · 0:14" and stays
  with the buttons. At 1280 px the bar keeps to one line with Send for review, Play, the total and Export / Share,
  the name shortening with "…"; with "… is editing" as well it wraps to two clean lines rather than squash the name.
- [x] **AP-17** Columns that fold away sideways (asked by the user): each column can be collapsed, so early on the
  dialogue can take more of the screen.
  Built as mock-up 16: a ‹ beside each heading folds that column to a thin strip, whose › brings it back. A folded
  column shows a grey dot on rows with something in it. Any column can fold but the last one open. Remembered in
  this browser for every script, not in the script; Write only (Review, History, print and exports show all three).
- [x] **AP-18** The GitHub side renamed to p2p-script-studio (asked by the user): README, docs, notes and the repo's
  description and links use the app's name and address, not "Internal Script Studio".
  Built: README, roadmap and notes are titled P2P Script Studio, the package is p2p-script-studio, and the app's
  GitHub link points at github.com/kiva-mccr/p2p-script-studio. The user renamed the repository in its settings.
- [x] **AP-19** More files previewed in Images & files (asked by the user): .tif, .svg, .gif, .mp4 and other video,
  audio, .pdf, .docx, .txt, .md, and other useful kinds, shown as a picture, a player or the first lines of text,
  where the browser can draw them. Mock-up 41, agreed as drawn. Built: video shows a still and its length, ▶ plays
  it small in the cell; sound gets a slim player; PDF a picture of page 1 and "Page 1 of N" (pdf.js, fetched only
  when a PDF is shown); Word, .txt, .md, .csv their first 3 lines (Word read with the browser's own unzip); .tif a
  picture (UTIF, fetched only when needed); PowerPoint, Excel, zip and the like, or a video the browser can't play,
  a chip with the kind and size. The same previews on comment files, and Assets thumbnails for .tif, PDF and video.
  Previews are at most 120 px tall.
- [x] **AP-20** First-time screen without OneDrive in its wording (asked by the user): "Pick the shared folder your
  team keeps scripts in", since a team may sync another way.
- [x] **AP-22** Adding sections, smoother (asked by the user): a new section starts empty with "New section" as
  grey stand-in text, like the empty cells, not as real text; an emptied section is removed only once the cursor
  leaves its box, never while still typing in it; and the section button adds the section right after the box the
  cursor is in, or at the end when no box is in use. Built: the new section takes the cursor; from a section's title
  it goes after that section's rows; it gets an empty row only when no rows follow it.
- [x] **AP-23** Named links with a preview (asked by the user): a pasted link can be given a name, shown instead of
  the address, and shows a preview of the page. Mock-up first; goes with AP-19. Built as agreed (Kiva, 2026-12-10,
  "name and site", https://claude.ai/artifact/K4cEWcAnKApWeAUe2KqWDo): no page preview (the app loads no other site);
  a link shows its name and site, the pencil renames it, a link with no name drops the https://. Kept as `[name](link)`.
- [x] **AP-25** Saving when the browser takes back access (a bug the user hit: "Couldn't save, trying again").
  Chrome and Edge take back the OK to edit the folder after the tab has been in the background a while, and only a
  click can ask again, so the retries never worked. Mock-up 18, option A: the status says "Not saved: the browser
  needs your OK to edit the folder" with an Allow editing button; once allowed, what was typed meanwhile is saved.
  Also shown by the 5 s check and on coming back to the tab. Other failed saves still retry.
- [x] **AP-24** A planning panel (asked by the user): a fold-out panel at the side of Write, opened by a small arrow
  labelled "Planning", for notes, outlining and the script's learning goals. Kept with the script. Mock-up first.
  Built as mock-up 23 with the suggested choices (the user: "Love it"): `plan.md` beside script.md, saved 1.5 s
  after typing and checked every 5 s like the script, two saves at once keep both (theirs' new lines after yours);
  no History versions, not in exports. A tab on the right edge of Write and Review; the 380 px panel pushes the
  columns narrower (in Review at 1280 px the comments then move under the script). One text box with the cells'
  formatting plus bullets, numbers and tick boxes; open or closed is remembered by the browser.
- [x] **AP-27** A folder icon, and the length beside Saved (asked by the user: the length "feels weird behind the
  buttons"). Mock-up 30, option A, with one change (the user: drop the "1 of 5", it wastes space). Built: the folder
  name in the top bar is a folder icon back to the list ("Back to <folder>" on hover and for screen readers); the
  length follows the save status as one grey line, "Saved · 0:25", or with takes "Saved · 0:04/0:25", and steps
  aside while a red save message shows.
- [x] **AP-29** Numbered lists that renumber themselves (asked by the user). Mock-up 40, agreed as drawn. Built: in
  the planning panel and in Dialogue and On screen, numbered lines that touch are one list and count on from its
  first line's number after every change (Enter, Delete, Backspace, cut, paste, the list button); a blank or plain
  line ends a list. Enter in the middle of a list line splits it into two items; Backspace just after a list mark
  takes the mark off. Ctrl+Z undoes the renumbering, then the change. Cells get this for lists typed by hand, with no
  list buttons. Not in this step: lists inside lists, letters or Roman numerals.
- [x] **AP-31** Credits and contacts (asked by the user): the people who work on the scripts are kept once for the
  whole folder, each with their contact details, so the team always knows where to find someone; each script's
  credits pick from them and only add a short blurb on what that person did on it or their role, so the credits stay
  accurate. Anyone can add and edit. Mock-up 50, agreed with contact details cut to email and LinkedIn (no phone).
  Built: ⋯ › Credits in a script, People on the script list; people in the folder's `.studio/people/` (written once,
  newest counts), a script's credits a `credits:` line in its front matter, combined person by person when two save at
  once. A new person's first blurb becomes their usual role. Print (after the rows), Fountain and Final Draft (title
  page) and Copy for Teams carry names and blurbs, never contacts; one export switch leaves them out. Not in this
  step: renaming a person (a typo means removing and adding again once no script credits them).
- [x] **AP-30** Turn a row into a section and back (asked by the user, first in the round): a row can become a
  section heading where it is, and a section a row, without reaching for "+ Add section" at the bottom of a long
  script. Mock-up 39 with the suggested choices, the buttons grey like the other tools (the user). Built: a § row tool
  under the flag and a ¶ beside a section's ↑ ↓ ×; the title is the dialogue as plain text, On screen and files stay
  in a row under it; the row's take, flag and comments are put away as a delete would; each goes through the Undo bar.- [x] **AP-80** An Archived status (Kiva, 2026-12-17: "Can we add an archive script status?"; mock-up
  https://claude.ai/artifact/X3VjAvFqJW8LFgxxsf8q9e). Kiva's picks: the little archive icon ("just alil archived icon
  to be out of the way") and read-only until Unarchive. ⋯ › Archive script sets `status: archived` with a History
  entry "Archived" that keeps the status it had (`was`); ⋯ › Unarchive, or the grey bar's Unarchive, puts it back
  ("Unarchived", no new version). The top bar reads "Archived · Dec 17". On the list archived scripts leave All, For
  me and Published; a small round archive-box icon at the switch's right ("Archived scripts · 2" on hover), shown only
  when there are some, lists them. Built 2026-12-17.

## Phase 3: review

- [x] **RV-1** Comments on a row or a selection, reply, resolve.
  Built as mock-up 4, without suggestions (RV-2) and Approve / Send back (RV-3). A Review tab, with the number of
  open comments, shows the script to read and the comments beside it; quotes are marked in their cells. Resolved
  comments fold under "Resolved" and can be reopened. Not yet: comments in History.
  Issue #214 (the user, 2026-11-16, fixed 2026-11-18): things that open in Review jumped in and pushed the page down
  at once. The comment box, a reply box, On hold, Resolved (also in Write's Comments), the review note and rows shown
  again (Only changed rows off) now grow into place in 0.18 s (`grow`, `lib/slide.ts`); none with reduced motion.
- [x] **RV-2** Suggestions: accept or reject.
  Built as mock-up 4: select text, Suggest a change (starts from the selected words); the card says "Replace … with
  …" with Accept, Reject and Reply. Accepting changes the script; a decision stays in place with Undo. The old words
  are struck through in the script; the new ones show in the card, not inline. A suggestion on text that has since
  changed is not applied (a message says to change it in Write). Not on Images & files.
- [x] **RV-3** Status: Draft, In review, Approved; Approve and Send back to writer.
  Built as mock-up 4: Send for review (in Write, when not in review; only in Write, asked by the user), and in Review, Send back to writer and Approve. The
  status is the script's `status:` and each change is saved at once with a History entry ("Sent for review",
  "Approved", "Sent back to writer"). Anyone can press them (roles on trust).
- [x] **RV-4** Changed since last review (suggested, the user agreed): Review marks the rows edited since the
  script was last sent for review or approved, so a reviewer rereads only those.
  Built as mock-up 28 (the user agreed, with all suggested choices and their own switch): compared with the version
  from when the last review ended (Sent back to writer or Approved), since comparing with the last send would mark
  nothing on a second round. Changed rows get a blue bar and "Changed" or "New"; a removed row stays as one grey
  struck line; a moved row is not marked. A bar above the script: "What's changed" (on by default, the reviewer can
  turn it off; remembered), the count and since when, "Only changed rows" (folds each unchanged run to one line) and
  "Show the edits" (old text struck above the new, as in History; off at first, remembered). No marks on a first
  review; marks last until the next Sent back or Approve.
- [x] **RV-5** A check before Approve (suggested, the user agreed): Approve shows what is still open (comments,
  suggestions, and once built, flags and rows without a source) as a warning in the page, never a block.
  Built as mock-up 20 (the user agreed, with both suggested choices): with something open, Approve opens a panel
  under it listing each open comment and suggestion and the missing files (one line); a line goes to it, Keep
  reviewing or Esc closes, Approve anyway approves and History says "Approved, N still open". Nothing open: Approve
  approves at once, as before. Flags joined the list with AP-9; sources join it when AP-8 is built.
- [x] **RV-6** Comments in History (suggested, the user agreed; left out of RV-1): a version shows the comments
  made on it, so it is clear why a line changed. Built as board 48 ("looks good", every suggested choice): each
  comment and suggestion shows once, under the first change to its cell made after it, else at the bottom of the
  version current when it was made ("Comments on this version, nothing changed for them yet"). An accepted
  suggestion names itself in its change's header. The version list says "· 2 comments". Read-only: the state
  (Open, Resolved by Sam, Accepted by Sam), replies folded behind "1 reply", files as in Review, "Open in Review" on
  an open one; deleted ones left out, edited ones show their newest text. An official version gathers the comments
  of the saves folded under it. No switch to hide them. Worked out each time, nothing stored.
- [x] **RV-7** Edit your own comments and suggestions (asked by the user). `.studio/` files are written once, so
  an edit is a new note that replaces the old one. Mock-up: board 24, built as drawn ("Looks perfect", every
  suggestion taken): Edit and Delete only on what you wrote (comments, replies, suggestions), only while it is open
  (not resolved, accepted or rejected); Edit opens the box in place (Save, Cancel, Esc); an edited one shows
  "edited" after its time, the old text kept in its file but not shown; Delete has no dialog, the card becomes
  "… deleted. Undo" until Review is left, and a deleted comment takes its replies. Kept as `edit`, `delete` and
  `undelete` notes; only the author's count. Files on comments (RV-11) are to show in the same edit box.
- [x] **RV-8** A note with Send for review (asked by the user): a box to tell the reviewers what to look for; shown
  to them in Review and kept in History with the status change. The user's design note: the same style as the
  check before Approve (RV-5, board 20), a small panel that opens under the button, with the note box in it.
  Built as mock-up 26 (the user agreed, with all suggested choices): Send for review always opens the panel; the note
  is optional; Cancel or Esc closes it and keeps what was typed. Reviewers see it at the top of Review while it is in
  review (Hide folds it to "Sam's note"); History shows it under "Sent for review", in that entry's `message`. Not on
  Send back to writer for now.
- [x] **RV-9** Send for review makes a version (asked by the user): sending for review publishes the script as the
  next official version (AP-10), or keeps the current version when nothing has changed since it. Built as mock-up 51
  (the user agreed, with every suggested choice, and asked that a version published by hand and then sent with no
  changes is never made twice): the send panel says "It becomes v3 in History." or "Still v2: nothing has changed
  since it."; the version is named "Sent for review" (no name box), its note shown with it; one count with versions
  published by hand; one History line ("v3 · Sent for review"), and a send that made none shows as "Sent for review
  (still v2)". Kept as the send's own `review` entry with `official: true`. "Nothing changed" leaves out the status
  and authors lines, so print and exports also keep "v2" after an approve. Approve and Send back make no version.
- [x] **RV-10** A shared link opens in Review (asked by the user): a link sent to someone opens the script on the
  Review tab by default (Copy link, and the Teams embed of EX-10). Built: shared links end in `?review`; the app opens
  Review and drops the mark from the address, so a reload after moving to Write stays in Write.
- [x] **RV-11** Files on comments (asked by the user): a reviewer can attach files to a comment, kept in the script's
  folder. Built as mock-up 25 (the user agreed "Yes, as drawn", with every suggested choice): Attach file in the
  comment and reply boxes, plus dropping files and pasting a screenshot; × takes one off before sending; a comment
  or reply can be only files. Not on suggestions. Kept in `.studio/files/<note id>/`, written once and never
  deleted (not in assets/, so never on the Assets tab or counted missing); 50 MB a file, with a message saying to
  use a OneDrive link instead. Cards show images as a small preview and other files as a chip with the size;
  clicking opens it in a new tab (Word and the like download). Editing your own (RV-7) can take files off or add
  new ones. Left out as agreed: a "Use in script" button (idea below).
## Phase 4: exports

- [x] **EX-1** PDF: the three-column print version. Mock-up: board 9, built as drawn ("Yes, as drawn"): a Print
  button opens the browser's print window, where "Save as PDF" makes the PDF (no PDF library). Portrait, image
  previews beside file names, no comments; headings repeat on every page, rows never split, footer with page N of M.
  The version shows "v3" only while the script is still that official version, else "Draft". Asked while building:
  Print's choices, remembered: a blank Notes column on each row and a lined Notes space at the end (the user picked
  both, for notes during production), and a text size slider (60 to 140%).
- [x] **EX-2** Teleprompter view. Refined (the user agreed): scrolls at the read time speed (AP-12), with a mirror
  switch. Mock-up: board 10, built as drawn ("Yes, as drawn"): a Teleprompter button opens it full screen; the
  dialogue big, sections small, a marker a third of the way down; Start/Pause, speed in words a minute (150 to
  start, kept for AP-12 to share), text size, Mirror, On-screen cues, time left; Space, ↑ ↓, Esc. Following your
  voice is EX-8.
- [x] **EX-8** Teleprompter follows your voice (asked by the user): a "Follow my voice" switch; Whisper in the
  browser (as CC-1, nothing uploaded) hears the microphone, matches the words to the script and keeps the line
  being read at the marker; waits on pauses, copes with skipped or ad-libbed lines. A one-time model download
  (about 40 to 80 MB) and about a second of lag on an ordinary laptop. Built after EX-2. Mock-up: board 10, built
  as drawn (the user: "looks good"): whisper-base.en (about 75 MB at 8 bits) through transformers.js in a worker,
  the last 4 s heard about once a second, matched to the script by its last 8 words; download progress, a
  Listening dot, plain messages for a blocked microphone or a failed download. The user tried it: works on
  desktop, didn't move on a phone; asked for each word to grey out once said (done, also with Start). For phones:
  the sound is resumed and resampled, and a Whisper that stops working says so. Still didn't follow on a Pixel 8
  in Chrome; shelved by the user as a bug (issue #24).
- [x] **EX-12** Follow my voice feels slow (asked by the user). Found: mostly Whisper itself (it always works through
  30 s of sound, on one core); the 1 s steps added about half a second, the matching 0.03 ms, and the marker stopped
  between hearings. Agreed with the user (no mock-up, nothing new to see): Moonshine instead of Whisper, on the
  graphics card (WebGPU) where there is one, otherwise the processor; hearings as soon as the last is done (up to 4 a
  second); between hearings the marker keeps going at the pace learnt from the voice, up to 4 words on. The user is
  to read a page aloud to check accuracy; if Moonshine mishears more, go back to Whisper on WebGPU. Issue #24.
  The user tried it: "much better", but it skipped ahead on repeated "The …" sentences, jumped instead of gliding,
  and the scroll bar did nothing. Polished: a far place needs 4 words and two hearings in a row; the marker follows
  a line fitted to the last 4 s heard, smoothly; the page behind loses its scroll bar, the teleprompter shows its own.
- [x] **EX-13** A speed limit for Follow my voice (asked by the user): while following, the teleprompter never moves
  faster than the words a minute set for playing it, so a mishearing or a jump ahead can't race the text away.
  Built (2026-12-10): `move` in lib/follow.ts takes the set speed as a limit going forward; a skipped line is caught
  up at that speed. Going back is not limited. The feel is the user's to judge (speech can't run in a test browser).
- [x] **EX-15** Print: notes on every page (asked by the user). Mock-up: board 42, built as drawn ("go ahead"):
  "Notes space at the end" became "Notes lines on every page"; the lines sit at the foot of every printed page,
  above the footer (on the last page too), with a small "Notes" heading, full page width; 4 lines to start, − / +
  for 2 to 8, remembered. Printed as a fixed block Chrome repeats on each page, with a table footer as tall keeping
  the rows clear of it. Issue #356 (2026-11-20): Chrome stops repeating a table footer taller than a quarter of the
  page, so 5 or more lines in landscape (or 8 at a bigger text size) printed over the rows; the room is now the rows'
  bottom padding, cloned onto every page. The preview became one page at the paper's shape, the lines at its foot and
  the rows scrolling in what they leave.
- [x] **EX-16** Print: collapse columns (asked by the user): choose which of the three columns print (for example the
  dialogue only, or no Images & files), and the rest widen to fill the page; kept with Print's other choices. Mock-up:
  board 38, built as drawn: "Columns to print" ticks at the top of Print's settings, all on by default; the last one
  can't be unticked. The user's widening rule: the first column unticked gives its room to Dialogue, the next to the
  Notes column, in turns (no Notes column: all to Dialogue; Dialogue hidden: to Notes, or else the first column left).
  # and section headings always print; a row's grey note goes in the first column that prints.
- [x] **EX-18** Print: landscape or portrait (asked by the user): a choice in Print's settings for the page's
  orientation, kept with Print's other choices; landscape gives the columns more room. Mock-up: board 47, built as
  drawn ("looks perfect"): "Page: Portrait / Landscape" at the top of Print's settings, portrait by default. The app
  sets the page (`@page size`), so the print window opens turned and Chrome hides its own Layout choice. Same text
  size, wider columns, fewer rows a page; the preview is drawn at the printed width and shrunk to fit.
- [x] **EX-3** Fountain (Trelby and other screenplay programs). Mock-up: board 11, built as drawn, under a new
  Export button (asked by the user: "an export button, that holds print, .fountain, and anything else we add");
  the ⋯ menu keeps Teleprompter and Copy link. A section is a scene heading (`.TITLE`), NARRATOR speaks the
  dialogue, the On screen column is the action, row numbers, notes and files are `[[notes]]`; the title page has
  the authors and "Draft date: v3 · Approved · date".
- [x] **EX-4** Final Draft (.fdx). Built without a mock-up (the user: "for now just get the functionality in
  place"), in the Export menu, laid out as EX-3: sections are scene headings, the On screen column is action,
  NARRATOR speaks the dialogue; the row number, note and files are a General paragraph above each row (Final
  Draft's own notes are pinned to character positions); bold, italic and underline carry over; the title page has
  the title, authors and "v3 · Approved · date".
- [x] **EX-6** Asset list (suggested, the user agreed): every file, link and "still to find" note across the rows in
  one list, with missing files marked, and a count of what is missing in the script list. The look is agreed before
  building. Mock-up: board 12, built as drawn, as an Assets tab beside History (the user's choice) with a red
  count; grouped missing, still to find, then the rest, or by row under the sections ("Order", remembered); each
  asset once with its rows, which jump to Write; the script list shows "2 missing". Links aren't checked online.
- [x] **EX-7** Exports carry the version (suggested, the user agreed): every export is stamped with the official
  version and the status ("v2 · Approved", else "Draft"), as print (EX-1) already is, so nobody records from a draft.
  Done along the way: print, Fountain and Final Draft all use `version()` in the Editor; later exports must too.
- [x] **EX-9** Export preview and settings (asked by the user; board 27, agreed as drawn): each item under Export
  opens an export screen in place of the script: formats on the left, the real result in the middle (the print page,
  the Fountain file beside a screenplay look, Final Draft's look, the joined voice-over with its rows), settings and
  Print… or Save on the right. New settings: the speaker's name and sections as scene headings for Fountain and Final
  Draft, row numbers and files as notes; for voice-over half a second between takes and silence for rows with no
  take. Defaults are what the exports did before; settings are remembered in this browser.
- [x] **EX-10** Export becomes Export / Share (asked by the user; board 15, agreed as drawn): Share on top (Copy link,
  moved in from the ⋯ menu, and Copy for Teams), the exports below. Copy for Teams puts a formatted message on the
  clipboard (plain text too): the title as a link, status, version when official, rows, read-aloud time, who edited
  last and when, open comments, voice-over progress, and an Open in Script Studio link. A snapshot; a live Teams
  preview card would need a server.
- [x] **EX-11** Voice-over as one file (asked by the user, needed for their work): Export > Voice-over (.wav) joins
  every row's take in row order into one WAV (the user's choice over a file per row), 48 kHz mono, with no gap
  between takes. Rows with no take are left out, and the page says how many. Built without a mock-up. Open question
  from the user, to talk through: .wav or .mp3? (WAV is what editors take without loss; MP3 is about a tenth of
  the size but needs an encoder in the app.)

- [x] **EX-34** Fountain's two previews scroll together (asked by the user, 2026-12-19: "have them scroll together
  in unison with their format speeds"). Mock-up https://claude.ai/artifact/RDTZCeNnd8bMdYwQgScZtT; the user picked
  "Row by row" over "Same percentage down": scrolling the file or the look puts the other at the same row, the same
  share through it (lib/together.ts; the file is drawn in `fountainPieces`, one per scene). No library matches by row.

- [x] **EX-35** Subtitle steps in the Resolve / Premiere directions (asked by the user, 2026-12-19: "in the resolve
  directions could it include importing subtitles"). Mock-up https://claude.ai/artifact/KgmkdiNtdK3QidMkuvet3C; the
  user picked "Tick it by default": "Dialogue as captions (.srt)" starts ticked (a browser that kept it off is ticked
  once, `export-edit-srt`), and Opening it and How to open.txt give the subtitle step for Resolve and Premiere.
  Text only, no library.

## Phase 5: later (asked by the user; mock-ups agreed before any of these is built)

- [x] **HI-2** A graph view of the changes: versions as a timeline or tree, showing who changed what and where two
  saves were combined. Built as HI-4's timeline at the top of History.
- [x] **HI-4** Branching versions (asked by the user, 2026-12-09: "clean up the version system and make it capable of
  handling multiple branches like a timeline branching out from the center, able to go into a branch and make a node
  that pulls from others", and "any time a different line is first affected to be a node"). Takes in HI-2 (the graph
  is History's view). Mock-up agreed 2026-12-09 ("Looks good, ready to implement"):
  https://claude.ai/artifact/PPCoEAeVVXPHxH1QSiqRCk. What is there today: a version is
  a whole copy with `parents` (git's commit), `heads` and `ancestor` (branch tips and the merge base) and the
  row-by-row merge (lib/merge.ts) exist, but every entry's parent is the newest, so History is one line. Missing: a
  branch's name and who made it, a working copy and change files per branch (script.md stays the main line), a node
  per row first touched (today: every 5 minutes), and a join that takes cells from several dots into one node with
  as many parents.
  The agreed design (the user, 2026-12-08 and 09), all playable in the mock-up:
  - The timeline is straight lanes, left to right. The main line is the review line: nobody types on it, every
    script has at least one working branch, a branch lands on it when sent for review (r) and an approval is marked
    there (ap). A comment stays in its branch and follows its row when the row is joined elsewhere.
  - One rule for the dots. A click lights a dot, a click on a lit dot turns it off; the committed dot (the newest of
    the branch last worked on) starts lit. The oldest lit dot is the base, with a double ring; dragging the ring onto
    another dot makes that one the base (the old one goes dark), with a ring following the pointer and the result
    previewed live. The other lit dots are what can be taken from. There is no separate "you are here".
  - A base at the newest dot of any open branch joins onto that branch; anywhere else (an older dot, the main line,
    a closed branch) it starts a new branch. One lit dot that is not a newest dot lights Split Off and previews the
    new branch.
  - Below the timeline, the script at the base with every differing cell of Dialogue, On screen and Files laid out
    as each lit dot has it (words added and dropped marked, files as thumbnails), taken column by column. What was
    taken from a dot is remembered if the dot is turned off and on again, until a join, an edit or Clear. Join Lines
    lights only once a cell is taken; too early it shakes and a notice says what is missing. "Close the branches I
    took from" makes branches grow together.
  - Buttons: Return (one step back, as many times as there were steps), Join Lines, Split Off. One short line under
    the heading says the next step.
  - Drawing: the preview is one more dot, dashed, drawn by the same code as a real one. Lines that cross without a
    node hop over each other with a thin white edge. Once a closed branch has ended, the branches outside it move a
    lane in with a bend. A long history squeezes its older part on the left. Room for the preview is always held, so
    nothing shifts under the pointer. A join draws its lines in, pops and flashes the changed rows.
  - A miniplayer of the timeline floats at the bottom, folded to its name and links while the timeline is on screen;
    "Back to the lines" lands the changed rows mid-window, and a link that leads nowhere new shakes.
  Stages (each agreed before it starts): HI-4a the timeline in History, read-only, as tested functions (nothing
  stored changes); HI-4b lighting, the base, taking cells and Join Lines (a version with several parents, as merges
  already are); HI-4c branches that hold their own text (Split Off, working in one, closing one: a change to what
  the folder stores, options to the user first; after CR-8's script session); HI-4d review on the main line and
  comments following their row. Settled 2026-12-09: one dot per row first changed; a Files cell is taken whole.
  Building waited for the rebuild of the core; the user said to start 2026-12-09.
  - [x] **HI-4a** built 2026-12-09: the timeline at the top of History (lib/tree.ts, screens/HistoryTree.svelte), the
    newest 40 versions, read-only; a click picks a version. Lines come from today's files: official versions on the
    main line, saves on the working line, a save made at the same time on its own line until merged. Not in it yet:
    lighting several dots, the base, Return / Join Lines / Split Off, the preview, the miniplayer, named branches.
  - HI-4b, first part, built 2026-12-09: one dot per row first changed (the user's pick on a card; a Files cell is
    taken whole, also picked): saves that changed only rows their dot already changed fold into it (`fold`, lib/tree.ts).
  - [x] **HI-4b** built 2026-12-09: a click lights a dot or turns it off, the first lit is the base (double ring,
    dragged onto another dot with a ring following the pointer), Return steps back; with more lit, the rows that differ
    are laid out per cell (lib/joining.ts, screens/HistoryJoin.svelte), picks kept by words and source; Join Lines
    writes the newest save with the taken cells as a `merge` version made from all of them, with Undo, previewed in
    dashes; with nothing to join it shakes and says why. Join Lines works only with the base on the newest save until
    branches hold their own text (HI-4c). Not in it: Split Off and its preview, joining onto a new branch, the join
    animation, the miniplayer, rows only another version has, thumbnails in a Files cell.
  - HI-4c, first part, built 2026-12-09 (the user's picks on cards: a working copy per branch; script.md stays the
    first working branch, nothing existing moved; Split Off asks for a name; a click on a line's name goes into it):
    lib/branches.ts, `.studio/branches/` (docs/studio-folder.md). Split Off from one lit dot that is not the newest
    of its line, previewed as a new line; saving, the keeper and "… is editing" per working copy; versions name
    their branch; the top bar names the branch. Not in it (the second part): joining onto any open branch, a new
    branch from a join on an older dot, closing and renaming a branch. Review and the tab counts in a branch wait
    for HI-4d.
  - [x] **HI-4c**, second part, built 2026-12-09: a join lands where the base is: at the newest version of an open
    branch it joins onto that branch (the script opens there, then the join is made), anywhere else it starts a new
    branch, named first (the user's pick on a card, as for Split Off), previewed on its own line. "Close the
    branches I took from" closes the named branches whose newest version a cell came from (a new record; Undo opens
    them again); a closed branch ends on the timeline and cannot be gone into. Not built: renaming a branch, the
    join animation, the miniplayer, thumbnails in a Files cell (unranked, with HI-4d next).
  - HI-4d, first part, built 2026-12-09 (the user's picks on cards: one branch out for review at a time; in another
    branch Review shows a strip with a button into the branch that was sent; a comment stays in its branch and
    follows a joined row). The reading side: the top bar names the branch out for review, Send for review waits
    meanwhile, Review's strip (screens/ReviewElsewhere.svelte), the tab counts, "what's changed" and "since your
    last visit" per branch (`recentVersions` with a branch, `ofBranch`, `outForReview`, lib/history.ts), History's
    pills say "from …" and the line out says "in review", a new branch starts as a draft. Not in it (the second
    part): comments per branch that follow a joined row. The script list's "For me" listing a branch out for review
    became HI-4h.
  - [x] **HI-4d**, second part, built 2026-12-09: a comment or suggestion carries the branch it was made in and
    shows only there (`notesIn`, lib/comments.ts); a join that takes a cell from another branch writes a `follow`
    for each open comment on it (lib/comealong.ts), shown with a "from …" chip; Undo, or replacing its words in
    that branch, writes an `unfollow` (docs/studio-folder.md). Found on the way (unranked): two
    `listNotes` at once could drop a just-written note from one answer until the next check (fixed 2026-12-10, easy
    win 1, lib/comments.md); flags
    per branch; History placing a branch's comments only on its own versions.
  - [x] **HI-4e**, built 2026-12-09 (the user: "the current one isn't clear enough"; option A of three on a card):
    the version shown in History's timeline is a dot twice the size in its line's colour, with a white centre,
    inside a wider yellow ring; an official version's pill keeps its own colours, a size up, with a thick border in
    its line's colour (option C, the user's pick: "revisions need an equivalent").
  - [x] **HI-4f**, built 2026-12-10 (the join animation; option A of three on the mock-up,
    https://claude.ai/artifact/XZsBDf3iLhnTULvC1fdJwm): Join Lines first plays the join on the previewed timeline, each
    line taken from glides into the new dot's line and fades, then the new dot pops in, solid, as "joined" (about
    0.75 s), and the join is made. Nothing moves, and nothing waits, when the computer asks for less motion. No
    library: CSS keyframes (`tree.ts` `glides` says what moves).
  - [x] **HI-4g**, built 2026-12-10 (renaming a branch; option A of two on the mock-up,
    https://claude.ai/artifact/Q9ZFVxJQ7ZcXQguYHJzmGS): a pencil shows on hover beside an open branch's name on
    History's timeline; a click turns the name into a field, Enter (or leaving it) keeps, Esc puts the old one back.
    The rename is one more branch record (`renamed`: who and the old name), offered back with Undo; the top bar
    follows. Closed branches and the working line keep their names. No library: a plain input.
  - [x] **HI-4h**, built 2026-12-10 (option A of the mock-up, https://claude.ai/artifact/3C8wuJU5S4aCz2CWTwA9kZ): a
    branch someone else sent for review shows on its script's row in the script list as "Your review · <branch>",
    counts in For me, and the row opens the script in that branch, on Review (`branch` in lib/forme.ts). No library:
    a few lines on what the list already reads.
  - [x] **HI-4i**, built 2026-12-11 (a side idea; the user's go on the five-line plan, tonight-more plan 2): a flag
    set in a branch stays in it, like a comment: a `flag` or `unflag` names its branch (`""` for script.md), and when
    a join takes any cell of a flagged row it follows the row with a `follow` note (lib/comealong.ts); the join's
    Undo takes it back. Flags written before name no branch and stay every branch's. No library: our own note format.
  - [x] **HI-4j**, built 2026-12-11 (Kiva couldn't split off from a clicked tick; the user's pick on the card): with
    one dot clicked on the timeline and nothing taken, Split Off starts from that dot (it becomes the base; Return goes
    back; Cancel puts the base back); HI-4k lifted the newest-dot rule. No library: one line in History.
  - [x] **HI-4k**, built 2026-12-11 (Kiva: "split off at the end of a line to make a new named pass so it is easy to
    go back to the last one"; Go on the five-line plan): Split Off also starts from the newest save of a line, as a
    new named branch; the old line stays open. No library: the existing branches, one condition in History.
  - [x] **HI-5**, built 2026-12-10 (the user: "any stylizing changes of video/timeline editing/settings just appear
    as little dashes"; option A of the mock-up, https://claude.ai/artifact/P1ktspLKEX5DiZWevuj97S): a save that only
    changed how the video looks (a video's cut, speed, mute, reverse or crop, a row's storyboard timeline, the shape
    or the text over the preview) is a tick across its line in about a quarter of a dot's room, with no label; its
    note (what, who, when) shows on hover or keyboard focus, and a click lights it like a dot. The Versions list
    titles it by what it did ("Cut the video in row 3"; the user's pick of three), and a settings save now lists
    its change. Not picked: dashes along the line, one tick for a run. No library: gitgraph.js is unkept (2022);
    Mermaid, d3-dag and vis-timeline would each replace the timeline's own drawing (lib/styled.md, lib/tree.md).
  - [x] **HI-5a**, built 2026-12-10 (found checking HI-5 live): picked, a tick was drawn as the big ringed base dot
    (40 px across) 18 px after the dot before it, and covered that dot. Kiva picked option C of the mock-up,
    https://claude.ai/artifact/H1eCbvoHU46ZDCxvzjLJFq: a picked tick stays a bar, thicker, with a thinner yellow ring,
    taller as the base; no spacing changes. Not picked: more room for every tick, room only while picked. No
    library: a few lines of CSS.
  - [x] **HI-6** Zoom in History's timeline, built 2026-12-11 (asked by Kiva: "we need zoom navigating in the
    history timeline", then "I want 2D drag navigation controls and smooth zoom where you are looking"; mock-up
    https://claude.ai/artifact/SNefW8gii6byhDt9nuG8FW, take 2): a drag on the timeline's empty space moves it any way,
    the wheel or a pinch zooms smoothly round the pointer (up to 8×), − + Fit glide; places spread with the zoom while
    dots and text grow a little, twice their size at the most (Kiva's "alil of A alil of B", then 2×). Clicks, the
    base's drag and renaming work as before. Not picked: the video timeline's stepped zoom (take 1), dots and text
    kept their size, everything magnified like a map. Library: d3-zoom (lib/panzoom.svelte.md).
  - [x] **HI-8** Fewer labels on History's timeline, built 2026-12-14 (Kiva: "every single point have a piece of text
    below it feels crowded", "especially when zoomed out"; mock-up https://claude.ai/artifact/5AJpZAUuugK3Uj6KPNqHeK):
    a dot's rows show only where the label has clear room on its line, the base, lit, official and newest dots first,
    then the newest back; zoom in and more appear; the rest show while the pointer or keyboard is on their dot. The
    label under a lit dot sits below its yellow ring (Kiva: "the Row label is occluding the yellow dot highlight").
    Also fixes zoomed-in labels running into each other. Not picked: labels only on hover (A), one line under the
    box (C). No library fits (labella moves labels with leader lines and is stale): `roomFor` in lib/tree.ts.
  - [x] **HI-9** Delete a version or branch you just made, built 2026-12-14 (Kiva: "I want to be able to delete a node
    I just made, like when I start a branch", "for any node or branch which has no changes yet", "essentially if
    nothing differs from base and isn't a status change"; mock-up https://claude.ai/artifact/Kz5X1LitEGe8mmgYbqhjEg):
    a branch holding only its Split off dot has a bin beside its pencil; any version whose text is the one it was made
    from's, that isn't a send, approval, published video or start, and that nothing is built on yet, has Delete this
    version beside Restore. Undo brings it back. A branch deleted while you are in it takes you to the line it came
    from. Not picked: deleting a newest save that changed something (Restore already undoes one). No library: our own
    folder format (a `removed` branch record; the version's file removed, written back by Undo).
- [x] **SB-1** Animatic / storyboard timeline: the rows' images laid out in order along a timeline, with timings.
  More from the user: a timeline view on the Write page, at the very bottom of the script while editing or
  reviewing, and locked to the bottom of the screen while the script plays (AU-2). Later it holds the photos of a
  storyboard column, collaged and in sequence, and can be output as an .mp4 or another video format. Mock-up first.
  Brief from the user's answers (2026-11-14; SB-1 goes last in the queue):
  - For everyone: another way to see what's happening, closer to the final video, and a rough template to hand to
    the filmmakers. Replacing other tools (PowerPoint storyboards, rough cuts) maybe much later.
  - Lives in the Write tab. Reviewers can comment on it (in Review).
  - Big blocks for sections, small blocks for rows inside them. Each row's pictures are ones the person picks with a
    collage / sequence tool: collage shows them side by side at once, sequence one after another within the row's
    time. Dialogue shows only on hover. Voice-over takes show as a waveform.
  - Timing comes from the take's length, or reading time without a take; no dragging edges. Pauses ("hold 2 s") and
    placeholders of a given length can be inserted.
  - Mostly view only, made from the script and the voice-over: no reordering; the only choices are timing (pauses,
    placeholders) and the pictures. Clicking a block jumps to its row (play from there like the script, maybe).
  - Playing shows a small video preview in the bottom right that can be maximised, moving with the script's and the
    timeline's stepping and playing.
  - Where the picks are kept: the user leans to a fourth column but worries it crowds the page; suggested instead,
    picks come from (and add to) the row's Files and are kept with the row, so the three columns stay. The user
    agreed ("I like it"), adding: files added only for the timeline are shown minimised in the Files column, so they
    don't take up space. It changes the script format (SF), agreed in the mock-up before building.
  - Shelved for later: captions and transitions in the .mp4 (a toggle, not a priority); EX-19's export details.
  Mock-up: board 63, agreed (2026-11-14): choices 1 to 8 as drawn, with these from the user:
  - Under the last row in Write, hideable; pinned to the bottom of the screen while playing, the preview (16:9,
    320 px, ⤢ to enlarge) above its right end. Tracks: sections, rows (number and pictures), voice-over waveform; a
    row with no take gets its read time and a dashed "no take" bar. Fits the width; − and + zoom for long scripts.
  - Pictures default to every image in the row's Files as a sequence (equal shares); click a block to tick them
    off, switch to Collage or add a picture for the timeline only. A row with no picture shows its On screen words
    on a grey card. Hover shows the dialogue; click lights up the row; "▶ Play from here" plays from the block.
  - Holds and placeholders also show in the script as full-width bars between rows (the user). Clicking the bar
    opens the same editing as the timeline's (seconds, the placeholder's words) under it; its ✕ removes it at
    once, with Undo in its place.
  - Cut on a word (the user picked it): in a sequence, click a word in the dialogue to start the next picture there,
    timed from the take's word timings; without one, equal shares.
  - Review shows the timeline read only; a comment on a block goes on its row ("on the timeline").
  - script.md: files only for the timeline are marked `(timeline)` and shown minimised in Files ("+2 for the
    timeline"); one optional row line holds what differs from the default, e.g. `Timeline: sequence, cuts at
    "water" "carbon", then hold 2 s` or `Timeline: then placeholder 3 s "Drone shot"`. Update docs/script-format.md.
  - Left out (the user: overcomplicating): a pause between sections, dropping onto the timeline, suggested
    pictures, carrying the last picture on, slow zoom on stills.
  Built (2026-11-14) as drawn, in four PRs: the `Timeline:` line and `(timeline)` files (lib/timeline.ts); the
  timeline in Write with the bars (Timeline.svelte, TimelineBar.svelte); playing (plan is the timeline's layout, so
  holds and placeholders play in silence), the preview and cut on a word; Review read only with comments "on the
  timeline". Cut words are timed by an estimate (each word as far into the row as it is into the line, by letters),
  not by a speech model reading the take: said to the user; a model can refine it later.
  Issue #243 (the user, 2026-11-16, fixed 2026-11-18): a long timeline opened whole, too small to read. It now opens
  at the least zoom (1× to 64×, doubling) that gives a typical row (the median) 120 px (`fitZoom`); − and + then
  keep it where they put it.
- [x] **SB-2** Unpin the timeline while playing (asked by the user, 2026-11-15): the timeline pins to the bottom of
  the screen while the script plays (SB-1); let people unpin it so it goes back under the last row and scrolls with
  the page, and pin it again. Mock-up: board 69, agreed (2026-11-15) as drawn: the grey "Pinned to the bottom while
  playing" became an Unpin / Pin to the bottom button; the choice is remembered in this browser for every script,
  like Hide. The user's condition: the preview must never cover the timeline or its buttons. Built so: unpinned, the
  preview waits in the screen's bottom right corner only while the timeline is off screen; once any of it shows,
  the preview goes back above the timeline's right end.
  Fix (the user, 2026-11-15): a click on a block no longer scrolls up to its row unless the timeline is pinned;
  the row panel has "↑ Go to the row" for that.
- [x] **SB-6** Which side of the word a cut falls on (asked by the user, 2026-11-15: "I'm not sure the cut on a word
  is working, we also need to make it clear which side of the word it's cutting on with the highlighting of the
  word"). Checked on the live site: cuts work, but with all cuts used every other word is greyed out until the old
  cut is taken off, and a click on the first word looks pressed but changes nothing. Fixed first (nothing visible): a
  repeated word saved alone was found as its first time ("the … the"); it is now saved with the words after it
  that tell it apart (`cuts at "the sea"`). Mock-up: board 78 (a line with the next picture's number before the cut
  word; A tints each picture's words, B only the line; a click with all cuts used moves the nearest; the first word
  takes no cut), the user first picked A, then changed to B (2026-11-15): only the line with the number before
  the cut word (outlined), no tints. Also asked by the user: taking
  a cut off left the hover's dashed line on the word, which looked like a cut still there; the word just clicked now
  shows no hover line until the pointer leaves it.
- [x] **SB-4** The timeline as a drawer at the bottom (asked by the user, 2026-11-15): first "make pin and unpin
  available even when not playing", then "or better yet, make it a fold out on the bottom part of the screen". Mock-up:
  board 76, agreed (2026-11-15, "looks good") as drawn: the timeline lives in a drawer at the bottom of the screen in
  Write and Review, folded or open at any time, playing or not; it replaces SB-2's Unpin / Pin and Hide. Folded, a
  slim bar with a thin strip of the blocks (and the playhead); it starts folded and this browser remembers it for
  every script. Open, at most about half the screen; no dragging to resize. The preview sits above the drawer's right
  end. A click on a block always brings its row into view ("↑ Go to the row" went). The script's last row clears it.
- [x] **SB-5** The drawer opens when you scroll past the bottom (asked by the user, 2026-11-15): with the timeline's
  drawer (SB-4) folded, a push past the bottom of the script unfolds it; scrolling up folds it again, only if it
  opened by itself (agreed with the user in the project chat). Also asked: make sure the PR badge, Feedback and
  GitHub in the corners do nothing odd with the drawer (seen live: they floated over the script above it, and GitHub
  slipped half under the Comments tab once it was open). Mock-up: board 77, agreed (2026-11-15, "yeah I like it")
  with the user's change: the corner items go into a small ? menu in the top bar (Feedback…, GitHub, "Version: PR
  N"), on every screen with a top bar; nothing is left in the corners. Built so: a push counts only once the page has
  been at the bottom 0.2 s (wheel events are passive and can arrive after the scroll that reached it); not while
  playing; neither opening nor folding by itself is remembered; the drawer slides (0.15 s).
- [x] **SB-7** The tour opens the timeline (asked by the user, 2026-11-16: "when it goes to the timeline, could it
  unfold it to talk about it"): the tour's timeline step in Write (The storyboard timeline) and in Review (The
  timeline, to look at) opens the drawer (SB-4); leaving the step (Next, Back, Skip, Esc, the end) folds it again,
  only if it was folded (the user's pick on a decision card). Agreed from a short description, no board. The tour
  never changes what this browser remembers (`timeline-open`). The Write card now says it "folds away at the bottom
  of the screen: click its bar, or scroll past the bottom, to open it".
- [x] **SB-8** Cut on a word timed from the take (asked by the user, 2026-11-16: "Is the sequence cut using the
  audio? or is it just using the reading speed, it should use the audio"). Today a row's length is its take's, but
  where each word falls inside it is estimated by letters (`estimateWords`). The user's pick on a decision card (B,
  over listening for pauses): a speech model (Whisper with word timestamps, through transformers.js, as Follow my
  voice) hears each take once and marks when every word starts; the timings are kept with the take so it is heard
  only once, and the timeline, preview, Play the script and both exports use them. Rows with no take, and takes not
  yet heard, keep the estimate. A small grey note in the row panel says "timed from the take" or "estimated (no
  take)". About 150 MB downloaded once per computer. Agreed from a short description; can't be checked here (no
  Hugging Face in this container), so tested with a stand-in, as EX-8. Built so: only takes of rows cut on a word
  are heard (in Write), one at a time; the words go in the take's JSON (`words`, kept once heard, `[]` if none); the
  dialogue is matched to the heard words in order, unheard ones (numbers said as words) spread by letters between
  them; the note also says "until the take is heard" and "couldn't be heard".
- [x] **SB-9** The strip stays when the drawer is open (issue #245, board 80 agreed by the user, 2026-11-18): the thin
  strip of the blocks shows above the tracks too, with a box around the part in view (it follows scrolling and zoom),
  so you keep your place in the whole script when zoomed in. A picked block lights up in it; the playhead shows only
  while playing.
- [x] **SB-10** Fold at the far right (issue #238, board 80 agreed by the user, 2026-11-18): the drawer's Fold / Unfold
  is its own button after Wide / Upright and zoom; the Timeline bar still folds and unfolds it too.
- [x] **SB-11** Close the preview (issue #225, board 80 agreed by the user, 2026-11-18): the playing preview gets a ✕
  beside ⤢. Closed, it stays closed while playing (remembered in this browser, `timeline-preview`) until Show preview
  in the drawer's bar, which shows only while playing with the preview closed.
- [x] **SB-12** Drag the playhead (issue #207, board 80 agreed by the user, 2026-11-18, with the user's notes): playing
  or paused, the playhead has a red dot in a band above the ruler's times (never on them). Grabbing it (a hit area
  far bigger than the dot) or pressing anywhere on the ruler pauses it there, and the preview shows what's under it;
  dragged to the tracks' left or right edge, they scroll that way; let go, it plays from there. ← and → on the dot
  jump 5 s. While playing, the tracks scroll a page at a time to keep the playhead in view, unless you scrolled them
  yourself (wheel, touch, scroll bar) in the last 5 s.
- [x] **SB-15** The preview beside the tracks (issue #226 with #210, board 85 agreed by the user): playing with the
  drawer open, the preview sits inside it, right of the tracks; folded, above its right end as before. ⤢ makes it big,
  floating over the script, moved by its bar and resized by its corner (or the arrow keys on ⠿ and the corner), kept
  in this browser (one place for wide, one for upright) and always between the top bar and the drawer. In Review the
  same; while playing, Review's comments follow the row being played (its cards lit and brought to the top, Line
  order, with a sort of their own while playing), and go back to the sort and place they had when it stops. Done
  2026-11-19.
- [x] **SB-16** Only the moving highlight while playing (issue #335, a fix, no mock-up): Play from here on a picked
  timeline block no longer leaves that row and block lit; only the playing row moves. The pick comes back when it
  stops. Done 2026-11-19.
- [x] **AP-63** Cover in Feedback's picture hides the timeline's section titles, not its times (issue #334, a fix, no
  mock-up): section titles, a block's On screen words, a placeholder's label and the hover text are the script's and are
  covered; the ruler's times and the preview's clock name nobody and stay. Done 2026-11-19.
- [x] **SB-17** Show preview looks like Fold (issue #333, board 92 agreed by the user): blue text with a small picture
  icon, no box, in the timeline's bar. Done 2026-11-19.
- [x] **SB-18** The strip is the timeline's scroll bar (issue #336, board 92 agreed by the user): open, the strip sits
  under the tracks where the scroll bar was, grey section boxes above the blue line boxes, with ◀ ▶ at its ends; the
  browser's own bar is hidden (Shift + wheel and trackpads still scroll). A click or a drag of its box scrolls the
  tracks, and letting go (or ◀ ▶) brings the row in the middle into the script's view too. Folded, as before. Done 2026-11-19.
- [x] **SB-19** Section names stay pinned left in the timeline (issue #332, board 92 agreed by the user): scrolled
  sideways, a section's name and length stay at the left edge of the view while any part of it is in view, and slide
  out with its end, so they never run into the next section. Done 2026-11-19.
- [x] **SB-20** A clip longer than its row's voice-over (asked by the user, 2026-12-02; mock-up
  https://claude.ai/artifact/XjTXqEtRgEXT5UhNyXFYis): a row lasted as long as its take and a longer video in it was cut
  off. Agreed by the user (2026-12-03): both ways, chosen per clip, and the default is to run on under the next row.
  Built: a row's last picture that is a video longer than the row runs on while the voice-over carries on (a dark
  "runs on" band on the timeline), and the next row's pictures, hold or placeholder start when it ends; in the row's
  panel "The row waits for it" holds the row in silence until it ends (a "Clip plays on" block), and "Stop at the row's
  end" cuts it, as before. Saved as `clip waits` / `clip stops` in the row's `Timeline:` line (runs on is never
  written). Only a sequence's last picture, never a collage; always from the clip's start, no trimming; a clip still
  running at the end plays out. The lengths are read from the files (lib/cliplength.svelte.ts), and the timeline,
  Play, the preview, the video and the Resolve / Premiere export share them. Done 2026-12-03.
- [x] **SB-21** Run-on shown on the video's own tile (asked by the user, 2026-12-04; mock-up
  https://claude.ai/artifact/VC9NDzfzvKSZQX4MQrtGUj agreed): SB-20's "runs on" band sat on the next row and read as
  its clip. Now the video's ▶ grows into a see-through dark bar on its own tile, to where the clip ends, finished by a
  white box with an icon and a word ("under next", "waits", "cut" · its length); running on, a faded, hatched tail of
  the video lies over what follows; the row waiting is its tile carried on (no separate "Clip plays on" block); a stop
  is a red dashed cut. A click on the bar opens the three choices there (the panel keeps them too). Done 2026-12-04.
- [x] **SB-23** Text on the timeline's preview (asked by the user, 2026-12-07: "a toggle option to add either the dialogue
  or on-screen text to the image timeline preview"). Mock-up agreed (https://claude.ai/artifact/DuD7jsG8SEj5qDVxtUFct2):
  a Text switch, Off / Dialogue / On screen, on the timeline's bar beside Wide / Upright; one setting for everyone in the
  script (the user's ask), kept in its front matter as `preview text:`; in Write and Review (the user, after first
  saying Write only). Dialogue shows the sentence being said, its word lit from the take's heard times (AU-14); with no
  heard times, the whole line, nothing lit (never by estimate). Preview only: exports unchanged (Subtitles make
  captions). Nothing on holds and placeholders; On screen not repeated where the card already shows those words.
- [x] **SB-24** Fold the timeline bar's rarely used controls (asked by the user, 2026-12-07: "lets collapse alot of the
  controls that are used rarely on the timeline to clean things up"). Mock-up agreed, pick A
  (https://claude.ai/artifact/Emyfr9hFPcAGYvg5D2TCuz): one View button after zoom holds Speed, Text and Wide / Upright
  (not in Review) in a small panel that opens upwards; closed, it names what isn't at its usual setting
  ("View · 1.50× · Upright"). Zoom, Fold and Show preview stay on the bar. Done 2026-12-07.
- [x] **SB-22** The timeline always plays, with placeholders (asked by the user, 2026-12-04): Play shows only once a row
  has a take, and a row with no take and no dialogue lasts 0 s, so it is left out of the timeline and Play (AU-2's
  rule) and its pictures never show. Instead: Play from the start, with no takes at all. Lengths (the user,
  2026-12-04): dialogue with no take, its speaking time (as now); only On screen words, their reading time; only a
  picture, 3 s; nothing at all, skipped. Agreed ("looks good"): reading at 200 words a minute, at least 3 s; a video
  plays its own length; a picture with On screen words lasts the longer. All in silence. The timeline, Play, the
  preview and the exports share it (`layout`, through `rowLength`'s `placeholderLength`). Mock-up:
  https://claude.ai/artifact/HePg9yoTVRjTfngxRvXYhR. Built: Play from the start; such rows show "no words"
  on the voice-over track; the video export's "leave out rows with no take" still drops them; subtitles skip them;
  the script list's length still counts only the dialogue. Done 2026-12-05.
- [x] **SB-25** The timeline stays put (asked by the user, 2026-12-08: "options keep appearing and disappearing", "the
  preview never saves whether it was open or how it was positioned", "doesn't take up the full horizontal span").
  Mock-up agreed (https://claude.ai/artifact/A9ZHSy7Ra1pAnozqQqN1em), with 1, 2, 3 and 5 of the extra ideas picked:
  playing or not the drawer looks the same (the playhead, the docked preview and the picked block's panel always
  there; Show preview whenever it is closed; the tracks never narrow); the preview keeps closed, small or big and the
  big one's place for every script; the drawer spans from the window's left edge to the side tabs (in Review up to the
  comments column); one cursor (a click on a block moves the playhead there, playing on if playing); no Stop (Esc
  pauses, Home on the playhead goes to the start; carrying on makes the plan again, so edits made while paused play);
  Space plays and pauses on the timeline's buttons too; the bar's help line is a hover on the total. Left out: a
  resizable drawer (4). Done 2026-12-08.
- [x] **SB-26** Subtitles and on-screen text together on the timeline's preview (asked by the user, 2026-12-08: "allow
  both whats on screen and subtitles to be on at the same time", "not just one or another"). Mock-up agreed, pick A
  (https://claude.ai/artifact/9G3VDyDSyKbub5ew9hKPRg): SB-23's Text row becomes two switches, Dialogue and On screen,
  each on or off (Off goes); both on, the on-screen words sit at the top of the picture as a light title, the dialogue
  stays at the foot with its word lit. Front matter `preview text: dialogue, on screen`; closed, View reads
  "View · Dialogue + On screen". Done 2026-12-08.
- [x] **SB-27** A clip that ends before its line is marked where it ends (asked by Kiva, 2026-12-10: "if a clip ends
  before the line is over, it gets a lil marker where that happens in the timeline"). Mock-up agreed, option A
  (https://claude.ai/artifact/B1YVi6eHdTA92omBy9AYpH): on the video's own tile, a dashed amber line where it ends, a
  white box like SB-21's ("ends · 1.5 s early") just before it, and the rest of its turn hatched, where its last frame
  holds. Any video in a row's sequence, not a collage, not one under an earlier row's clip. A picture only: a click
  picks the row. Play and the exports unchanged (`clipEnds`, screens/ClipEnd.svelte). Done 2026-12-10.
- [x] **SB-28** Move along the timeline while it's folded (asked by the user, 2026-12-10: "navigate the timeline while
  it's folded, like maybe some sort of only navigate on drag, open on click"). Mock-up agreed, pick A
  (https://claude.ai/artifact/4dcAq2Wvm61Prt5NWViCYT): a drag along the folded strip moves the playhead, the script
  follows row by row and the preview shows above the bar; a plain click still opens the drawer; a label over the
  strip says the time and row under the pointer; ← → on the bar step a block. The user picked "playhead and the
  script" over the script alone. No library (four checked, none fit). Done 2026-12-10.
- [x] **SB-29** A clip's run-on reads as its own, and a long clip stops by default (asked by the user, 2026-12-14:
  "this lil gap ... makes it more difficult to understand that the overtop thing is linked with the clip", and "can
  we make under next not default"). Mock-up https://claude.ai/artifact/Hh3k1Tr4PGEG6ja9Caou5n, the user picked A (one
  piece): the hatched tail runs full height from the clip's own tile with no seam, one outline round both, and the
  covered row's number sits where its own picture starts. Default: stop at the row's end (the user's pick over waits
  and keeping run-on); `clip runs` is now written, `clip stops` is read and no longer written. Scripts that never
  chose now stop; the made-up example's row 1 gets `clip runs`. The big example's row 10 (scripts/bigexample) gets
  `clip runs` too, so it still runs under row 11; row 12 keeps `clip stops` as the older written form. No library
  (CSS only).
- [x] **SB-30** Pace rows by hand, above all runs of pictures with no voice-over or dialogue (asked by the user,
  2026-12-14: "I need an option to change the default minimum ... no audio no dialogue, just image or video after
  image and video and I need a way to pace the timeline"; "simple, unobtrusive, and only really present when I need
  it"). Mock-up https://claude.ai/artifact/H65SsEKyG4uL679SECwEto, built on the user's own idea: the dashed box under
  each row in the voice lane is the control, nothing new takes room. A click on the box (never on the pictures)
  opens − 4 s + (half seconds, fixed in size so + stays put), a double-click on the number types a length, and a
  blue edge at the row's end drags it. Any row can be set (`lasts 4 s` in its Timeline line), with a small warning
  on a take ("5 s of silence after the take", "Cuts the last 1 s of the take", the waveform kept with a dotted
  line for the silence) or a read time. "Use 4 s for every silent row" keeps the script's default in its front
  matter (`silent rows: 4 s`, the user's pick over a browser setting). Helper `row-length` (helper mock-up
  https://claude.ai/artifact/VSKfGPpZwV5PWF6vrYcJj8, the user's pick): a pencil takes the length's place under the
  pointer; a box too narrow for "no words · 3 s" shows only "3 s". No library (one number per row).
- [x] **SB-31** How long the script takes to watch at the playback speed (asked by the user, 2026-12-14: "when you
  change the timeline's playback speed the timeline total duration should show a lil bubble next to it"). Mock-up
  https://claude.ai/artifact/D1xFmugzG1XtM9xbbAMBM8, the user's pick A (stays, over a bubble that pops and fades):
  away from 1×, a small bubble beside the timeline bar's length says "0:13 at 2.00×", in the Add button's look with a
  gauge icon, open or folded; it follows the slider and goes at 1×. The length, the ruler, Play's clock and the
  export stay in the script's own time. No library (one division).
- [x] **TL-1** The timeline full screen (asked by the user, 2026-12-17: "could we make it so the timeline can full
  screen", then "I actually love all of these… as like a writing workflow method for swapping between screens" and
  "having all the views synced"). Mock-up https://claude.ai/artifact/LaafX1oyu6isKRwTodusBd (clickable), the user's
  picks: a three-way switch Drawer · Full · Big preview in the timeline bar, left of View; filling the browser window
  (not the browser's full screen: Esc stays the app's); the ` key steps through them when not typing, Esc goes back
  to the drawer after any menu or window on top. Full puts a bigger preview beside the tracks, Big preview a big one
  above them; one timeline shown three ways, so the playhead, playing, zoom, scroll and the picked block carry over,
  and back in the drawer the script shows the playhead's row. Not remembered. No library (the browser's Fullscreen
  API was the option not picked; screenfull, its wrapper, has had no release since 2022).
- [x] **AP-64** The tour's Feedback step lights the outlined row (issue #328, board 92 agreed by the user): the row with
  the orange outline is lit instead of dimmed, and the tour's card always sits on top of the outline, below or above
  the row, clear of Feedback's strip. Done 2026-11-19.
- [x] **AP-67** The folded Speaker column shows only the dot (issue #361, board 95 option B agreed by the user,
  2026-11-20): folded, it stays 28 px and a row with a speaker keeps its coloured initial, no outline and no name; a
  click still goes to the next speaker and hovering shows the name. Narrator rows are empty. Done 2026-11-20.
- [x] **AP-70** The app's name is P2P Script Studio, set in one place (the user, 2026-12-03, mock-up agreed): `APP_NAME`
  in src/appname.ts gives the tab title, every sentence that names the app (start page, Share's "Open in …" link, the
  sealed app's Update), the sealed file (p2p-script-studio-sealed.html; updates p2p-script-studio-sealed-<date>-pr<n>.html)
  and this browser's saved data (p2p-script-studio-…). The user chose not to keep the old saved-data names: data under
  earlier names is removed on start, so everyone picks their folder once more. The user's logo is the tab's icon
  (website and sealed app) and heads the README; not shown inside the app. Done 2026-12-03.
- [x] **AP-73** Any character in a wiki page's title (the user, 2026-12-05: "A title can't have \\ / : * ? " < > or |"
  is gone). A new page's file is a short slug of its title, as a source's key ("Pros/cons: A or B?" →
  `pros-cons-a-or-b.md`, the user's pick over look-alike characters in the name), and its title is the page's first
  `# heading` (a page with none is titled by its file's name, so pages made in Explorer still work). `[[Pros/cons: A or
  B?]]` links and a hand-typed `[@wiki/Pros/cons: A or B?]` find it by title. Editing the heading renames the page in
  the app; the file keeps its name. Done 2026-12-05.
- [x] **AP-74** The example shows the newest features (the user, 2026-12-07; mock-up
  https://claude.ai/artifact/AEWLghRaaiEfA25evR5RNM, "I agree with all"): a third wiki page in a folder, "Recording: tips
  & checks" (AP-73's slug file, a picture from wiki/assets/), a major version of the Style guide, row 4 citing a wiki
  page and row 3's micrograph credited to a second source (marks [1] [2] [3]), a "Needs a source" flag on row 1, a reason
  on Ana's suggestion, an old photo no row uses (AS-3) and a 6 s clip that runs on under row 2 (SB-20). The tour's Wiki
  step opens the Wiki tab; Assets' tour points at files no row uses. Left out: a row with no dialogue (SB-22), which
  would renumber rows. Spoken words unchanged, so no take is Outdated. The flag went on row 1, not row 2 as drawn: a flag
  makes a row taller, and the tour's Feedback step needs a short row. With it, the tour fixes Kiva found on the live site:
  Play, share and export (and Review's Approve or send back) ringed round the buttons only, not the bar's empty middle;
  no blue flash going to the Feedback step; no scrolling while the tour shows; and the Feedback step played through
  (Kiva's pick, "One step, animated": a pointer moves to a row and clicks, the outline comes on, and a sample Feedback box
  opens beside it). Done 2026-12-07.
- [x] **AP-72** Adding a video shows up at once (the user, 2026-12-04, mock-up "Adding a video, at once" agreed): a
  tile appears in the row the moment a file is chosen, dropped or pasted, with its still or picture made from the
  picked file, a bar while it copies in pieces ("Copying · 4.0 MB of 9.0 MB") and × to stop (the half-copied file is
  taken away). The line joins the script once the copy is whole; a failed copy says so on its tile, with Try again. Done 2026-12-04.
  The add menu closes at once, and only the new file's preview is made (the row used to remake every preview).
- [x] **AP-71** Tick boxes you can click in Write's planning notes too (issue #395, mock-up agreed by the user,
  2026-12-04): the plan is shown in Write as in Review (RV-26), its boxes tick with one click (only the box, not its
  words). A click on the words opens the text box with the caret right where it landed (built first as a double-click
  with a "Double-click to edit" hint; the user didn't like it and picked one click, no hint); Esc or a click outside
  the box shows the plan again. No Edit button. Selecting words to copy doesn't open it. The same in Review.
  An empty plan is the text box straight away. Enter on the focused plan opens it from the keyboard. Done 2026-12-04.
- [x] **AP-78** Draw on Feedback's picture (Kiva's pick, 2026-12-10, "Draw on picture if you want, ring by default",
  mock-up https://claude.ai/artifact/6k56JLLA3C3ZhBqzF4pwRG, then "Go, build it"): a click on the picture puts a blue
  ring on the spot, a drag draws a line (perfect-freehand, MIT, for the strokes); Undo and Clear under it. The marks
  are kept in the picture's own pixels, drawn on the PNG that Open on GitHub copies (lib/drawn.ts,
  screens/MarkPicture.svelte), the same on the covered and plain picture, and cleared by a new pick. The picture now
  spans the box's width, so there is room to draw. Done 2026-12-10.
- [x] **AP-79** Feedback's outline goes with its tab (Kiva, 2026-12-10, "Go: outline follows its tab"): since TS-1
  keeps Write aside, the picked part's outline stayed where the row was after switching tabs. Now the box stays open,
  the outline hides while the part's tab is away and comes back with it; leaving the window clears the hover outline.
  Done 2026-12-10.
- [x] **AP-66** Feedback's Use the page toggle (issue #354, board 94 agreed by the user, 2026-11-20): holding Shift to
  use the page (AP-49) took Shift+click (a new tab) away from links. A Use the page button beside Stop, and U, pause
  picking: the strip turns grey, the crosshair goes and the page works as usual; Pick (or U) goes back. U is a letter
  in a text box. Feedback starts in picking each time. Done 2026-11-20.
- [x] **AP-65** Feedback's Cover rewritten as an allow-list (the user, 2026-11-20: spot fixes weren't working): it covers
  only what is marked as the script's or a person's (its words, comments and notes, file names, titles, names and
  roles), typed text and pictures; everything the app itself says shows. A test opens every screen, panel and menu of
  the example in feedback mode and fails if any of the example's words show or any of the app's own are covered.
  Done 2026-11-20.
- [x] **AP-60** Versions named by what made them (issue #240, board 87 agreed by the user): official versions are r1,
  r2 … (sent for review), w1, w2 … (published by hand in History while writing) and ap1, ap2 … (approved), each
  letter counted on its own; r blue, w amber, ap green. Approve now makes a version too, always (even with nothing
  changed since the send: it marks what was approved), and its button says "It becomes ap1 in History." on hover
  and in the still-open panel. A send with nothing changed since the newest version still makes none ("Still ap1").
  Versions made before keep their v numbers (no `series` in their file). An approval's version doesn't end holds
  (RV-19): they still come back at the next send. Print and the exports carry the new names. Done 2026-11-19.
- [x] **AP-61** A speaker per row (issues #221 and #222, board 88 agreed by the user): in ⋯ › Credits, "Speaks as"
  gives someone a short name for this script; once anyone has one, Write shows a Speaker column (it folds like the
  others) whose button goes round the speakers, the narrator first; a row with none is the narrator's. Saved as a
  row's `Speaker: Ana` line before Dialogue (docs/script-format.md), so older scripts load as before, all narrator,
  and older apps keep the line as a note. A new short name follows onto the rows; one taken (or "Narrator") is
  refused in the page. Review and Print show the name over the dialogue; Fountain and Final Draft put each row under
  its speaker; their export card says "Narrator's name" and lists each speaker's rows and read time; the mic's hover
  and "● Recording" name the speaker. Merges, change files, History and Ctrl+Z carry it. The example's takes are now
  a natural voice (Kokoro, made here, not a real person), with Ana as the second voice on row 4. Done 2026-11-19.
- [x] **AP-62** More people in the example (issue #213, board 88 agreed by the user): wherever several people can be,
  the example shows several, and where only one can, one. Leo's note goes with Ana's first send back (History); this
  round Ana has added her note without sending, so Send back shows it under Sam's send; two people on the park shot
  (Jordan, Leo) and one on the real leaf Ana asked for (Jordan); Leo was here the day before Ana. Done 2026-11-19.
- [x] **SB-14** The take being recorded in red (issue #251, board 84 agreed by the user): while a row is recorded,
  its take on the timeline is red and grows with the recording, pushing the rows after it right (the user's pick);
  it turns into the waveform when it stops. Done 2026-11-19. (The issue's other half, Feedback's Cover blurring the
  timeline's words, went with #257's rule.)
- [x] **SB-13** "No picture" as an icon (issue #264, board 80 agreed by the user, 2026-11-18, with the note that it is
  centred): a block with no picture and no On screen words shows a small picture with a line through it, centred,
  instead of the words; its hover text says "No picture".
- [x] **SB-3** Export the timeline as a video (asked by the user, 2026-11-15): the storyboard timeline (SB-1) saved
  as a video file: each row's pictures (collage or sequence, cut on a word), holds and placeholders, with the
  voice-over takes, at the timeline's timings, made in the browser. Mock-up: board 70, agreed (2026-11-15, "looks
  good") with one change from the user: upright needs the collage and the timeline's preview to support it too.
  Built so: Export › Video (.mp4): MP4 (H.264) made with WebCodecs and mediabunny (MPL-2.0, loaded only when used),
  WebM where MP4 can't be made; 720p or 1080p at 30 fps; captions off by default; rows with no take silent for
  their read time (default) or left out; videos' own sound off unless ticked; cuts only. The shape is the script's:
  Wide / Upright on the timeline, kept as `shape: upright` in the front matter (merged, never a clash); upright, the
  timeline's preview is 9:16 and collages stack their pictures (in the preview, the video and EX-19's zip). The
  preview draws any moment with the same code as the file, and plays the video once made.
- [x] **AP-48** Feedback mode (asked by the user, 2026-11-15): a quiet "Feedback" in the corner turns the pointer
  into a picker; the person clicks the part of the screen that is giving them trouble or could be better (it is
  outlined as they hover), writes a short note, and sends it to GitHub as an issue. Built so it is useful to Claude
  when it picks the issue up to fix (the user's ask): each issue has the label `feedback` and the same template, with
  the note, the screen (Write, Review, History, the list, Settings) and its route, the clicked element's stable name
  (a `data-feedback` mark or the component's file, plus a CSS selector as a fallback), its visible label, the row
  number and column if it is in a row, the live version (the PR number from AP-28), browser and window size, and a
  screenshot with the element outlined. To fit the guardrails (no sign-in, no server, nothing uploaded): "Send"
  opens GitHub's new issue page with the title and text filled in, the person signs in to GitHub there and presses
  Submit, and the screenshot is copied to the clipboard to paste in (a link can't carry a picture). The repo is
  public, so no script text, names or file names go in by default; the person sees everything before it is sent.
  Mock-up first; open choices: where the button lives, the screenshot (whole screen or just around the element),
  and whether the script's name may be included.
  Mock-up: board 71, agreed (2026-11-15, "looks perfect"): "Feedback" beside GitHub in the bottom right; a picture
  of just the part and what's round it, script words blurred by default; the script's name off by default (a tick
  box); Copy instead for people without GitHub. Built so: every element is marked at build time with the .svelte
  file it is written in (`data-c`, lib/marks.ts, a Vite plugin), so the issue's Code line names the file; the
  picture is drawn with modern-screenshot (MIT, loaded only when used), the part's row or bar at most, outlined in
  orange; in rows, file names are blurred too and left out of the part's name. One change from the board: the
  "click the part" strip sits at the bottom of the window, not under the top bar, so it never covers a part to pick.
  Changed 2026-11-16 (the user's ask): a blur can be undone, so the picture covers the words with solid grey rounded
  boxes instead, and the real text is not in the picture's copy at all (each letter an x under the box). Pictures (file previews, video stills) become grey boxes too. People's
  names are covered too, even on buttons ("Ana · 3 h ago", `data-hide`); the app's own statuses ("In review",
  "Saved", the length, row numbers, "+ Add") are not (`data-keep`). The tick box is "Cover the script's words and names".
- [x] **AP-49** Feedback on menus and dropdowns (asked by the user, 2026-11-16: picking caught every click, so a menu
  couldn't be opened to point at something in it). Agreed: hold Shift to use the page while picking (the strip says
  so); letting go picks again and the menu stays open. A press begun with Shift goes through even if Shift is let go
  before the button. The browser's own dropdown lists are drawn outside the page: pick the dropdown and name the
  option in the note. Scroll bars too (issue #252): a press on one (the timeline's) picked nothing and dragged it, since
  the browser drags a bar whatever the page says; it now picks the bar's box, and Shift drags it.
  Shift replaced by the Use the page toggle (AP-66, #354).
- [x] **AP-53** Feedback easier to find (issue #202, board 83 agreed by the user with a change, 2026-11-19: no
  separate Feedback button; the tour shows it instead). Write's tour ends with two steps: "Tell us what you think"
  opens the ? menu with Feedback… in it, then "Feedback mode" shows the mode in use (its strip at the bottom and the
  orange outline on a row on screen), shown only, nothing caught. Both go when the step is left (`show` on a step in
  lib/tour.ts, `feedback.tour` in lib/help.svelte.ts). Also fixed: arrow keys pressed fast past the timeline's step
  could ring the timeline on a later step.
- [x] **YT-1** The published video: link the final video and keep its title, description and thumbnail with
  the script (agreed with Kiva, 2026-12-10; the brief is /mnt/project-files/yt-1/brief.md, the mock-up
  https://claude.ai/artifact/3hk5U9Nvq1PeymSyvmzU7N). Nothing is sent to a video site or fetched from one, and no
  site is named in the app. Kept beside the script as `video.md`. Three steps:
  - [x] **YT-1a** The page in Export: "Published video" joins Export's formats. The large notice "Nothing here is
    uploaded for you" and a preview (thumbnail, title, description, link, the subtitles line); Title and Description
    with a plain count and the copy icon, "Add chapters from the sections", "Add the credits"; the files to upload
    (the video and subtitles made as Export › Video and Subtitles last were, the thumbnail chosen from the script's
    pictures); the link, needed to publish; Publish, a manual move of the status to Published, with Unpublish putting
    back the status it had. The fields save as typed, published or not. History shows "p1 · Published" with the link,
    and "Unpublished"; the top bar reads "Published · Dec 10". Left out of the mock-up: "English" on the subtitles
    line (the app knows no language) and "Subtitles in another language" (not included).
  - [x] **YT-1b** The script list, all three together (Kiva: "I actually like all 3"): a published row is taller,
    with the Published chip, the thumbnail and the video's title and date under the script's name; a Published view
    beside All and For me, a grid of thumbnails, newest first, where a card opens its script; and icon C (a monitor on
    a stand with a play mark, no words, the tip "Watch the video") in the thumbnail's top corner, which opens the link
    in a new tab. video.md is read after the list shows.
  - [x] **YT-1c** The lock: the published branch is locked everywhere but the Published video page; comments and
    flags stay open. Write shows a blue strip ("Published, so the script is locked. It stays as the video was made.
    The Published video page can still be changed.") with "Open the Published video page" and "Unpublish to edit".
    Gone while locked: typing in any cell, the row tools (the flag stays), + Add, recording and editing takes, clip
    edits, Planning, naming files, Restore, Replace, Credits, joins into that branch and Send for review. Only that
    branch is locked. From another branch (mock-up https://claude.ai/artifact/CvRWCUefVUzgUXyTnX7BBV, Kiva picked A
    twice): the top bar's pill reads "Published · Dec 10 · Working line", and on the list the chip reads
    "Published · Shorter cut" when the video was made from a named branch. Another branch cannot publish until that
    one is unpublished. The lock is in the page (lib/lock.svelte.md), and anyone can Unpublish.
  - [x] **YT-2** Upload a thumbnail (Kiva asked 2026-12-19 why the window couldn't; mock-up
    https://claude.ai/artifact/CBG97LZGN882YNwEiMLsob, Kiva's pick "First tile in the grid" and Go): Choose the
    thumbnail's first tile is "Upload a picture…" (or a picture dropped on the window): taken through `usable` (a
    HEIC becomes a JPEG), copied into the script's assets/ in no row, and chosen; it works on a locked script too.
    Anything a browser can't show as a picture is refused with a note. A chosen picture in no row heads the grid. The
    Assets tab's "Not used in any row" leaves out video.md's thumbnail, so it is never cleared out by mistake.
  - [x] **YT-2b** (Kiva: "Yes", 2026-12-19) The Assets tab shows that thumbnail, when no row has it, as its own tile
    under "Published video", marked Thumbnail; a click shows it big.
- [x] **AU-1** Recording audio for each line: record the dialogue of a row in the browser, kept beside the script
  in its folder, played back from the row (a scratch read before the real voice-over). Mock-up: board 13, redrawn
  as the user asked (a plain mic in the user's style between the row number and the dialogue, grey with no take,
  blue with one; words a minute instead of "on time"), then "Looks good". One take per row, replaced by recording
  again; ▶ length, progress, wpm, who and when, ×; "Outdated" once the line changes (asked by the user); the top
  bar adds them up. Kept as voice/row-<id>.webm and .json in the script's folder.
- [x] **AU-2** Play the script (asked by the user): goes line by line and plays each row's recorded take in time.
  Built as agreed on board 14: it plays in Write (the row being spoken is tinted and the page follows it), with one
  Play button in the top bar that becomes the time ("❚❚ 0:06 / 0:18") and ■ to stop. A row with no take waits in
  silence for its read time (the teleprompter's speed); a row with no take and no dialogue is skipped; an outdated
  take still plays; no gap between rows. A row's number plays from that row; Space pauses and Esc stops when not
  typing. Offered once a row has a take.
- [x] **AU-3** Pick the microphone (asked by the user): choose which microphone to record with, in the app, and
  remember it in this browser. Mock-up: board 19; the user asked for a Settings window to grow into, so ⋯ >
  Settings opens one with a Voice-over heading and a Microphone drop-down (Default first), kept in this browser.
  Before Chrome may use the mic only Default is listed, with why; an unplugged pick records with the default and
  says so.
- [x] **AU-4** A start cue and clean-up for takes (asked by the user). Agreed on board 31 (the user turned down a
  3-2-1 countdown, then a pulsing mic): clicking a row's mic records at once while a red ring fills around it for one
  second, then it becomes ■, the cue to read. Each take is cropped: the silence before the first word and after the
  last (and the mouse click) goes, a quarter second kept either side, never in the middle. The webm stays whole; the
  cut and a loudness gain are kept in the take's JSON and used by Play, Play the script, the joined WAV, the length
  and wpm; hovering ▶ says how much was cut. Esc while the ring fills throws the new take away. Settings >
  Voice-over adds three switches, kept in this browser: crop the silence (on), reduce background noise (Chrome's
  own, on as today) and make every take equally loud (on); they apply to takes recorded from then on.
- [x] **AU-5** Mark the default mic (asked by the user): in Settings > Voice-over, drop the separate "Default" entry
  from the Microphone list and show "(default)" on the right of the row of the mic that is the computer's default.
  Agreed on board 33: our own small drop-down (the browser's can't right-align), "(default)" on the computer's default
  mic and moving with it; never picked or picking that row follows the default, any other row sticks to that mic;
  before Chrome may use the mic one row "Computer's microphone (default)"; an unplugged pick stays, "(unplugged)".
  Built so: the default is found from the browser's extra "default" entry (same device, or its name); with no such
  entry the first mic is the default. Arrow keys, Enter and Esc work as in the browser's drop-down; Esc closes the
  list, not Settings.
- [x] **AU-7** Start playback from any point (asked by the user): Play the script and the teleprompter start from a
  chosen row instead of the top. Agreed on board 34 ("Looks good"): a row's number turns into ▶ "Play from here" while
  the mouse is anywhere on the row (it could already be clicked, but nothing showed it), and the row playing shows ❚❚;
  the top bar's Play still starts from the top; Play still needs a take. The teleprompter opens at the row the cursor
  was last in (else the first row on screen, in practice the top: ⋯ is at the top of the page), with "⤒ From the
  top" in its bar; Follow my voice listens from there.
- [x] **AU-8** Dismiss "Outdated" on a take (asked by the user, who often says a line differently while recording
  and then edits the row to match): a small × in the label saves the line as it now reads as the take's text, so
  the label goes for everyone and comes back at the next edit. Agreed on board 35.
  Words a minute counts the new text only once Outdated is dismissed (the user's addition).
- [x] **AU-9** Play takes in Review (asked by the user): reviewers listen to the voice-over without the recording
  tools. Each row's take plays from the row (▶, length, who and when, Outdated shown, no mic and no ×), and Play the
  script works there as in Write (the top bar's Play, a row's number turns into ▶ "Play from here"). Agreed on
  board 36 ("Looks perfect"): a row with no take shows nothing until the script plays over it; a comment on a take is
  a comment on its row (no time stamp); recording and the joined WAV stay in Write. Built so: the take line is one
  component for both tabs (`Take.svelte`); Play keeps going when switching between Write and Review.
- [x] **AU-10** A sound file as a take (issue #228, board 85 agreed by the user): a small file button under the mic,
  seen on the row's hover like the row tools, picks a .wav, .mp3, .m4a or .webm as the row's take. It is copied into
  the script's takes like a recording, gets the same clean-up and cut-on-a-word timing, and its name shows on the take
  ("from narration-row4.mp3"). Undo keeps the old take, as for a recording; a file that isn't sound says so in the page.
- [x] **AU-11** Even out voice-over loudness (asked by the user, 2026-11-22: takes started loud and tapered off).
  Agreed on board 97, with the words under the level taken off ("get rid of too loud too quiet sentences"): takes
  record with Chrome's auto gain and echo cancellation off (auto gain turned the voice down after the first loud
  words); "Make every take equally loud" becomes "Even out the loudness": every take at -16 LUFS (BS.1770, peaks under
  -1 dBFS) and a slow ride inside each take (a gain every half second from the speech within a second of it, at most
  6 dB, held through pauses), kept in the take's JSON beside the crop, the recording kept whole; takes from before
  are measured again once when the script opens. A live level beside "● Recording": grey too quiet, green good, red
  too loud, a tick holding the loudest moment for a second.
- [x] **AU-13** One player for every play and pause (asked by the user, 2026-12-02: several ▶ and ❚❚ that did
  different things). Design study agreed by the user (https://claude.ai/artifact/Phgqh8uYbjDKfe9wgawbDJ), with two
  additions: a click on a line moves the playhead there, and the timeline's playhead moves while playing. One player
  and one playhead: the top bar, a row's number, a take's ▶ and the timeline all play through it. ▶ shows what a click
  does, the same drawn icons everywhere (the teleprompter's Start / Pause too). Pause keeps the place: every ▶ for it
  carries on. A take's ▶ plays just that take through the player ("Row 3 only" in the top bar), then waits at its end;
  carrying on goes to the next row. Space plays and pauses from the playhead, starting from the top when stopped; Esc
  stops (■ kept). A click on a line (not in its text) puts the playhead on it: playing goes on from its start, paused
  or stopped it waits there. Dragging the playhead or clicking the ruler keeps playing or paused, and works before
  playing. The preview gets ▶ / ❚❚. One sound at a time: a file preview or Export's players pause the script and the
  script pauses them. Making a video gets Cancel, so Stop means only stop playing.
- [x] **AU-14** The word being said lit as the script plays (asked by the user, 2026-12-02: "using the speech model to
  highlight the words in the text as they are spoken in the audio, preprocessed to prevent lag"). Mock-up agreed
  (https://claude.ai/artifact/3RmFNEMBtwjVTLar2ZGiWf, option B: only the word, a light blue tint and underline); the
  user added "Do not light by estimate". Every take is heard once in Write, right after it is recorded (and takes never
  heard when the script opens), by the speech model of SB-8; each word's start and end are kept with the take, so Play
  only reads them and no other computer hears it again. In Write and Review, the whole script or one take. A take not
  heard, a word not heard and the pauses light nothing. A line under each take: "Words timed from the take" (help
  text), "Timing the words…", or why they aren't lit. The example's takes carry their words, heard by the real model.
- [x] **AU-15** Playback speed (asked by the user, 2026-12-07: "an option to playback faster or slower, like 2x").
  Mock-up agreed (https://claude.ai/artifact/Wqt3eNG4ZGwUB4tA3N2uCR): of five controls the user picked a slider on the
  timeline's bar, with stops at 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3 and 4; a double-click on the value types any speed
  from 0.25 to 4 (Enter keeps it, Esc cancels, a wrong one says why); the value always has two places (pick A), so it
  never moves. The top bar's Play shows the speed when it isn't 1×, and holds it while the slider is dragged (the
  user's ask). One speed for every ▶: takes stretched at the voice's own pitch (WSOLA, lib/stretch.ts), silent rows,
  lit words, the playhead and the preview's clips. The times shown are the script's. Kept in this browser; exports and
  the teleprompter unchanged.
- [x] **AU-16** Mute button (asked by the user, 2026-12-16: "Add a mute button"). Mock-up
  https://claude.ai/artifact/Y61RNzfeMMKQ9TuNPr8HQm; the user's picks: only on the timeline preview's bar ("just in
  the preview", no badge on the top bar's Play) and all sound. `playback.muted` (lib/speed.svelte.ts, `play-muted`)
  mutes the takes' two players; the preview's clips were already silent. Kept in this browser; exports untouched.
- [x] **AP-75** Loading signs (asked by the user, 2026-12-07: "a popup or loading screen whenever content is loading in
  the background and it missing may confuse users ex: comments aren't loaded yet"; and "the button to finish a comment
  takes longer than expected" on a VPN). Mock-up agreed (https://claude.ai/artifact/W8cYv1v4thtzsezViRLG6m, pick A: a
  spinner in each place, not one note at the bottom). A small spinner and "Reading …" where the content will be, shown
  after half a second: opening a script, the comments (Write's panel and its count, Review's column and its Open
  count), each line's take, the Assets tab until missing files are checked (now on opening, not at the first check),
  History, the list (and "Checking the scripts for changes…" under it), the wiki and People. Every button on a comment
  card and Add comment say what they're doing ("Resolving…", "Adding…") at once, and none can be pressed again
  meanwhile. Review and History turn on their tab while what is waiting is saved first. One look for all
  (`Spin.svelte`, `Loading.svelte`).
- [x] **RV-12** Use an attached file in the script (suggested while drawing RV-11; agreed on board 49 with the
  user's two changes: every attached file, not only images, and only in Write). In Write's Comments tab, each file on
  an open comment or reply has "Use in script": it is copied from .studio/files/ into assets/ (a name already there
  gets " 2"; nothing is overwritten) and added under that row's files, saved as any edit. The button then reads
  "In row N" for everyone (a line there with the copy's name and the same size); taking it off the row brings the
  button back. "From Sam's comment" shows under the new chip while the page is open. Review shows the files only.
- [x] **RV-13** Review comments in Write (asked by the user: writers had no way to work through comments while
  rewriting). The user picked idea A of three on board 37: the side panel gets two tabs, Planning and Comments; in
  Write the writer replies, resolves and accepts or rejects suggestions beside the text. Rows with something open get
  a blue speech bubble with a count under the row number, quotes are marked yellow; a card scrolls to its row. Review
  stays the reviewers' place (new comments start there). The six smaller choices on board 37 (one panel with two
  tabs; no new comments in Write; bubbles; opens by itself after Send back, with a note on Send back; no
  auto-resolve; "Review · 3" on the tab) were agreed by the user as suggested (2026-11-12). Built so: the card is one
  component for Review and Write (`CommentCard.svelte`); the panel is `Planning.svelte` with a Comments tab in Write
  only; resolving in Write stays in place with Undo until the panel or tab is left. Send back to writer opens a note
  box like Send for review's; the note (History `message`) tops the Comments tab while the script is a draft, and
  the tab opens by itself once per send back, only for a send back by someone else. Rows with something open grow a
  little so the row tools clear the bubble. Quotes are marked on the formatted text, so not while that very box is
  being typed in. A click on a quote's words in a field opens its card.
- [x] **RV-14** A "for me" filter on the script list (suggested, the user picked it first of four, 2026-11-12): show
  only the scripts waiting for your review or with replies to your comments, so nobody opens each one to check.
  Built as mock-up 43 (the user agreed, with every suggested choice): an All · For me switch above the list (the
  count in a blue badge; remembered in this browser, All at first) and blue labels on the rows in both views: "Your
  review" (In review and someone else sent it; no reviewers are assigned), "N replies" (open comments you wrote in
  whose newest word is someone else's) and "Sent back to you" (a send of yours sent back). Worked out from History
  and the comment files, nothing stored per person. Nothing for you: "Nothing waiting for you" and Show all.
- [x] **AP-32** Find and replace in a script (suggested, the user's second pick): search all three columns, step
  through the matches, replace one or all (for renaming a term or a person across an episode). Mock-up: board 44,
  agreed as drawn ("love it") with its six choices: Ctrl+F in Write (also ⋯) opens a bar under the top
  bar, Esc closes, Ctrl+F from inside the bar gives the browser's own; not in Review. It looks in section titles,
  Dialogue, On screen and the words of Files lines (notes, link names), never file names or links. Ignores capitals
  unless Match case, parts of words unless Whole words; matches the text as it reads, across bold in a word; a
  replacement takes the capitals it replaces. Enter / Shift+Enter step; Replace one moves on, Replace all has the Undo
  bar. An ordinary edit (saves on its own, no special History entry). Left out: every script at once, wildcards.
  Built: `lib/find.ts` and `Find.svelte`; equations are not searched (they show as maths).
- [x] **RV-15** What changed since you last looked (suggested, the user's third pick): on opening a script, rows
  others edited since your last visit get a small mark, with a line such as "3 changes since Tuesday" to step through
  them. Agreed on board 45 ("looks good") with its suggested choices: RV-4's look plus who; only other people's edits
  (never your own, even from another computer); the last visit is the last opening on this computer, kept in the
  browser; in Write, and in Review unless it has its own RV-4 round; ‹ › step and tint; Show the edits as in Review;
  marks last until you leave, Got it clears them; no dot on the script list for now. The user's additions: marked
  rows stay editable in Write, the old words on their own line above the box (5a); a ✓ Seen per row clears that one
  ("2 changes left", 5b). Built so: `lib/visit.ts` credits each row to the last version that changed it (compared
  with its parent, merges skipped); the bar is `VisitBar.svelte`, shared by Write and Review.
- [x] **RV-16** Comments in line order (asked by the user): the comment lists (Review, and Write's Comments tab) show
  comments in the order of the rows they are on, by default, with a switch to sort them by time or by type instead.
  By type puts suggestions first, then comments on specific words, then comments on a whole row (the user's order).
  Agreed on board 55 ("Love it") with its suggested choices: a "Sort Line · Time · Type" switch beside
  "Open · n" in Review and atop Write's Comments tab; in a row the whole-row comment first, then words by column and
  place in the text, deleted rows last; Time newest first; Type with small headings and counts; one choice per
  computer for both screens; On hold and Resolved sorted the same (Resolved: newest first since RV-25). Built so: `lib/commentsort.ts`, `SortSwitch.svelte`.
- [x] **RV-17** Clicking a row's comment bubble again scrolls back to its comment (a bug the user hit): when the
  comment is still selected but scrolled out of view, a second click on its bubble does nothing; it should bring the
  comment back into view. Bug fix, no mock-up needed. Built so: a click on a quote does the same. Later (the user, issue #235):
  a second click on the bubble of the chosen comment unselects it; a third chooses it again and scrolls back to it.
- [x] **RV-18** A resolved comment moves into Resolved by itself (a bug the user hit): today it stays in the open list
  until the comment panel is closed and opened again. The user likes the Undo, so a resolved comment stays in place
  for about 5 seconds with Undo showing, then moves into the Resolved dropdown on its own. Bug fix, no mock-up needed.
  Built so: in Write's Comments tab, 5 seconds, accepted and rejected suggestions too; Review still moves it at once.
- [x] **RV-20** The selected comment stands out (asked by the user): when you jump to a comment, its light blue line
  is hard to see; the selected comment needs a clearly stronger highlight. A small look change done with RV-17 and
  RV-18: a before and after picture is shown to the user before it is merged. Built so (the user: "looks good"): a
  solid blue outline with a soft ring and tint on the card, a short flash when you jump to it, and a darker tint
  with a blue bar on its row in Write. Pictures: project files, comment-highlight/.
- [x] **RV-21** Tab counts that say what's new for you (asked by the user, board 57 agreed as drawn): the Review tab's
  number was the open comments. Now, while it is in review, Review counts the rows others changed since the last
  Send back to writer (the rows "What's changed" marks; none on a first review), and once it is sent back, Write
  counts others' still-open comments and suggestions made since the Send for review (not replies). Opening a tab
  clears its number; after that it counts only what is new since you last had it open (kept per script in this
  browser, like RV-15). The tab you're on never shows one. The open count stays on the Comments panel's tab and in
  the check before Approve. `lib/tabcounts.ts`.
- [x] **RV-22** (replaced by RV-31) A Comment button on selected words (asked by the user): in Review, selecting words today opens the
  comment box straight away (so a double-click on a word opens it too). Instead, selecting words shows a small Comment
  button beside them, and the box opens only when it is clicked, so selecting to read or copy doesn't start a
  comment. The user: "Remove the whole double click thing": a double-click never opens a comment, it only selects
  the word like anywhere else. Placed by the user after the current queue. Mock-up first. Agreed on board 56 ("I
  like it") with its six suggested choices: a dark Comment button just above the end of the selection; one button
  (Suggest a change stays in the box); gone with the selection or Esc; the row's own Comment stays; the tour says so.
- [x] **AP-38** The line as it was before you started (asked by the user): while editing a row in Write, a small
  dropdown on that row shows its words as they were when you started editing, so you can look back and forth and see
  how the line improved. Related to RV-15's "Show the edits" (old words above the box). Placed by the user after the
  current queue. Mock-up first. Agreed on board 54 ("Looks good, I like plain") with its choices: "before" is the
  words when the script was opened, kept until you leave it (saves don't move it); a grey "▸ Before you started"
  under each changed Dialogue or On screen cell, closed at first, open while you type; the old words plain in a grey
  box under yours; Put it back through the Undo bar; only your own changes, only in Write. Built so: `lib/started.ts`
  (a `Started` kept by `Saving`) takes each row's words on opening and moves a row along when someone else's change
  file (or an edit outside the app) changes it; rows you add have none. Later (the user, 2026-12-04): a cell that was
  empty when you started (a new or blank row) shows none either.
- [x] **RV-19** Put a comment on hold (asked by the user): a comment that isn't resolved but is shelved for later can
  be put On hold, which moves it out of the open list without losing it. Agreed with the user: the list shows how many
  are on hold, and held comments come back into view when the script is sent for review or a version is made, so they
  don't become a dumping ground. Placed by the user after the current queue. Mock-up first. Agreed on board 58 ("I
  like it") with its suggested choices: anyone can put one on hold, in Review and Write's Comments tab alike; no
  reason box (a reply says why); nothing written when they come back. The user's addition: a card moving into a
  dropdown slides off to the right and the cards below slide up into its place. Built so: Put on hold beside Resolve
  (and on suggestions), 5 seconds with Undo, then into a folded "On hold · n" between the open list and Resolved;
  a held card says who and when, with Take off hold. Not counted in the bubbles, the tab counts or "For me"; Approve's
  check lists them as "on hold". A hold is a `hold` note (Take off hold and Undo are a `reopen`) and lasts until the
  next send for review or official version after it, then the card is open again with "Back from hold"; Send for
  review says so beforehand. The slide (`lib/slide.ts`) is on every card leaving the open, On hold or Resolved list.
- [x] **AP-33** Try it with an example (suggested, the user's fourth pick): the first-time screen offers the made-up
  example script (docs/example/), so a new teammate can click around before picking the real folder. The user's
  addition: it can be minimized, and stays minimized on later visits, so it is no clutter for those who don't want
  it. Mock-up first. Agreed on board 46 ("Looks amazing") with its six suggested choices: a card under the
  first-time screen (also after Change folder, not on Welcome back); the – folds it to one grey line, remembered by
  the browser; the example is a real copy in the browser's private storage, so every part of the app works and
  nothing is shared; a blue strip inside it with Start over (through the Undo bar) and Open your scripts folder; the
  example gets a few made-up drawings, two comments and one History entry; the name typed, or "Guest". The user
  chose to build this plain example first and the tutorial (AP-34) later on top of it.
  Built as agreed: the example (`lib/example.ts`) is copied into the browser's private storage as "Example" the first
  time and kept as left; drawings for leaf-closeup.jpg, icons-ingredients.svg, glucose-model.png and storyboard-p4.pdf
  were added to docs/example/ (made up). A reload stays in the example; leaving it goes back to the first-time screen.
- [x] **AP-34** A tutorial in the example (asked by the user): in the example from AP-33, a quick guided tour per tab
  (Write, Review, History, Assets …) that highlights each feature, goes through them fast, then hands over control
  to play; a Skip button shows throughout. A dedicated job that has to be kept up to date as features change. Kiva
  asked to be reminded about this when setting priorities after each round. Mock-up first. Moved by the user
  (2026-11-13) to the front of the new features, after the flaky tests, the screen split and History at scale.
  Agreed as drawn (board 53): only in the example; Write's tour plays by itself when the example opens, each other tab's
  the first time it opens; 3 to 7 steps, moved on with Next (→), Esc or Skip tour stops every tab's tour (remembered),
  Take the tour in the blue strip plays the open tab's again; the page is dimmed and can't be clicked during a step;
  each tab ends on "Your turn". Also asked by the user: the example has one file of each kind the app previews (video,
  sound, TIFF, Word, text, and a PowerPoint for a kind with no preview) and a voice-over take on every row.
  Built as agreed: the steps are `lib/tour.ts`, pointing at data-tour marks; `screens/Tour.svelte` shows them. The
  takes are a made-up voice (espeak-ng with an MBROLA voice), in docs/example/…/voice/. An example made before this
  keeps its old files until Start over.
  Issue #203 (the user, 2026-11-16, fixed 2026-11-18): the blue strip scrolled away with the script, so you lost
  sight of being in the example and of Take the tour and Start over. It now stays at the top of the window, with the
  script's top bar sticking under it.
- [x] **AP-36** Pop-up windows open where the viewer is looking (a bug the user hit, 2026-11-13: "centered to what is
  on the viewers screen instead of centered on the whole length/unseen page"). Done 2026-12-18 (Kiva's Go 17:08Z):
  since the one window (CR-8) every window is fixed to the screen 64 px under its top, so none opens down the whole
  page any more; probed scrolled to row 28 of 30 (Reuse a file, Credits, Plugins, Settings; Find is a bar under the top bar). The new
  `popupplace.spec` opens each from far down and holds it on screen and across the middle (it fails with the
  window's `position: fixed` undone). Up-and-down placement of short windows asked on a card.
- [x] **AP-37** When others were last here (asked by the user; reframed for the network drive as "last seen", board
  62, agreed 2026-11-14 with all six choices): no new files. The "… is editing" file Sam writes every 30 s stays when
  Sam leaves, as one last file marked `left` (older ones removed; written once). The top bar says "Sam is editing" as
  before, or when nobody is, "Sam was here 12 min ago" (up to 7 days back), or "Sam last seen 3 min ago" with an
  amber ring when Sam stopped checking in without leaving (for 2 hours). Click it: everyone who opened the script in
  the last 30 days. Files over 30 days old are removed. The script list is unchanged. Not seen for real: two
  computers on the network drive, and whether a closing tab writes its "left" file in time.
- [x] **AP-39** No blank page when scrolling fast (a bug the user hit; board 59, agreed 2026-11-13): measured on a
  150-row script in test Chromium. Text and small pictures scrolled smoothly; camera-size photos (4000 × 3000) fell
  to about 7 frames a second (150 ms a frame: Chrome unpacked each full photo again as it came on screen), and 150
  4K videos took 14 s to show their stills. Built: pictures and TIFFs are previewed from small copies (at most
  240 × 640 px), a video from a still of its start (the player is made on ▶), two previews made at a time, only once
  their row is within two screens (`lib/near.ts`), with a grey box of about the preview's size until then. The small
  copies live only while the script is open (the user's pick; nothing written to the folder). After: 17 ms a frame
  with the photos, the longest frame while new rows came in 33 ms (photos) and 76 ms (videos). A file whose preview
  can't be made (not really a picture) now shows its kind and size on the chip, like a video that won't play.
- [x] **RV-24** Comments that lose their place are resolved, not lost (issue #249 and its follow-up, board 81 agreed
  by the user, 2026-11-18): deleting a row resolves its open comments and suggestions ("Resolved when Sam deleted the
  row"), with the row's words kept on the card, struck ("Row 4, as it was when deleted"), and the card stays where
  the row was in line order (in Resolved, newest first since RV-25; reopened, in line order). Replacing the words a comment is on resolves it the same way, with the old and new
  words. Undo (or Ctrl+Z, at the next save) reopens them. Written by the save that made the change
  (lib/autoresolve.md); deleting a row saves at once.
- [x] **RV-25** Resolved, newest resolved first (issue #250, board 81 agreed by the user, 2026-11-18): the Resolved
  list in Review and in Write's Comments is sorted by when each was resolved, accepted or rejected, whatever Line /
  Time / Type says (that switch still sorts the open list and On hold), with a grey "Newest resolved first." at its
  top. A card resolved by deleting its row (RV-24) is on top right after; reopened, it goes back where the row was.
- [x] **AP-50** Arrows on a flag (issue #256, board 81 agreed by the user, 2026-11-18): a flag's note has ‹ 2 of 4 ›
  beside who flagged it, stepping to the previous or next flag like the count above the table (round from the last
  to the first). The same arrow on the flag stepped to takes the focus, so Enter keeps stepping. Hidden while there
  is only one flag.
- [x] **AP-51** Word count (issue #253, board 81 agreed by the user, 2026-11-18; dialogue only, the user's pick): a
  live word count in grey at the right of + Add row and + Add section ("1,284 words"), hovering says "The dialogue.
  Equations aren't counted." Equations ($…$) are left out (read time still counts one as a word). `dialogueWords` and
  `writtenWords` in `lib/readtime.svelte.ts`.
- [x] **AP-52** Drop files onto a row (issue #262, board 81 agreed by the user, 2026-11-18): files dragged from
  Explorer onto a row's Images & files are copied in like Choose a file…. While files are over the page every row's
  cell has a dashed blue outline; the one under the pointer turns solid with "Drop to add to row 7" (the user's note:
  solid says the drop will work). A drop anywhere else is refused, so the browser never opens the file in place of
  the app (`lib/filedrag.svelte.ts`). "From other scripts…" became "Reuse a file…": this script's own files and links
  come first ("In this script", with the rows using each, added as the same line, not copied), then the other scripts.
- [x] **AP-55** Copy and Open on contact details (issue #224, board 88 agreed by the user): each box in Contact details
  (Credits and People) gets Copy, and Write ↗ (a new email) or Open ↗ (the LinkedIn page) in a new tab; shown only
  once the box has something in it.
- [x] **AP-77** Copy as an icon in the box (asked by the user, 2026-12-09, mock-up agreed:
  https://claude.ai/artifact/E1JeXM61YhQoFUrey2uLvw): Contact details' Copy is the grey copy icon of the error
  messages, inside the right end of the Email and LinkedIn boxes, a tick once copied.
- [x] **AP-57** How long in the status (issue #230, board 87 agreed by the user): the top bar's pill says how long
  it has been in review or approved, "In review · 2 days", and on hover who put it there and when ("Sent for review
  by Sam, Monday, Nov 16, 3:12 pm"), from History's newest review entry (`lib/statusage.ts`). The age goes first
  when the window is under 1180 px; a status changed by hand in script.md shows no age. Built 2026-11-19.
- [x] **AP-58** File names over previews (issue #209, board 85 agreed by the user): a file with a preview loses its
  chip below; hovering or focusing the preview fades its name and × in over the preview's bottom (over the top of a
  video being played, where its controls are), so the row's height never changes. A sound's slim player and files
  with no preview keep their chip. Built 2026-11-19.
- [x] **AP-59** A ring round the mic on the script list (issue #241, board 90 agreed by the user): once a script has
  a take, its length shows the mic with a ring that fills clockwise from 12 o'clock, one slice per row in script order
  sized by its words; recorded rows green, a row still to record a pale red gap of at least 8% of the ring, so one
  short row still shows. Hover says "6 of 8 rows recorded · missing: row 3, 7". All recorded: a whole green ring.
  Outdated takes count as recorded. Counts remembered from before are read once more (`lib/micring.ts`). Built 2026-11-19.
- [x] **AS-2** Who finds or films each missing shot (issue #211, board 88 agreed by the user): in Assets › Still to
  find or film, each item shows its people as chips (× takes one off) and + Who, which picks from the folder's people
  (Credits) or adds a name typed in; several allowed. Saved in the script's Files line, `(to find: Ana, Sam)` (or
  `(to film: …)`), so it merges and shows in History like any edit and older apps still read a note; the same shot in
  two rows is one item and gets the same people. The script list's For me counts them ("2 to find"). Built 2026-11-19
  (lib/finders.ts, screens/Finders.svelte).
- [x] **AP-56** The ? menu everywhere (issues #219, #239, #232, board 87 agreed by the user): ? is in the top bar of
  every screen, Export included, and beside Exit in the Teleprompter (dark, opening upwards); in a script, Export
  and the Teleprompter it's a touch dimmer until hovered. "See the example" opens the made-up example at its list
  from any screen (left out while in it); leaving the example comes back to your own folder's list when one was
  open. GitHub has GitHub's own mark in place of ↗.
- [x] **AP-54** Paste a picture into a row (issue #304 from a teammate, board 90 agreed by the user, 2026-11-19): click
  a row's Images & files and press Ctrl+V; a screen grab is saved into the script's `assets` folder as "pasted
  2026-11-19 06-40.png" (local time) and added to the row, as Choose a file… does (Ctrl+Z takes it back). Only
  pictures are taken; text still pastes into the link box. A grey "or paste a picture (Ctrl+V)" beside + Add.
- [x] **RV-34** No loose list of file names under Review's pictures (the user, 2026-12-14: "all the file names
  visible on the review tab feels weird"; mock-up https://claude.ai/artifact/S1trR8XR8k1aDCUa54jjbx, the user's pick
  A, "Like Write"). A picture's name lies over its bottom (a video's over its top) and shows only under the mouse, as
  in Write; its words can still be selected to comment on, and a name an open comment quotes stays shown. Files with
  no picture (a link, a sound, a document with none, words still to find) are chips. Laid out with CSS anchor
  positioning, so the names stay in the cell's text for quotes. Built 2026-12-14.
- [x] **RV-33** Media previews in Review and History (the user, 2026-12-10: "I don't see media previews in review,
  or history"; never built, not a regression. Mock-up agreed: https://claude.ai/artifact/6yzerV1QrSQcoaTFnJ55bK).
  Review's Images & files column shows Write's previews (120 px, the user's pick of two sizes) above the file names,
  which stay as text to quote; timeline-only files keep just their name. History's Files changes show previews only
  for files put in (in colour) or taken out (grey), by path (the user's pick over every file of the cell).
  `screens/FilePreviews.svelte`, `filesNotIn` in lib/shown.ts. Built 2026-12-10.
- [x] **RV-32** A started comment stays open (the user, 2026-12-02, mock-up agreed by the user:
  https://claude.ai/artifact/AUXiB4FZuBeJW4z8KdGioy). In Review a comment with anything written keeps its own words:
  selecting other words opens a fresh box, and the started one folds to a line under it ("Your draft · row 1 · …"
  with Continue), its words still marked. Continue or a click on its words goes back; the box you were in folds, or
  goes if blank. Several at once. The user's pick: drafts are kept in this browser when you leave Review or the
  script, and dropped only when you send the script back (or approve it). Built 2026-12-02.
- [x] **RV-31** A comment opens the moment you select (the user, 2026-12-02, mock-up agreed by the user:
  https://claude.ai/artifact/F8o9NibPJPLqyaXi22yN57). Replaces RV-22's Comment button: selecting words in Review, or
  double-clicking one (the user's pick, reversing RV-22's rule), opens the comment box on them at once. A box with
  nothing written is never saved: it goes away on Esc, a click elsewhere, or a click in the script that selects
  nothing; with words in it, it stays until Add or Cancel. The words stay selected (Ctrl+C copies them) and are marked
  while the box is open; the first key typed goes into the box. Built 2026-12-02.
- [x] **RV-30** Review's comments scroll on their own (a user's feedback, 2026-12-02, mock-up agreed by the user:
  https://claude.ai/artifact/M6KN7FaUfLbzxpMrYWWFjt): beside the script the comment column fills the window under the
  top bar and only its cards scroll; the new comment box, "Open · n" and the sort switch stay at its top. Under the
  script (a narrow window, or Planning open) they scroll on their own too (the user's pick). Built 2026-12-02.
  Then (the user): a click on a card in Review brings its row into view, as in Write (its buttons don't).
- [x] **RV-29** A click on a comment's highlighted words goes to its comment (feedback from a teammate, mock-up agreed
  by the user, 2026-12-02): in Review the yellow words now pick their card, and the comments panel brings it into view
  (Write already did). A hand and "Go to the comment" over the words. When several comments share the words, all their
  cards are lit and each click goes to the next; only the card gone to flashes, filled yellow for under a second (the
  user's choice, in place of RV-20's blue ring, in Write too). Selecting words is still a selection, never a jump.
  Built 2026-12-02.
- [x] **RV-28** Notes for the writer from several reviewers (issue #248, board 84 agreed by the user): the send back's
  note has the planning notes' formatting (bold, italic, lists, tick boxes, links). Any reviewer can "Add my note" in
  Send back without sending; the notes added since the last Send for review gather there, and whoever sends it back
  sends them all (in the History entry's `notes`). In Write each keeps its writer's name, and the writer ticks the tick
  boxes (each tick a file in `.studio/notes/`). A note can be changed or deleted by its writer until it is sent.
  Built 2026-11-19.
- [x] **RV-27** A reason on a suggestion (issue #242, board 84 agreed by the user): "+ Add a reason" under Replace
  with opens a "Why (optional)" box. On the card the reason starts folded to one line ("› Why: …"); a click shows it
  whole. Saved as the suggestion's `text`, so Write's Comments tab and History show it too. A plain comment doesn't
  get one. Built 2026-11-19.
- [x] **RV-26** Tick boxes you can use in Review's planning notes (issue #233, board 82 agreed by the user): in
  Review the plan is shown, not typed in; its tick boxes tick with one click and save as typing does (a ticked line
  struck through in grey). Edit, beside Close, opens the same text box Write has, and Done shows the plan again; it
  starts shown each time Review opens. Write is unchanged. Built 2026-11-19 (`planLines`, `flipTick` in lib/planning.ts).
- [x] **RV-23** Fold columns in Review too (asked by the user): the ‹ fold from AP-17 (Write only today) also works
  in Review, every column open by default.
  Built as mock-up 60: the same ‹ and › (shared `FoldHeads.svelte`, `lib/folds.svelte.ts`), a grey dot on rows with
  something in a folded column. Review keeps its own folds (`review-folded`), apart from Write's, remembered in this
  browser for every script. Picking a comment whose words are in a folded column opens that column.
- [x] **AP-41** Copy the details of any error (asked by the user): every error message gets a small, quiet "copy
  details" button that copies the full error (the browser's error name and message, what the app was doing, the
  app's version, the browser) for debugging, without cluttering the message. Messages name OneDrive or another
  system only when the app knows that's where the folder is (the save messages were changed in FX-1). Mock-up first.
  Built (board 61, the user picked look A): a small grey copy icon after every error (in pages, the bottom message,
  the top bar's "Couldn't save", the plan's foot, Follow my voice, files from other scripts, the voice-over export),
  turning into a tick when copied. It copies plain text: the message, "While: …", the browser's error, the folder's
  name, the page, the live version, the browser and the time (`lib/problems.ts`). Hints get no icon. The last
  OneDrive wording went: "Two copies of this script were found", and the Setup steps cover a network drive or a
  synced folder such as OneDrive.
- [x] **AP-40** The script list reads only what it needs (asked by the user): today the list, after showing names,
  reads every script's script file, take notes, all comment files and History (not approved ones) one after another,
  and again whenever the window gets focus. Instead: (1) only the scripts on screen are read, the rest as you scroll
  to them; (2) the counts (length, missing, flagged, For me) are remembered per script in the browser, and a script
  is read again only when its files changed (a folder listing with file dates, no file opened); (3) coming back to
  the window checks dates only. Goes with AP-39 and HI-3. Explore and measure on a big folder first; the list looks
  the same, so no mock-up unless something visible changes. Built (2026-11-14, the user's pick of the plan over a
  shared summary file, which waits until first visits prove slow): `lib/scriptlist.svelte.ts` keeps each script's
  line in localStorage with a fingerprint (script.md's size and date, History and comment names, take dates, names in
  the Files column's folders), reads only scripts whose fingerprint changed, four at a time, rows on screen first;
  unknown scripts' titles first so the list shows whole. Measured on a made-up 60-script folder with 10 ms on every
  folder call: first visit, rows 5 s → 1.5 s and counts 60 s → 17 s; next visit, rows 5 s → 0.2 s and checked in
  1.2 s; coming back to the window 59 s → 1 s.
- [x] **AP-42** A tidy pass (suggested from a size check, 2026-11-14): the code is healthy (about 11,300 lines, the
  biggest file 552), but the comment features keep landing in `Review.svelte` (488 lines) and `Editor.svelte`. Split
  Review's comment list and sorting out like Write was split, and drop exports nothing outside their file uses. No
  change in behaviour; worth doing before RV-21 and RV-23 add more to Review.
  Done 2026-11-14: the comments beside the script (new comment box, open cards with sorting, On hold, Resolved)
  moved to `ReviewComments.svelte`, leaving `Review.svelte` at 337 lines; `MAX_FILE`, `typeOf`, `Options`,
  `spotText`, `Kind`, `PreviewKind` and `LINES` are no longer exported. Nothing on screen changed.
- [x] **AP-43** Hide help text (asked by the user, 2026-11-14): a switch in Settings that hides the text explaining
  what a feature does or how it works, to save space for people who know the app. Off by default; kept in this
  browser. Agreed on board 64 ("looks good") with its five choices: a tick box under a new "Screen" heading at the
  top of Settings; it hides the grey lines that explain how a feature works (Review's "Select any text…", the lines
  under Settings' fields and switches and under its keyboard shortcuts, Assets' "A row number goes…", "You can also
  drop files here…", Setup's "Shown on your edits…", Comments' "Click a card…" and "Back in the open list…", and the
  notes under Send for review and Approve); empty screens keep their heading or short fact and lose the explanation
  ("No scripts here yet" stays, "Each script is a folder…" goes); errors and warnings, the line under the tick box,
  hover titles, the tour and "Kept in this browser only." always stay; nothing replaces the hidden text.
  Built so: an explaining line is marked `class="help"`, and one rule in app.css hides them all while `<html>` has
  `help-off` (`lib/helptext.ts`).
- [x] **AP-44** Keyboard shortcuts for common tasks (asked by the user, 2026-11-14): next and previous comment in
  Review (and in Write's comments), moving up and down between rows, deleting a row, and duplicating, splitting (at
  the cursor) and joining rows in Write. Builds on AP-14's keys. Rule (the user's): no shortcut switches between Write,
  Review, History or the other tabs; that friction between stages stays.
  Agreed on board 65 ("looks good"), after the user's changes: no duplicate, split or join; no "?" key; the list
  lives in Settings; Tab stays box to box. Then asked (decision card): people can change the keys, in Settings.
  Built: Ctrl+Down / Ctrl+Up go to the same column in the row below or above (past section titles, cursor at the
  end); Ctrl+Shift+Enter adds a row above; Ctrl+Shift+Backspace deletes the row (or section) through the Undo bar,
  the cursor going to what took its place; Ctrl+Enter and Alt+Up/Down (AP-14) go through the same keys. Alt+N /
  Alt+P step through the open comments in the order shown, going round, in Review and Write's Comments tab, even
  while typing; only moving, never replying or deciding. Settings ends with "Keyboard shortcuts": every key by
  where it works; the nine new ones are buttons: click, press the new key (Esc stops), kept in this browser, Reset.
  Refused in the page: a key without Ctrl or Alt, one already used, or one the browser or the app keeps (Ctrl+B,
  Ctrl+Z, Ctrl+D …). The row buttons' hover text names their key. On a Mac ⌘ counts as Ctrl and shows as ⌘.
- [x] **AP-47** The tour and the example catch up (asked by the user, 2026-11-14): the guided tour (AP-34) covers the
  storyboard timeline (SB-1: holds and placeholders as bars, cut on a word, pinned while playing, read only in
  Review), and the example script shows off the recent features where they fit: the timeline, comments on hold
  (RV-19), tab counts (RV-21), sorting comments (RV-16), last seen (AP-37), folding columns in Review (RV-23),
  keyboard shortcuts (AP-44) and hide help text (AP-43). Mock-up first (board 66).
  Agreed on board 66 ("looks good"), 8 cards in Write. Built so: Write's tour gains Holds and placeholders, The
  storyboard timeline, and Saved, and who was here (Shape the script and It saves itself folded into others); Review's
  gains What's changed, Fold a column and The timeline, to look at. The example opens on Sam's version
  (`samsVersion`: docs/example's script.md stays as first sent): Ana sends it back, Sam slows the zoom, adds a cut on
  "running", a 2 s hold, a sketch only for the timeline and a 3 s placeholder, and sends it again (Review shows 4);
  Ana comments on "chloroplasts"; Leo's quiz idea is on hold with Sam's reply; Ana was here 3 h before.
- [x] **EX-19** A DaVinci Resolve or Premiere Pro project from the timeline (asked by the user; Premiere added
  2026-11-13): the app builds a file that DaVinci Resolve or Adobe Premiere Pro opens, with the timeline from SB-1
  (images, takes and timings in order), so editors pick it up and keep working on it there. To explore: both open the
  same timeline XML (Final Cut Pro 7 XML), so one file may serve both. Needs SB-1 first. Mock-up first.
  Mock-up: board 68, agreed (2026-11-14, "let's do the final cut pro one"): Export › Resolve / Premiere (.zip), one
  Final Cut Pro 7 XML for both apps (not FCPXML or EDL), in a .zip with copies of the media; takes become WAV and
  .svg PNG; collages one picture side by side by default, or a track per picture; placeholders and rows with no
  pictures as grey cards, a hold as the picture held longer (a video's last frame); row markers on, captions (.srt)
  off by default. Built 2026-11-14 (lib/editxml.ts, lib/editmedia.ts, lib/zip.ts, screens/EditPreview.svelte).
- [x] **EX-22** Zoom the Resolve / Premiere preview (issue #254, board 79 agreed by the user, 2026-11-18): − and +
  from 1× to 16× as on the storyboard timeline, the tracks scrolling sideways inside their box; names only where they
  fit; a 1 px gap between clips; a Sections row with a named band per section, and a thin pin per row in Marks (hover:
  the row and its time), kept inside the box; takes solid green in alternating shades, no stripes. The .xml is
  unchanged. Built 2026-11-18 (screens/EditPreview.svelte, `sections` in lib/editxml.ts's plan).
- [x] **EX-23** Pictures on the video export's clips (issue #220, board 82 agreed by the user, with the note that nothing
  may overflow or break the layout with very many clips): each clip under the preview shows a tiny picture of itself
  (a picture's small copy, a video's first frame, a collage's first picture, a grey card for a placeholder) with its
  name after it while there's room; a narrow clip shows the picture alone, a sliver neither; the clips never reach
  past their row. Built 2026-11-19 (screens/VideoPreview.svelte).
- [x] **EX-24** A line of the script beside each file in Assets (issue #212, board 82 agreed by the user): under "In
  the folder or linked", the start of the row's dialogue (its On screen words if it has none) sits between the file and
  its row number, one grey line cut short with "…"; for a file in several rows, its first row's. Built 2026-11-19
  (`excerpt` in lib/assets.ts, screens/Assets.svelte).
- [x] **EX-25** Numbered files folded together (issue #255, board 86 agreed by the user): in the Resolve / Premiere
  preview's "In the .zip" list, three or more files that differ only by a number (card-row-1.png … card-row-4.png)
  show the first, "↓ N files" and the last; a click unfolds them, another folds them. Only the list folds; the zip
  still holds every file. Built 2026-11-19 (lib/numberruns.ts, screens/EditPreview.svelte).
- [x] **EX-26** Your own frame rate and size (issue #217, with #218 merged in; board 86 agreed by the user): in the
  Resolve / Premiere and the video exports, Frame size and Frames per second each end with "Custom"; picking it shows a
  box beside it: your own rate (1 to 120, decimals allowed; 23.976, 29.97 and 59.94 written as NTSC), or width ×
  height (16 to 8192) with its shape shown ("4:5"). A value out of range turns the box red and greys Save. Remembered
  like the other settings. The video keeps Wide / Upright from the timeline unless a size of your own is set (made
  even, as H.264 needs), and now has a frame rate too (30 as before). Resolve / Premiere's frame size is radio
  buttons like the mock-up, no longer a list. Built 2026-11-19 (lib/framing.ts, screens/FrameChoices.svelte).
- [x] **EX-27** Placeholders say what's still to find (issue #227, board 86 agreed by the user): in the video export
  and its preview, a placeholder's card (and the card of a row with no pictures) lists under its words what that row
  still has to find or film: its "to find" notes and its files missing from the folder, as in Assets. On by default;
  "Say what's still to find on placeholders" turns it off, remembered like the other settings. The Resolve / Premiere
  cards are as before. Built 2026-11-19 (lib/assets.ts `stillToFind`, lib/editmedia.ts `card`).
- [x] **EX-28** The link and a Teams preview in Share (issue #234, board 87 agreed by the user): Export / Share shows
  the link itself in a read-only field with Copy, and the Teams message as it will look (lavender box, Teams' purple
  links, not clickable) with Copy for Teams under it; Print and the exports stay below. Built 2026-11-19.
- [x] **EX-30** Subtitles and on-screen text in the video (asked by the user, 2026-12-08: "the same options for
  subtitles and what can be seen on the mp4 export"). Mock-up agreed (https://claude.ai/artifact/8edoBgFb6FFaTDqQrdh8a7),
  1A and 2A, plus the user's toggle for the lit word: Export › Video's "Dialogue as captions" becomes Text on the
  picture, the timeline's two switches (SB-26): Dialogue, as subtitles at the foot (the subtitles Export › Subtitles
  makes from the timeline, cut and broken into lines by its settings, at most two lines), with "Light the word being
  said" under it (off by default, remembered; only from the take's heard times), and On screen, a title at the top
  while the row's pictures show. Both start as the script's View each time Export opens, for this export only.
  Built 2026-12-08 (lib/videotext.ts). Then (Kiva, 2026-12-08): an equation in the on-screen text shows as plain
  characters ("6 CO₂ + 6 H₂O → C₆H₁₂O₆") on the preview and in the video, not its LaTeX code (lib/plaintex.ts).
- [x] **EX-29** Voice-over rows light up, with waveforms, and .mp3 by default (issue #237, board 86 agreed by the user):
  while Export > Voice-over plays, the row being heard is lit and scrolled into view, and its take's waveform fills in
  as it plays; every row shows its take's waveform (a flat grey line for none). File type: .mp3 (128 kbps, the
  default, about a tenth the size) or .wav (full quality), remembered like the other settings. The .mp3 is encoded in
  the browser by LAME (lamejs, shipped with the app, in a worker), so nothing is sent anywhere. Built 2026-11-19
  (lib/mp3.ts, screens/VoicePreview.svelte).
- [x] **EX-21** Which PDF printer (issue #266, approved by the user, 2026-11-18): a help line under Print… says that
  if words can't be selected in the PDF, choose "Microsoft Print to PDF" instead of "Adobe PDF". Text only, no mock-up.
- [x] **AP-28** The live version in the bottom-left corner (asked by the user): the number of the last merged pull
  request, in the same small grey style as GitHub in the bottom-right, so a refresh shows when a new version is live
  and which features are in it. Agreed on board 32 ("looks perfect"): "PR #61" in the same grey, opens that PR on
  GitHub, hover shows its title and when it went live; set at build time (docs-only merges don't rebuild); "dev"
  when run locally. Built so: deploy.yml sets LIVE_BUILD and vite.config.ts reads the merge commit's number and title.
- [x] **HI-3** History that holds up when it gets huge (asked by the user, 2026-11-13; the user picked 1, 2 and
  Load more of four ideas): (1) the Editor reads History once when a script opens and then only new files, instead
  of about 10 times; (2) the browser remembers what it has read (History files never change), so a later visit reads
  only new files; (3) History shows the newest 50 with "Show 50 older" under them; after the first click, older ones load
  by themselves as you scroll near the end (the user's ask). A History of 50 or fewer has no button. No change to `.studio/`.
  Left for later, if a new computer is still slow on real OneDrive: one small index file per 100 versions
  ("chapters"). Not wanted: storing changes instead of whole copies. Measure on a made-up 2,000-version script
  before and after. Agreed on board 52 ("looks good", plus loading as you scroll). Built so: `lib/versioncache.ts` keeps each
  read version in memory and IndexedDB (keyed by name, size and time), so every `listVersions` call reads only new files.
- [x] **FX-1** "Couldn't save, trying again" over and over in the field test (the user's two computers on a Windows
  mapped network drive, one or both typing). Unconfirmed cause: a save replaces script.md by renaming Chrome's
  .crswap file onto it, which Windows refuses while another computer has script.md open (its 5 s check reads it).
  Fixed so: a read or write of script.md is tried again quietly (0.3, 0.7, 1.5, 3 s) before it counts as failed; a
  failed write is aborted so no half-written .crswap is left; one save at a time; the 5 s check reads script.md only
  when its time or size changed; and a failed save names the browser's error in the bar ("Couldn't save
  (NoModificationAllowedError), trying again", all of it on hover) so the user can report it.
- [x] **FX-2** Each person saves to their own change files (the user's design, #1 priority, 2026-11-13; no locking or
  blocking, the user's rule). Design doc, agreed with the recommended options: https://claude.ai/artifact/URiqbWaP94rJXDekD3rqrQ.
  Built so (docs/studio-folder.md, `changes/`): typing is saved within 30 s or on Ctrl+S as a new change file holding
  only the changed rows, before and after (`lib/changes.ts`); others fold them in every 5 s, with a spinner beside
  "… is editing" (the user's ask); only the keeper (first to open, among those editing now) writes script.md, its
  note of the change files in it, and History every 5 min; editing files are a new file every 30 s. Robust to a page
  closed at any step (the user's ask): unsaved typing kept in the browser; a change file never folded is folded by
  the next to open; a keeper closed between script.md and its note causes no false clash. Two newest History entries
  are no longer combined on opening. Messages say "the shared folder", not OneDrive (the user's ask). Not seen for
  real: two computers on the network drive.
- [x] **FX-3** Takes not saved, and the timeline jumpy while recording (Kiva's report, 2026-12-07: NoModificationAllowedError
  writing a take, Chrome on Linux). Unconfirmed cause: Chrome turns the system's "access denied" into that error; a
  take is rewritten in place, so a share refuses it while the old take is open elsewhere (as FX-1 for script.md).
  Fixed so: each take file is tried again (0.3 to 3 s), then the take is kept on the page and tried every 10 s until
  it goes in, with a message when it does; the report names the file that failed. Timeline: the recording row grows
  every frame (was every 0.2 s), from the cue (■) rather than the click, at the scale it had when recording started
  (everything used to shrink a little on each tick), and keeps its length while the take is saved.
- [x] **FX-4** Save video did nothing (Kiva's report, 2026-12-09: "it makes the rendering popup but then it
  immediately disappears and I never see the output download"). Two faults: a video (or Resolve / Premiere .zip)
  that failed was only noted for Copy details, never shown, so the page just went back to Save; and the format was
  picked on the browser's word alone, though real Chrome says yes to AAC sound (test Chromium says no, so no test
  went that way) and an encoder that says yes can still fail on its first frame. Now each format (MP4 with AAC, MP4
  with Opus, WebM VP9, WebM VP8) is tried on three black frames first and a failing one passed over, and a failure
  shows in the page with Copy details. Seen in test Chromium with AAC made to say yes and fail: the old code did
  just what Kiva saw. Real Chrome's own AAC is still unseen here (docs/known-gaps.md).
- [x] **PF-1** The 5 s check stops rereading everything (fix 1 of 7 from the speed check, asked by the user,
  2026-11-14): it opened every comment file, every take's note and every picture's file each time, so on a slow
  network drive one round took longer than 5 s and the folder never went quiet. Now comment files are opened only
  when a new name appears (they never change), a take's note only when its date or size changes, each folder in the
  Files column is listed once instead of a look-up per file, and a round never starts while the last is running.
  Nothing visible changes. Measured on the made-up big script (before PF-2 and PF-3): idle folder calls a minute
  21,986 → 2,817 on the simulated network drive (21,361 → 2,773 fast); there, adding a comment 10.6 s → 0.8 s,
  opening History 11.9 s → 2.8 s, and the folder now goes quiet between rounds. Save .zip stays about 22 s (its own
  reading of the media). Not seen for real: the network drive.
- [x] **PF-2** Opening a script stops looking at every History file (fix 2 of the speed check, 2026-11-14; nothing
  visible changes, so no mock-up): the browser kept versions keyed by name, size and time, so every open looked at all
  2,000 files' sizes before using them. Now kept by script folder and file name (History files never change), so an
  open lists the folder and opens only new files; a kept version counts only if its id matches the file's name.
  Measured on the made-up big script (2,000 versions), background reading after opening: simulated network drive
  56 s → 15.5 s, fast drive 2.9 s → 2.0 s; folder calls 5,900 → 1,890; the script still shows in about 0.5 s. The rest
  is comments, takes and files, not History. Not seen for real: the network drive.
- [x] **PF-3** The script list's first visit stops reading every History whole (fix 3 of the speed check, 2026-11-14;
  nothing visible changes, so no mock-up): For me only needs History back to the newest send for review, so it is now
  read newest first, 25 files at a time, stopping there (`sinceSend`); with no send it still reads all. Measured on
  the made-up folder (60 scripts, one with 2,000 versions), until the list's counts finish: fast drive 8.5–9.2 s →
  3.6–3.8 s, simulated network drive 84 s → 33 s; read 115 MB → 14 MB; folder calls 16,300 → 10,500. The list itself
  still shows in about 0.4 s (1.9 s on the network). The rest is comments, takes and small Histories never sent for
  review. Not seen for real: the network drive.
- [x] **PF-4** Opening History stops working out comments for all 2,000 versions (fix 4 of the speed check,
  2026-11-15; nothing visible changes, so no mock-up): only the versions shown (and those they cover) get comments;
  older ones are looked at only to see whether an older comment's cell changed first, comparing each row as text and
  parsing only rows that differ, kept in memory for the visit. Measured on the made-up big script, switching to
  History: longest freeze 1.2–1.4 s → 0.23–0.33 s, memory +170–290 MB → +4 MB, fast drive 2.1–2.9 s → 1.2–1.8 s.
  On the simulated network drive the freeze and memory drop the same way, but the wait barely moves (11.6 s → 10.7 s
  on a later visit, 55 s → 53 s on a first): that is History's 2,600 folder calls, not comments. Not seen for real:
  the network drive.
- [x] **PF-5** Typing stops redoing every comment mark (fix 5 of the speed check, 2026-11-15; nothing visible
  changes, so no mock-up): Write found every open comment's quote again on every key. Now the marks are kept per field
  (`lib/quotemarks.ts`) and, once typing pauses (0.4 s), only the fields whose drawn text changed are looked at again;
  the comments, the columns drawn or the rows' order changing still redo them at once. The marks are StaticRanges,
  which the page doesn't keep up to date on every change. Measured on the made-up big script (400 comments), 60 keys
  in row 1, three runs: script time 1.17–1.24 s → 0.75–0.82 s, key p95 48 ms → 32–40 ms. The 2–5 s freeze on
  switching to Review after typing no longer showed before this fix either (nor in PF-1's runs): 0.27–0.31 s longest task
  before, 0.21–0.27 s after (0.26 s → 0.20 s with no typing first). What's left per key is mostly the storyboard
  timeline's layout. Not seen for real: the network drive.
- [x] **PF-6** The voice-over preview stops freezing (fix 6 of the speed check, 2026-11-15; nothing visible changes,
  so no mock-up): decoding the takes was already one at a time; the freeze was joining all of them and turning them
  into one WAV in a single go. Now the WAV is made a slice (about 20 ms) at a time with a pause between, straight
  from the takes without a joined copy, and a change of settings drops a file still being made. Measured on the
  made-up big script (150 takes, 13 min), Export > Voice-over, three runs each: longest freeze 0.69 s → 0.07 s,
  longest frame 0.70 s → 0.10–0.12 s; the takes still list in about 4 s (that's decoding 150 takes) and the file is
  the same, byte for byte. Not seen for real: real webm takes on the user's computer.
- [x] **PF-7** Leaving a script frees its memory (fix 7 of the speed check, 2026-11-15; nothing visible changes, so
  no mock-up): the file previews' page-long watcher (`lib/near.ts`, AP-39) was made inside the first call, so its
  callback shared that call's variables and kept the first script opened in a visit alive for the rest of it: its
  rows (30,000 page elements) and all 2,000 History texts (101 MB of the 112 MB). Now the watcher is made in its own
  function. Measured on the made-up big script, heap after clean-up: back on the list 112 MB → 5.5 MB (the list alone
  is 3.7 MB), opening it again 227 MB → 120 MB (the first open is 120 MB), four rounds alike. Not seen for real:
  real Chrome/Edge on the user's computer.
- [x] **PF-8** A quieter 5 s check (no change to `.studio/`): History is listed once a round instead of about twice, and
  take notes are looked at every 30 s (and at once after your own recording) instead of every 5 s. About 230 → 30 calls
  a round for each computer with a script open. Trade-off: someone else's new take shows up to 30 s later.
  Done 2026-11-15: after PF-15 only rounds that look inside (someone's note, the 2-minute full look) list History, so
  that's where it counts; the keeper's sync hands its listing to the tab counts. Measured (perf/pf-8, simulated drive):
  3 min in Write with someone saving every 30 s, 3,255 → 1,872 calls; nobody else saving, 478 → 455 in 2 min.
- [x] **PF-9** Comments remembered across visits, like History (HI-3): comment files never change, so the browser keeps
  them (IndexedDB) and a later visit opens only new ones. No change to `.studio/`. Later visits to the big script: about
  1,200 calls (12 s simulated) → a handful. Trade-off: none seen; a cleared browser reads them all again.
  Done 2026-11-15: `listNotes` keeps notes in `script-studio-comments`, by script folder and file name, through the
  same store code as History (`browserStore` in lib/versioncache.ts). Measured (perf/pf-9, simulated drive): a later
  visit opening the big script, 1,699 → 496 calls and 13.2 → 4.3 s; the first visit's opening, 7,470 → 6,273 calls
  (the list had already read the comments for its flags, and now keeps them).
- [x] **PF-10** Several reads at once: History, comments and Save .zip open files one after another; eight at a time
  hides most of the drive's delay. Same traffic, roughly 4–6× less waiting on a first visit (open the big script, about
  60 s simulated) and on Save .zip's media. Trade-off: short bursts of eight requests at the drive.
  Done 2026-11-15: `eachAtOnce` (lib/atonce.ts) in History's reads, comments, takes, the list's take dates and Save
  .zip's media; results kept in the same order. Measured (perf/pf-10, simulated drive, same calls and bytes): first
  visit, the list 32.3 → 10.6 s and opening the big script 53.5 → 9.0 s; a later open 4.6 → 3.0 s; Save .zip
  23.0 → 5.1 s (7.0 s when reads at once share the 30 MB/s). Bursts reach about 32 on a first visit to the list (four
  scripts at a time, eight reads each); unseen on the real drive.
- [x] **PF-11** Open a script with only recent History: opening reads History back to the newest send for review (as the
  list does, PF-3); older versions only when History or Print needs them. A new computer opening the big script: about
  6,000 calls and 100 MB → a few hundred calls. No change to `.studio/`. Trade-off: saving and the tab counts must work
  from the recent part alone (to check carefully); the first History visit on a new computer is still slow.
  Done 2026-11-15: `recentVersions` (lib/history.ts) reads back to the newest send and, when no review ended after it,
  to the review end or send before (Review's round and the tab counts need it), and to the last visit for RV-15's marks.
  Saving, Review, holds and the tab counts use it; History, Print, the exports and Send for review (official numbers
  count them all) read everything. Unit tests check each gives the same answers as the whole History; one known
  difference: a round that ended before two sends in a row isn't found. Measured (perf/pf-11, simulated drive): first
  visit opening the big script, 6,270 calls, 100.5 MB, 10.4 s → 795 calls, 5.4 MB, 3.3 s; the first History visit there
  went from 60 calls to 5,545 (7.4 s), as planned.
- [x] **PF-12** A shared summary per script for the list (set aside in AP-40 until first visits prove slow): whoever
  saves a script also writes a small written-once file with its title, status and counts, so a computer new to the
  folder reads one file per script. First visit's counts: about 10,400 calls (33 s simulated) → a few hundred (about
  3 s). Trade-off: For me depends on who you are, so the summary must hold each person's part; a summary older than
  the script's files is read the slow way. Built 2026-11-15 (lib/summary.ts, `.studio/summary/`): the list
  leaves one after reading a script the slow way; For me per name plus "anyone". Measured (perf/pf-12, made-up folder,
  10 ms a call): a new computer's list 10,393 calls / 10.6 s → 1,319 calls / 1.9 s; the folder's very first visit
  pays +421 calls once.
- [x] **PF-13** History in chapters (left for later in HI-3): every 100 older versions are packed into one written-once,
  compressed file (whole copies kept, as decided), and the single files are removed after a while, like change files.
  Every listing of History shrinks from 2,000 names to about 20 (the 5 s check, the list's fingerprint, History), and a
  new computer reads about 20 files and roughly 25 MB instead of 2,000 files and 100 MB. Trade-off: the biggest change
  to `.studio/` (docs/studio-folder.md); a single version can no longer be opened in Notepad from Explorer.
  Built: `.studio/chapters/` (gzip, named by the first and last version file and a random id); the keeper packs one
  chapter per check once 125 are loose (25+ newest stay single), and removes the single files a chapter holds 3 days
  after packing (computers still syncing, tabs on an older copy of the app). Measured (perf/pf-13, made-up folder,
  simulated drive): History on a new computer 5,545 calls and 95 MB → 127 calls and 22 MB; the big script's History
  2,000 files → 100 files + 19 chapters.
- [x] **PF-14** No checks while you're away (the user's idea, 2026-11-15): a tab in the background already skips the 5 s
  check (and checks at once when you come back); now a script left open with no mouse, key or scroll for 2 minutes
  stops checking too, and catches up the moment you move. The "… is editing" file also stops, so others see "last
  seen 3 min ago", which is true. An away keeper hands over to the next person editing, as when a laptop sleeps.
  An away computer then makes no folder calls. Trade-off: others' saves show on your screen only once you move.
  Done 2026-11-15 (`lib/away.ts`): playing, recording or the teleprompter count as being there; back, you rejoin as the
  newest, so a keeper who took over keeps script.md. Measured (perf/pf-14): 5 idle minutes in Write 1,304 → 478 calls,
  0 a minute after the first 2; moving again costs one catch-up (240 calls, the full look that was due).
- [x] **PF-15** One "what's new" folder for the whole drive (the user's ask for the smallest footprint, 2026-11-15):
  whoever writes anything (a save, version, comment, take, flag) also writes a tiny written-once note in the picked
  folder's `.studio/news/` naming the script and what changed; notes over a day old are removed by whoever sees them.
  The 5 s check and the script list then list that one folder instead of each script's versions/, comments/,
  voice/ and changes/: about 30 calls a round (after PF-8) → 1–2, and the list's look on every window focus (hundreds
  of calls, estimated from the code) → 1–2. Still peer-to-peer: every note is a new file, so nobody can clash.
  Trade-off: a change made outside the app (Notepad, a file dropped into assets/ in Explorer) leaves no note, so a slow
  full check every couple of minutes stays as the safety net; one extra small write per save.
  Built: `lib/news.ts`; notes are kept an hour, not a day (only the 2-minute full look needs to trust them, and a
  shorter list is cheaper to read every 5 s). The open script's check still lists `editing/` each round. Measured
  (perf/pf-15 in the project files, simulated drive): 30 s idle in Write 1,371 → 65 calls; back to the list 957 → 2.
- [x] **PF-16** Check fast only when someone else is there: every 5 s while another person's "… is editing" file is
  fresh, every 30 s when you're alone in the script (most of the time). About 6× fewer rounds when working alone.
  Trade-off: someone who just opened the script is noticed up to 30 s later; their first save then switches to 5 s.
  Done 2026-11-15: the timer still ticks every 5 s, but alone a round starts only 30 s after the last. Measured
  (perf/pf-16, simulated drive): 4 min alone in Write, 910 → 518 calls (a quiet minute 130 → 32; the rest is the
  2-minute full look); with someone else in it and saving, unchanged (2,240 → 2,229).
- [x] **PF-17** Keep folder handles for the visit: each round looks up the script folder, `.studio/` and its folders
  again by name (about 15 look-ups a round, 400+ while opening the big script). Kept once found, and looked up again
  only if a call fails (folder renamed or moved). No change to the drive's files; small but free.
  Done 2026-11-15 (`lib/dirs.ts`): look-ups at once share one call, a listed folder keeps what was found inside it,
  a folder that isn't there is asked for again, and a failed try in `patiently` forgets them all. Also: a missing
  folder's files count as missing without a look-up each. Measured (perf/pf-17, simulated drive), folder look-ups:
  first visit to the list 1,614 → 539, 2 min on the list 376 → 60 (all calls 1,027 → 711), 3 min alone in Write
  49 → 8, opening the big script 47 → 6.
- [x] **PF-18** A slower "… is editing" heartbeat: a new file every 60 s instead of 30 s (each costs a write, a listing
  and a removal), with "gone" after 3 minutes instead of 2. Half the heartbeat traffic. Trade-off: a closed laptop
  shows as editing up to a minute longer, and the keeper hands over a minute later. Built 2026-11-15 as specified
  (`HERE_EVERY`, `FRESH_FOR`); measured in perf/pf-18 of the project files.
- [x] **PF-19** The timeline scrolls smoothly with many photos (the user, 2026-12-04; a fix, nothing visible, no
  mock-up): its blocks showed each photo as the file itself, so Chrome decoded every camera photo again each time it
  scrolled back into view. Now they show the small copies Write's previews use (AP-39, at most 240 px tall); the
  playing preview still shows the photo itself. Measured with 60 made-up 4000 × 3000 photos, zoomed in, one pass back
  and forth with the wheel in test Chromium: photo decoding 21–23 s → 0.02–0.06 s. Dropped frames in headless Chromium
  were too noisy to compare (1,000–2,000 either way). Probe in perf/timeline-photos of the project files. Not seen for
  real: real camera photos in Chrome/Edge on the user's computer.
- [x] **PF-20** Saving a comment answers sooner (Kiva, 2026-12-07: "finish" on a comment was slow over a VPN; a fix,
  nothing visible, plan agreed by the user): Add comment, Reply, Resolve, Put on hold, Accept and Reject waited for the
  comment's file, then the news note, then a listing of the whole comments folder (slower as comments pile up). Now
  the button answers once the comment's file is written: the new note goes straight onto the screen in its place by
  time (`withNote`), the news note is written after, and the 5 s check brings others' comments as before. Comments
  resolved by a save (RV-24) do the same. Notes this tab wrote stay in every answer of `listNotes` until a listing
  shows them, so a check that started before the write, or a drive slow to list a new file, can't drop them.
  Tested: the e2e test counts no listing of the folder during a reply (one before the change). Not seen for real:
  the gain over Kiva's VPN.
- [x] **PF-21** The asset browser is quick (Kiva, 2026-12-08: "crazy slow", with their idea of preloading the open
  script's thumbnails; nothing visible but smoother thumbnails, plan agreed by the user, copies kept across visits):
  "Reuse a file…" read every photo of every script at full size, one after another, on every opening, and drew each
  4000 px photo in a 170 px tile. Now a picture's small copy (AP-39's, about 20 KB) is kept in this browser
  (IndexedDB `thumbs`, `lib/thumbs.ts`, by script folder and path, made again when the file's size or date changes,
  dropped after 30 days unused); an open script makes its own in the background (`warmThumbs`); the window shows this
  script's files at once, reads the other scripts four at a time and shows each as it comes, and makes a tile's
  thumbnail only when it comes into view. The Assets tab shows each thumbnail as it's made and no longer makes them all
  again after every edit; Write and the timeline use the kept copies too. `listScripts` reads folders eight at a time.
  Measured in test Chromium (perf/asset-browser in the project files: 10 scripts of 8 camera photos, a 10 ms delay
  per folder call): photos read on opening 466 MB → 78 MB the first time and 0 MB after, even after a reload; first
  tiles 1.4 s → 0.2 s; tiles in view drawn 1.4–1.9 s → 0.2 s once kept. Not seen for real: the gain over Kiva's VPN, and
  whether the harsh look Kiva saw is gone (headless Chromium drew both about the same).
- [x] **PF-22** The timeline's videos kept in memory while the script is open (Kiva, 2026-12-08: videos often didn't
  load on the timeline over the VPN; plan agreed, pick A: only while the script is open, a cap changeable in Settings,
  1.5 GB to start; mock-up https://claude.ai/artifact/QW9CqqZzLuGDsBaWnftqHt). Folding, opening or playing the drawer
  threw its video links away and the preview kept the dead ones until every file was read again; every cut streamed
  from the drive. Plan: copy each video into memory in the background, nearest the playhead first, kept until the
  script is left; copied again only when its date changes; past the cap, videos stream as now.
  Built (`lib/videokeep.svelte.ts`): a thin bar on a video's block while it copies and "Loading videos for smooth
  playing, n of m" on the open drawer's bar; the cap is Settings > Timeline > Videos kept in memory. Fixed on the way:
  the preview's URLs freed by folding were still handed to it (Timeline empties them), and a video moving to its copy
  mid-shot doesn't restart. Ahead of it (PR 436): an edited video in the preview paused the script. Tested: a kept
  video still plays after its file on the drive is replaced, through fold, unfold and two plays (fails without the
  copy); the cap at 0 and raised in Settings. Not seen for real: Kiva's VPN, real camera files, and memory use with big
  videos.
- [x] **AP-69** A wiki (asked by the user, 2026-11-23): the team's notes, sources, citations and small HTML
  calculators or simulations, beside the scripts. Mock-up: https://claude.ai/artifact/U3HJuHU3DPxYkYLKzYmRrP, agreed
  by the user (2026-12-03, "everything looks good" once linking and citing were one). Agreed: a `wiki/` folder in the
  shared folder (never this repo), one Markdown file per page named by its title, pictures in `wiki/assets/`, sources
  as `wiki/sources/<short-name>.md` (front matter: title, author or publisher, link, date; shared with AP-8). Anyone
  edits any page; no comments, never shown in Review. No History for every save, only major versions (a "Save as a
  major version" button; Versions lists those). A Wiki tab on Write's right edge under Planning and Comments, a panel
  that can open wide, and a Wiki button on the script list. A row points at a page only by citing it (AP-8's Cite,
  one picker for sources and pages, the same [1] mark and card; tag `[@wiki/Page#Heading]`; print leaves plain pages
  out); `[[Page]]` links only between wiki pages. Every page and source lists where it's cited. `.html` files run in
  a locked box (no folder, no internet, no saving; needs its own sandboxed origin under SE-1's policy, and the sealed
  app's case). The shared asset browser (AS-1) gets a Wiki group first and opens from wiki pages. Built after the
  checkbox feature and AP-8. Built 2026-12-04 (lib/wiki.ts, lib/wikitext.ts, screens/Wiki*.svelte, docs/wiki.md):
  calculators run in public/sandbox.html, framed with `sandbox="allow-scripts"` under its own policy (no address),
  allowed by the app's `frame-src 'self'` and a second Cloudflare header rule for that path; the sealed app shows a
  note instead. Sources open as pages and are edited in place (no major versions for sources). The example has a
  small wiki (docs/example/wiki/).
- [x] **CU-1** A cleanup round (asked by the user, 2026-12-03), after the wiki (AP-69) ships, in its own thread. In the
  user's words: remove orphaned code; find code that is reused and turn it into helper functions; split long files
  into smaller dedicated ones to reduce token usage and increase specificity; update the documentation, the tour and
  the example file as relevant; and make sure work since the last cleanup has not broken settled features or code.
  Done 2026-12-04; nothing on screen changed apart from the example and the tour. Every browser test (394) and unit test (574) passed
  on main first. Orphans: unused imports and a prop, `rowById`, and 40 exports nothing outside their file used;
  `noUnusedLocals` is now on, so `npm run check` catches the next one. Helpers: `writeFile` (14 copies of a file
  write, now aborted when it fails), `randomId` (9 copies), `studioFolder` (7), `freeName` (3: assets, the wiki's
  files, a comment's files). Splits: Timeline's row panel (`TimelinePanel.svelte`) and its push past the bottom
  (`lib/drawerpush.ts`), 853 → 653 lines; the Editor's messages (`Toasts.svelte`) and RV-15's marks
  (`lib/visitmarks.svelte.ts`), 801 → 762; Export's voice-over (`lib/voicejoin.svelte.ts`), 553 → 506. Left whole:
  `saving.svelte.ts` (605, one class at the heart of FX-2 saving, not worth the risk), Write (582) and Review (503).
  The example's row 5 now cites its wiki source, and the tour's side panel step names the Wiki and Cite.
- [x] **CU-2** The standard cleanup again (asked by the user, 2026-12-08: "the standard cleanup", CU-1's list), for the
  work merged since CU-1 (PRs 403 to 434). Done 2026-12-08; nothing on screen changed apart from two tour lines and one
  size format. Every browser test (441) and unit test (628) passed on main first. Orphans: 5 exports nothing outside
  their file used (`READ_WPM`, `STILL`, `REMOVED`, `SPEEDS`, the `Matrix` type). Helpers: `knob` (lib/knobs.ts, 8
  copies of a test-shortened wait read from localStorage), `fullLength` (a video's length, 2 copies in the Edit window
  and its player); Prune's own size format gave way to `sizeText`, as everywhere else (so 1024-based: "202 MB" where it
  said "212 MB"). Splits: the Undo toast's run of deletes (`lib/deletes.ts`, with a unit test), Editor 836 → 801; the
  timeline's picture loading (`lib/timelinepics.ts`), Timeline 710 → 673; the Edit window's filmstrip, magnifier and
  length (`lib/clipmedia.ts`), EditClip 611 → 571. Left whole: `saving.svelte.ts` (as in CU-1) and `voice.svelte.ts`
  (606, the takes' saving, kept whole for the same reason). The tour's Pictures and files step names ✎ Edit on a video,
  and its timeline step names View (speed and the words over the preview); the example already shows the round's
  features (AP-74).
- [x] **AS-3** Clear out files no row uses (asked by the user, 2026-12-04: "an option to prune media that isn't in any
  row"): find the files in a script's assets/ that no row's Files or Timeline line names, list them for a check, and
  take them out in one go. Mock-up: https://claude.ai/artifact/4oygLFFApoZujmY5vJL5nq, agreed by the user (2026-12-04,
  with broom C of board C on the button and the Undo toast; no "added in the last hour" exception). A "Not used in any row"
  group at the bottom of Assets: thumbnails, sizes, tick boxes (all ticked), "last in version r9" for a file only an
  older version named; one button moves the ticked files into the script's removed/ folder (the drive has no Recycle
  Bin), Undo for 5 s, emptied by hand in Explorer. Used = any row's Files or Timeline line, teammates' unsaved change
  files included. Takes, wiki files, citation pictures and comment files are outside assets/ and never touched.
  Built 2026-12-04 (lib/prune.ts, screens/Prune.svelte, screens/BroomIcon.svelte): instead of the hour's grace, a file
  in removed/ that a row names again (a teammate's row saved after the move, a deleted row brought back) is moved back
  to assets/ by the missing-files check. Moves use the browser's move where it has one, else copy and delete.
- [x] **AS-4** No duplicate files (asked by the user, 2026-12-04: "if two files are the EXACT same aside from maybe
  meta data they shouldn't be added at all"): adding a file (Choose a file, drop, paste, From other scripts) that is
  already in the script's assets/ uses the file that's there instead of copying it as "name 2". Same bytes, or for
  JPEG and PNG the same picture data with only the metadata (EXIF, XMP, text chunks) different. Only files of a
  matching kind and close size are read, so it stays quick on the network drive. The user's pick (2026-12-04): stop
  new duplicates only; ones already in assets/ stay (AS-3's prune sweeps up copies no row uses). Built 2026-12-04
  (lib/samefile.ts, in `addAsset`, so Choose a file, drop, paste, the timeline's pictures, From other scripts and Use in
  script all get it); a row that already has the file gets nothing new (`withLine`).
  Fixed 2026-12-07 (the user: "you can drag an image into its own row section as a .webp which makes a duplicate"):
  Chrome drags a tile's picture as a file (the preview's small .webp), which was copied in. Now a tile dropped on its
  own row does nothing, and on another row adds the same line (same file, no copy); any other picture the app made
  (timeline, Assets) can't be dragged (lib/filedrag.svelte.ts `tileDrag`).
### UI audit (asked by the user, 2026-11-15)

- [x] **AS-5** Edit a video: cut, speed, mute, reverse, crop (asked by the user, 2026-12-07: "cutting, speeding up, and
  muting a video file to the per asset controls", "like alil edit button", "also add reversing", "cropping both
  regular rectangular and a dynamic rectangular crop like the type used for documents to flatten them out"; mock-up
  https://claude.ai/artifact/YVPwriHjoQVMXmHD9dquki agreed, with the mute toggle redone as the app's segmented switch).
  Built so: ✎ Edit in a video tile's strip opens a window: the cut on a filmstrip (yellow ends, keys, or times typed),
  Crop (None / Rectangle / Flatten, four corners straightened like a document scanner), Speed (the timeline's slider),
  Sound (On / Muted), Direction (Forward / Reverse), the edited length, ▶ as edited, Reset. Kept on the file's line
  (`(edit: …)`, docs/script-format.md); the file is never changed. The tile shows badges and plays as edited; the
  timeline times and plays it (run-on uses the edited length); the video export picks, crops and straightens its
  frames and cuts or leaves out its sound; Resolve / Premiere get the in point, a Time Remap and a Crop filter, and a
  marker with a flattened crop's corners. Reversed plays without sound. Videos only for now (the user, 2026-12-07). Then (the user, 2026-12-07): a red bar on
  the filmstrip while it plays as edited, the lengths no longer rewrap as the cut is dragged, a magnifier while a corner
  is placed, zoom (− / +, Ctrl + wheel), each crop shape kept while the window is open, and a rectangle that snaps to
  halves, thirds and quarters of the picture (Alt drags freely), for collages. Round 2 (Kiva, 2026-12-08, agreed on a
  playable mock-up https://claude.ai/artifact/YFdn3WJFcd8XUdquVLzuCr): ▶ plays in place from the playhead, round and
  round the cut, with every control live while it plays; Pause brings the playhead back; Whole frame / Result chooses
  what the stage shows; guides while a rectangle is dragged (the lines it can snap to, sizes in blue, the one it's on
  lit, a ruler round the picture); Space, ← → a frame, I / O set the cut, Shift keeps the video's shape; no scroll bars
  at 100% when a corner touches the edge.
- [x] **AS-7** Copy edits from another video (Kiva, 2026-12-08: "select properties from other edited videos to inherit,
  either inheriting just the cropping or also the speed, all the attributes"; mock-up
  https://claude.ai/artifact/WrtVYQ4YjE7esmF1AaWF53 agreed: the cut starts unticked, this script's videos only).
  Built so: Copy from another video in the Edit window's header (shown when the script has another edited video) opens
  a panel: the script's edited videos with their badges, a tick box for each part the picked one changed, and Copy. A
  note says what was copied, with Undo; Done writes it as any edit. A copied cut is kept inside this file's length.
  - [x] **AS-7b** Copy edits between pictures (Kiva, 2026-12-16: "copy edits to other photos just like I can with
    other videos"; mock-up https://claude.ai/artifact/6RF874CtDQRDPfpA1joMdv; picks: pictures copy from pictures only,
    one at a time like videos). Built so: a picture's Edit window has Copy from another picture, with Turn and Crop.
- [x] **AS-8** Slide the cut along the video (Kiva, 2026-12-08: "drag the in out box back and forth to reposition";
  mock-up https://claude.ai/artifact/VkwAzZQ4kxEuu3rXyiMeAa agreed, pick A: grab the box anywhere). Built so: the yellow
  box on the Edit window's filmstrip is dragged anywhere inside to move the whole cut, its length kept, stopping at the
  video's start and end; a click that doesn't move 4 px still sets the playhead; the tag reads both ends while it moves;
  picked with Tab, ← → slide it 0.1 s (Shift: 1 s). The ends still change the length.
- [x] **AS-9** Reorder a collage's pictures, and four in a 2×2 grid (Kiva, 2026-12-08: "Add reordering collage
  assets. Also when 4 assets make them each be in the corners of a grid"; mock-up
  https://claude.ai/artifact/B6mL4mG7S9ZrSGigJ6dRW8 agreed, picks A, A, A; then "have them dragged so they are arranged
  as they will be in the collage spatially"). Built so: in Collage, the row's panel shows the pictures placed as in the
  frame (`CollageArrange.svelte`); drag one onto another, or press an arrow key, to swap them. The order is the row's
  Files order (no format change), so Sequence and Write follow. Four make a 2×2 grid in reading order, wide or upright,
  on the block, the preview, the video and Resolve / Premiere (`lib/collage.ts`); a track per picture is scaled and
  moved to its place (Basic Motion Center, unseen in the real apps).
- [x] **AS-12** A sequence inside a collage (Kiva, 2026-12-11: "I want sequence and collage where a group of clips can
  be put in sequence and then put in a collage with other stuff", then "What about reordering the sequence can we add
  that in there too"; mock-up https://claude.ai/artifact/Lf5eQmQPAMzJHcQxeWjFFj agreed, picks: A link buttons, equal
  shares plus cut on a word, "Go, build it" in three PRs). One level only: a place of a collage holds one picture or a
  few that take turns there. Part 1, built: `same place <path>` on the Timeline line (the picture shares the place of
  the one before it; the order stays the Files order), `places` on a row's block (lib/timeline.ts), the panel's
  numbered line (`PlaceLine.svelte`: + links two neighbours, the chain unlinks, a picture carried onto another or
  moved with ← → changes the order, places keeping their sizes), the arrange box by place, Cut on a word for the one
  place with turns, the timeline block and the playing preview (each inner cut is a new shot, a video elsewhere made
  ready at its moment). Libraries: none new (dnd-kit carries the chips, through Lift). Parts 2 and 3, built together
  (both exports go through one plan, lib/editxml.ts `stretches`): the video and Resolve / Premiere's "one picture"
  draw a collage per stretch between turns, a video going on over a cut; "each on its own track" is a track per
  place with its pictures one after another.
- [x] **AS-12b** The line's join button, redrawn (Kiva, 2026-12-14: "the collage sequence thing design of the buttons
  isn't great": icons too small, the round highlight an ellipse; pick B "one quiet chain" on
  https://claude.ai/artifact/EV5iatAkXchdV5q5zAzzX1). One chain between two pictures, open (grey) or closed (on the
  accent tint, joining the two chips), in place of the dashed + and the solid blue block: `IconButton` with Lucide's
  `link` and `link-broken` and a tooltip. The ellipse was app.css's `.link` min-height on a class of the same name;
  the button is now 28 × 28 with an 18 px icon and `timeline.spec.ts` measures it. Nothing else changes.
- [x] **AS-6** Crop photos too (the user, 2026-12-07: "We will talk about photos later"): the same window with only
  Crop for pictures, e.g. a whiteboard photo flattened. Mock-up https://claude.ai/artifact/DPtnG32s5Ky499JzRNbMmL;
  Kiva's picks (2026-12-11): the crop kept on the file's line (not a new file), and Turn left / right added. No new
  library (cropperjs and svelte-easy-crop crop rectangles only; Chrome and Edge turn a phone photo upright
  themselves, so exifr isn't needed).
  - [x] **AS-6a** ✎ Edit on a picture's tile: Turn and Crop, kept on its line (`turned right, crop …`), drawn on the
    tile and in the timeline's preview (lib/clipedit.md `sourceCrop`, lib/warp.md `picturePart`).
  - [x] **AS-6b** The exported video and Resolve / Premiere follow a picture's turn and crop: the video draws it so
    (`picture`, lib/editmedia.ts), and the zip carries it drawn as `name-edited.png` (no crop filter: both apps show it
    as the script does); a collage's pictures too.
  Risk: small; phone photos carry a rotation (EXIF) that the video crop window never had to handle.
- [x] **AS-10** Name the files one by one (asked by the user, 2026-12-10: "a button in assets that takes you through
  assets one by one to give them names"). Built (Kiva's picks, mock-up https://claude.ai/artifact/UnhKLdNuTyLg9Zdjqw6BMq,
  layout A): "Name files one by one · n" in Assets, shown only when files in assets/ have a camera's name (IMG_, DSC,
  PXL_, Screenshot, long numbers); one large picture, the row's words, a name box, Back, Skip, Rename and next. A
  rename changes the file and every row that names it (Files and Timeline), as one Undo / Ctrl+Z step
  (lib/naming.md). No library fits (PhotoSwipe, GLightbox only repeat the app's own window).
- [x] **AS-13** Edit a placeholder's words in Images & files (Kiva, 2026-12-11: "can't edit placeholder text in the
  images and files section"; it had never been built, only links could be renamed). Built (Kiva's go on a five-line
  plan): a note of something to find has the link's pencil, a double-click or F2 and Edit on its right-click menu,
  opening one box in place of the chip; Enter saves, Esc keeps the old words, an empty box changes nothing, a credit
  or ` (timeline)` stays (`namedWords`, lib/fileline.ts). Locked: no pencil. No library: it is the link's own box.
- [x] **AS-11** Add several reused files at once, and change the order of a row's files (Kiva, 2026-12-11: "need to
  be able to add more than one file at a time to images and files from reuse", "Changing order of things in
  sequence"). Built (mock-up https://claude.ai/artifact/JMZivy5dXuY1FVKWQztPSa, Kiva's pick "tick to pick and cntrl
  and shift as helper, aka both"): in Reuse a file a click ticks a file, numbered in the order picked, Ctrl+click
  does the same, Shift+click ticks a run, and "Add 3 to row 4" adds them in that order (the wiki page's Reuse too);
  the `pick-keys` helper says "Shift+click ticks a run". A file's grip carried up or down in its own row moves it
  there, with a blue line where it lands. Libraries: dnd-kit (already the carry) does the drag; the tiles stay the
  window's own toggle buttons (bits-ui's ToggleGroup would have changed the window's focus and markup for no gain).
- [x] **AS-15** Video previews in Reuse a file (Kiva, 2026-12-11: "The lack of video preview on the file picker is an
  issue"). Built (mock-up https://claude.ai/artifact/K1M8fQy21gjWypMgXPBGaS, Kiva's pick B): a video's tile shows its
  still and length (the still kept in the browser as a picture's copy is, PB-9), and the pointer across it skims
  through ten stills made in a worker the first time (lib/frames.ts `stillsAt`, as the Edit window's filmstrip), with
  a thin bar for where it is. No new library: Mediabunny already decodes them.
- [x] **UX-1** A voice-over take is gone in one click: the × beside it deletes the recording file at once, with no
  Undo (seen). The same × sits in "Outdated" on that line, where it only hides the label. Fix: Undo for a few
  seconds, as rows have (keep the file until it ends), and words instead of × for "the take still matches".
  Done 2026-11-15 (board 72): one shared Undo (`lib/undo.svelte.ts`) for the Editor; the take's sound is read into
  memory before the delete and written back by Undo. The user kept the × in Outdated as it is.
- [x] **UX-2** Recording a row again replaces its take as soon as the new one stops; the old one can't come back.
  Fix: keep the old take until the new one is kept, with "Undo, keep the old take" in the same toast.
  Done 2026-11-15 (board 72): the old take is read into memory just before the new one is written; Undo writes it back.
- [x] **UX-3** Switching tabs loses your place: Write scrolled to row 20, Review, back to Write lands at the top
  (seen). Fix: each tab keeps where it was, or opens at the row you were on.
  Done 2026-11-15: each tab keeps its place (`lib/tabplace.ts`), held while the tab's height settles. Also fixed:
  focusing a button in the top bar (Tab, a click) scrolled the page up, since html's scroll padding hid the bar's own place.
- [x] **UX-4** The top bar (tabs, Saved, Send for review) scrolls away on a long script; to switch tabs you scroll to
  the top first (seen). It already stays up while playing. Fix: keep it up always (it is one thin line).
  Done 2026-11-15 (board 75, agreed by the user): the bar sticks always; what stuck to the top (column headings, Find,
  the side panel, Review's comments) sticks under it (`--bar-h`).
  One line at 1280 (the user, 2026-11-15): with Presence and the ? menu the bar wrapped to two lines; tighter tabs,
  buttons and gaps, "Send back" in Review, and "Ana · 3 h ago" keep Write and Review on one line (narrower, it wraps).
- [x] **UX-6** Clicking a card in the Comments panel always scrolls Write to its row, even when the row is already on
  screen. Fix: scroll only when the row is out of view, as Write's other jumps do. Done 2026-11-15.
- [x] **UX-7** The formatting toolbar (bold, italic, link) goes off the top of the screen when the field's top is at
  the top of the window (seen), and in a long paragraph it sits at the field's top, far from the selected words.
  Fix: put it above the selection, or below it when there is no room.
  Done 2026-11-15 (board 73): above the words from where they start (`lib/caret.ts`), below them under the column
  names or the top bar, slid in to stay inside the window.
- [x] **UX-8** The timeline's hover text runs off the right edge for the last clips (seen, row 5 cut off). Fix: line
  it up with the clip's right edge near the end, as PR #165 did for the Feedback panel. Done 2026-11-15.
- [x] **UX-9** A new comment loses its words: switching Comment ↔ Suggest a change clears what was typed, and
  selecting other words and pressing Comment starts empty. Fix: keep the typed text across the switch, and keep the
  unsent draft (or ask in the page) before starting another.
  Done 2026-11-15: both the comment and the changed words survive the switch; other words keep an unsent comment
  (a suggestion starts from the new words); Cancel or sending clears it.
- [x] **UX-10** Removing a file or link from a row (×) has no Undo (seen), while deleting a row does. Fix: the same
  Undo toast. Done 2026-11-15 (board 72): "leaf.jpg removed from row 1." with Undo; the file stays in assets/.
- [x] **UX-11** Restore this version (History) replaces the script in one click and goes to Write, with no Undo. The
  old text is still in History, but that isn't obvious. Fix: "Restored v3. Undo" toast.
  Done 2026-11-15 (board 72): "Restored the version from Nov 9, 2:41 pm. Undo goes back to what you had." Undo saves
  the text as it was, as an ordinary save.
- [x] **UX-12** Play the script pulls the page back to the playing row every time it moves on, even when you have
  scrolled away to read something. Fix: stop following once you scroll; a "Back to the playing row" button.
  Done 2026-11-15 (board 74, `lib/followrow.ts`): your own scrolling (wheel, touch, keys, scroll bar) stops it;
  "↓ Back to row 6" sits under the top bar (not at the bottom, where the pinned timeline is) and follows again.
- [x] **UX-13** Small ones: the top bar's buttons change with the tab (Send for review only in Write, Approve only in
  Review, Find and replace only in Write's ⋯), and Remove from the folder (People) has no Undo. Fix: say where the
  missing button is ("Approve is in Review"), and Undo for Remove.
  The pointer is done (2026-11-15, board 75): "In review · Approve in Review" in Write, "Draft · Send for review in
  Write" in Review, each a link to that tab; Ctrl+F in Review opens Find in Write. Undo for Remove is in the People
  window (board 72, done 2026-11-15).
  The pointer links were taken out again at the user's ask (2026-11-15): "In review" beside them says enough. Ctrl+F
  stays.
- [x] **UX-14** Find and replace couldn't be undone with Ctrl+Z (the user, 2026-11-16: "everything that can be done,
  should be able to be undone using Ctrl+Z"). Done 2026-11-16 (bug fix, no mock-up): one Ctrl+Z and Ctrl+Y for the
  script in Write (`lib/steps.ts`): typing (a box's typing is one step), formatting, Replace, Replace all, moves, adds,
  deletes, § and ¶, pastes, Put it back, files in a row, the timeline, credits, Restore. Also from the find bar.
  Others' saves since stay; a place someone else changed since can't be undone (said in the page).
- [x] **UX-15** Ctrl+Z for what isn't the script's text: a take deleted or recorded again, a flag set or cleared
  (the Undo toast covered takes; flags had none). Done 2026-11-16: takes (deleted, recorded again, a first take) and
  flags (set, cleared, note changed) are steps in the same Ctrl+Z / Ctrl+Y order as the text; a toast's Undo and
  Ctrl+Y agree. Left out on purpose: comments (Undo on their cards), status changes and official versions (others
  are told at once), the planning panel's box (the browser's own undo).
- [x] **UX-16** The Undo toast stayed 10 seconds whatever you did (the user: "the undo panes stick around way too
  long"). Fix: 5 seconds, and it goes at once when you carry on (a key or a click anywhere but the toast; Tab and a
  lone Shift, Ctrl or Alt don't count, so Undo can still be reached by keyboard). Done 2026-11-16.
- [x] **UX-17** Dragging a scroll bar felt far less smooth than the wheel (Kiva, 2026-12-07). Cause: Chrome eases a
  wheel turn but moves the box straight to the mouse while its own bar is dragged (about 10 px of a long comment list
  per pixel of mouse), and a page can't change that. Fix (mock-up agreed, then "every single scrollbar in the app"):
  every scroll bar is the app's own thin grey bar that glides to where it's dragged, as the wheel does; the browser's
  bar keeps its room, so nothing moves (lib/glide.md). Done 2026-12-07. Then (Kiva: the glide lagged on a fast drag)
  the thumb stays under the cursor and the list catches up faster the further behind it is.
- [x] **UX-18** Settings from the script list (Kiva, 2026-12-10: reaching it only from inside a script was annoying).
  Mock-up https://claude.ai/artifact/5rG8fCFePFDyyfmAPPJmAK, Kiva picked A: a round gear beside ? on the list's bar opens
  the same Settings window, every section included (Citations too: the list knows the team's folder). Only "Use N"
  under Read time needs an open script's takes, so it doesn't show there. ? and the gear share `.round` (app.css).
  - [x] **AS-21** Find a loop, and Repeat (Kiva, 2026-12-14: "add a find a loop feature"; picks and Go 2026-12-18,
    mock-up https://claude.ai/artifact/P8vgf3eKoiop4ciR5rKFrz): Find a loop in a video's Edit window reads the file
    small and marks its three best loops in green under the filmstrip (best on top); a click sets the cut there.
    Repeat (`repeats` in the edit) plays a short cut round and round till its row ends, in place of holding the last
    frame: switched in the Edit window ("When the row is longer") or the timeline's "ends early" box. Plain cuts at
    each join (no blend). Play, the MP4 (picture and sound) and the Resolve / Premiere export (the clip placed again
    per round) all repeat it. Library: pixelmatch (ISC) counts the pixels that differ (lib/findloop.md).
- [x] **AS-37** The Assets tab as an asset browser (Kiva, 2026-12-19: "Assets just generally needs a way to browse the
  assets using an asset browser... Tab needs updating"; mock-up https://claude.ai/artifact/5xcYFcs9XK9MWVszpzke9f;
  Kiva's picks: tiles first, what needs doing in a band on top, a This script / Every script switch in the tab).
  No new library: the parts are Reuse a file's.
  - [x] **AS-37a** The tiles moved out of Reuse a file into one shared part (screens/FileTile.svelte,
    lib/tilepics.svelte.ts), nothing visible changed.
  - [x] **AS-37b** The Assets tab draws them (screens/Assets.svelte, AssetNeeds.svelte): tiles first or a list
    (remembered), what needs doing in a band on top with a "Needs doing" chip, row numbers on each tile, arrow keys,
    Add / Find it…, Order, Rename and "Not used in any row" kept. A row's words show under a file in the list only.
  - [x] **AS-37c** This script / Every script in the tab (Kiva's pick: a switch in the tab): Every script draws the
    script list's Files browser in the page (screens/SharedFiles.svelte, `inline`), this script's files first; it
    starts on This script each time.

- [x] **AS-16** The asset browser up to modern editors (Kiva, 2026-12-13: "make sure it has all the features someone
  would expect from a modern editor"). Mock-up https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S; Kiva's picks: all
  four steps, one PR each; no tile sizes (Grid / List only); no Sort menu, List's headings sort; no details pane, the
  details are List's columns and Space opens a file big in our own previews (not GLightbox); Find forgives typos
  (uFuzzy). Libraries: uFuzzy, TanStack Table, wavesurfer.js, Tabster (for the arrow keys), bits-ui (in). Not taken: SVAR File
  Manager (a folder-tree explorer with its own look), PhotoSwipe (no release since 2024), exifr (none since 2022).
  - [x] **AS-16a** Kind chips (All, Pictures, Videos, Sound, Documents, Links, Not in any row; one with none left out)
    and Find over a file's name and its rows' words, typos forgiven (lib/browse.ts, uFuzzy 1.0.19), in Reuse a file
    and the Assets tab. Recorded takes are never listed (they are in `voice/`; Kiva: "sounds should only be the
    manually uploaded ones"). Also: browse-only Files no longer says "Shift+click ticks a run".
  - [x] **AS-16b** Space or Look opens a file big in our own previews (screens/LookBig.svelte: the photo itself, a
    video or sound in the one player, a PDF's page 1, a text's first lines), ← → go through the files, Enter ticks, Esc
    closes only the look; arrow keys move across the tiles by Tabster's Mover (lib/tabgrid.ts; roving-tabindex was
    checked and left: a fixed column count, an unreachable last row, a debug log in its published file); Ctrl+A ticks
    every file shown.
  - [x] **AS-16c** Grid / List in Reuse a file; List (screens/FileList.svelte, TanStack Table) shows kind, length,
    pixels, file size and the rows, read from each file's start only (lib/fileinfo.ts: image-size for pictures,
    Mediabunny for video and sound); its headings sort on a click and reverse on a second. Right-click a file: Look,
    Tick, Open. Rename in the Assets tab (Kiva's card, Claude's pick: there only), F2 or right-click, every row
    rewritten, one Undo (AS-10's `renameAsset`).
  - [x] **AS-16d** Sound tiles: a waveform, hover to hear and scrub (screens/SoundWave.svelte: wavesurfer.js 8.1.2,
    BSD-3, and its Hover plugin, playing through MediaPlayer; its one `<style>` allowed by hash in the policy).
  - [x] **AS-17** Clearer controls (Kiva, 2026-12-13: "I don't like the 'Look' button for assets, I feel like the
    controls need to be more intuitive"; mock-up https://claude.ai/artifact/UeyNW1pL1jxPbmq8Pax9go). Kiva's picks: B,
    a click picks and a double-click shows it big (a double-click added one file before); the Assets tab and Files
    show a file big on a click (a new browser tab before); Lucide icons with tooltips (`@lucide/svelte` 1.91.0, ISC;
    tooltips by Bits UI, already in: screens/IconButton.svelte) for See it big (the word "Look" before), Grid / List
    and the big view's arrows, × and open in a new tab; and "view should just view": the big view has no Tick or Add.
    Not taken: Tabler and Phosphor icons (as good, Lucide is the most used), our own drawn icons (more of our code).
  - [x] **AS-18** Quick-add missing assets (Kiva, 2026-12-14: "assets still to find or fill should have a quick add
    feature to add them in"; mock-up https://claude.ai/artifact/6y7zEg1CAirZTadsYYsNfK). Kiva's picks: A, an Add button
    on each note still to find in the Assets tab (Choose a file…, Reuse a file…, Paste a link; or drop a file on the
    note), filling every row that has the note, one Undo; the file named after the note; missing files too (Find it…
    copies a file in under the missing name, so no row changes). screens/QuickAdd.svelte, screens/AddMenu.svelte
    (Bits UI's menu), lib/fill.ts. No new library: Uppy, FilePond and browser-fs-access are made for uploading to a
    server. Not taken: B, a "Fill one by one" window; Add on the note's chip in Write.
  - [x] **AS-19** Done 2026-12-16 (Kiva, 2026-12-14: "I adore the add dropdown style, we should use it more
    elsewhere"; the user's pick A, mock-up https://claude.ai/artifact/4LoL1jYoAZxX3Bzy4zKDSd): a row's + Add in Write
    is the Add dropdown (AddMenu): Choose a file…, Reuse a file…, Paste a link, Describe what to find. The last two
    open one small box in the cell; nothing else unfolds. It shows on the row's hover, as + Add did; drop and Ctrl+V
    work as before. A helper since 2026-12-17 (Kiva: "Maybe as a helper??"): `row-add` in Settings › Help and
    helpers, off = the plain grey + Add with its form. Pick B (the same button for + Add row / + Add section under the script) is left for later.
  - [x] **AS-20** Speed a clip to a length, or fit it to its row (Kiva, 2026-12-14: "duration selection for speed up,
    maybe even allowing locking the duration to the auto extracted based off audio or the read time"; mock-up
    https://claude.ai/artifact/MtjGmuR7Cf2UpNauZnebYQ). Kiva's picks: B, Speed / Length / Fit the row in the Edit
    window; fitting slows a short clip down too; past 4× it plays at 4× and the row's clip choice covers the rest.
    Built so: Length works out a plain speed from the seconds typed; Fit the row writes `fit row` and plays the cut
    in its row's voice-over, else read time, or its turn in a sequence or collage, worked out wherever it plays (tile,
    timeline, preview, video export, Resolve / Premiere's Time Remap) so it follows a new take or new words; Review's
    tiles too. A row with no take and no dialogue fits to its placeholder length, as the timeline lays it out. No
    library: one division. Not taken: A
    (a length typed once only), C (a length box with a lock).
  - [x] **AS-24** Uncap a clip's speed (Kiva, 2026-12-14: "Uncap the speed please"; was 0.25× to 4×, AS-20's "past
    4× stays 4×" pick changed by it). Guards only: 0.05× to 1000× (never 0 or less), on the slider's typed value,
    Length and Fit the row. Past what a browser element plays (1/16× to 16×) the timeline's preview, Preview and the
    Edit window step the paused video by seeks on their clock (on time, choppier). The MP4 export decodes the frames
    it needs at any speed; its sound is stretched (WSOLA) at any rate; Resolve / Premiere get the Time Remap speed
    (their box takes up to 100000%). The script's playback speed stays 0.25× to 4×. No library: guards and a branch.
  Ideas left out (unranked): tags / bins / favourites / a Recent group; dragging a tile straight onto a row (the window
  covers the page); dropping files into the browser without a row; a "same file in 3 scripts" badge.
  - [x] **AS-22** An inset track of clips (Kiva, 2026-12-14: "I need a feature to inset essentially another timeline
    worth of clips"; mock-up https://claude.ai/artifact/3HsmZJ5VJM88NjRZhgXMPT). Kiva's picks: A, its own track (not B,
    an inset per row, nor C, another script as the inset); four corners and S / M / L now, free drag later; sound off.
    Built so: a lane "Inset" under the voice-over; each clip starts where it is put and runs its own length across
    rows; drag to move (it goes to the row under it, its Files line with it), drag its end to trim, ← → and Delete;
    + Add puts a picture or clip at the playhead. Kept on the row where it starts: its file a Files line marked for the
    timeline (its cut, speed, crop there as any clip's) and `inset <path> from 1.5 s for 6 s top left small` in the
    Timeline line. It plays muted in a box over the timeline's preview, in the MP4, and on a track of its own above
    the others in the Resolve / Premiere zip (`insetBox`, lib/collage.ts). No library: the preview's own player, the
    export's own drawing and the XML's stacked tracks already did each part.
    - [x] **AS-22b** Reuse a file for an inset (Kiva, 2026-12-14: "The inset needs to be able to reuse from the asset
      browser"): the inset track's Add is the Add dropdown, Choose a file… or Reuse a file… (one file).
    - [x] **AS-22c** Inset quick fixes before the rework (Kiva, 2026-12-14, mock-up
      https://claude.ai/artifact/BHy2yHa9knCqD262s3chsj): snapping to row starts, run-on ends, the playhead and other
      insets (Alt drags freely); a delay box; an inset waits for a clip running on under its row (`over run-on` when
      unticked); Edit… on the inset panel.
  - [x] **AS-23** Drag and resize the inset box freely on the preview (Kiva's pick 2026-12-14: "corners now, free drag
    later"). Done by AS-30d (clips on top dragged and sized on the big preview). Inset sound, a second inset track
    and other box looks (round, shadow) are not asked for.
  - [x] **AS-25** Several inset clips at once, each in its own place, and a place set by hand (Kiva, 2026-12-16: a
    main clip with little clips on top "depending on the inset place", "common patterns but also custom placement").
    Clips in different places show together (the preview, the MP4, Resolve / Premiere: a track for each place); of
    two in one place the later shows, so clips one after another in a place are a sequence cut at a time. The inset's
    panel has the frame in small: drag the box anywhere, its corner to size it (`at 12% 8% size 30%`); the corners
    and S / M / L stay the common places. Dragging on the preview itself is still AS-23.
  - [x] **AS-26** The inset clips on the timeline, built way A, "little clips stacked on the main clip" (Kiva's ask
    and drawing, 2026-12-16: "a main clip and then lil clips that can lie on top depending on the inset place … if
    you hover over it [it] expands upwards so you can select and drag and edit"; one of three ways built that night
    for Kiva to pick). The separate inset lane is gone: each clip is a thin strip on the Pictures track's tiles, along
    the top for a place high in the picture, along the bottom for one low, places in a band stepped apart. Pointing at
    a strip (or focusing it, picking it, a tap on a touch screen) opens the stack upward: a line for each place, named
    ("Top left · small", "Placed by hand"), where a clip is picked, dragged, trimmed and keyed as on the old lane; it
    closes a quarter second after the pointer leaves with nothing picked. Add stays on a slim Inset line under the
    voice-over and in the open stack's corner.
  - [x] **AS-27** One switch for running on, for any place (unification step 1, Kiva's go 2026-12-16; plan in the
    morning's decisions, "a row's picture is a set of places … any place can run under the next rows"). A clip on top
    that lasts past its row's end gets the row clip's choice, in the same words and the same buttons (`RunOn.svelte`):
    "Run on under the next row" (its default, as since AS-22) or "Stop at the row’s end" (` stops` on its `inset`
    part: cut at the row's end in the preview, the MP4 and Resolve / Premiere alike).
  - [x] **AS-28** Cuts at a time for a row's own sequence (unification step 2, Kiva's go 2026-12-16; Kiva 2026-12-14:
    "sequence via a duration marker as well as words"): under Cut on a word, Cut at a time is a bar of the row's
    pictures with a line where each starts; drag a line (or ← →) to cut there at a time, Delete takes it off. Written
    among the words, `cuts at "water" 4.5 s`; a time cut needs no take or word timings.
  - [x] **AS-29** Handier stacked insets (Kiva 2026-12-16: "any quality of life changes we could make?"; mock-up
    https://claude.ai/artifact/RsbhotP5jsD5AiF1YcTJVd; Kiva's picks and go 15:36Z). Two steps:
    - [x] **AS-29a** Editing the stack: opens on a click only (a hover shows its name, place and length); Esc, a press
      outside or × Close closes it; Pin keeps it open, remembered on this computer; the playhead runs up through it;
      pointing at a clip outlines its box on the preview (dashed when not on show then); closed, a "Now" badge by the
      playhead picks a clip on show; a file dragged in from the computer lands on the line under the pointer; a clip
      dragged along its line or onto another (its place changes), lifted with a dashed landing box; both ends trim;
      no two clips overlap in one line (a moved one slides to the nearest gap, a trimmed end stops at the next clip).
    - [x] **AS-29b** Lines as layers: the top line in front in the picture (preview, MP4, XML), kept in the front
      matter (`layers: [...]`, front first); a line picked up and dragged up or down (the others slide, its clips go
      with it), or chosen and moved with ↑ ↓ in the header (a picked clip's line too, and its right-click menu);
      "+ Line placed by hand" adds an empty line on top, its box dragged on the preview (a place set by hand moves
      there with all its clips); an empty line can be taken off. (The "+ Line placed by hand" button went on Kiva's
      ask, 2026-12-17.)
    - [x] **AS-29d** The open lines' names stay at the timeline's left edge as it scrolls, a small tag in front of
      the clips that a press goes through (Kiva 2026-12-17, pick B; mock-up
      https://claude.ai/artifact/9S7uBpWW2EM9jVtj6xf1VE); the header's Add and Close stay in view too.
    - [x] **AS-29c** The Now badge moved up onto the ruler, just right of the playhead's red dot, so it is easier to
      see (Kiva 2026-12-16, same-size chips; mock-up https://claude.ai/artifact/Fq7kDD8Xn9xnSBy38rvb2i).
  - [x] **AS-30** Clip unification steps 3 to 7 (Kiva's go 2026-12-16 16:40Z, "Do B and go"; mock-up
    https://claude.ai/artifact/GTU9yViQ2HuSj6VVpgZ1GY; spec /mnt/project-files/unify-3-7/handoff.md). Five steps:
    - [x] **AS-30a** (step 3) A collage's places from ready-made layouts (two places: eight; three: five; the app's own
      first, wide or upright) or set by hand from the panel (Where: a spot card of the places, numbered and coloured,
      a click on another swaps; H and V; Size: S M L Full with a marker, or a number); + Save layout keeps one for
      everyone in the folder (`.studio/layouts/`), × or right-click deletes it, Undo brings it back. Written
      `collage big and small`, `a.mp4 at 0% 25% size 50%`; a collage without them is drawn as before. Panel
      arrangement B (Where | Size | Arrange). Not decided yet: layouts for four places or more; renaming a saved one.
    - [x] **AS-30b** (step 5) One snapping rule on the timeline (lib/snaps.ts): a row's length, a cut at a time and a
      clip on top snap to rows' edges, the playhead, cut markers and clips' ends within 8 px (never spoken words);
      Alt is exact; a dashed blue guide shows the point.
    - [x] **AS-30c** (step 4) Speed | Length | Fit its turn for clips on top: Speed from a list (a picture has none),
      Length typed (`for`; a video sped to fit), Fit its turn (`(edit: fit turn)`: until the next clip in its place
      starts, else its row's end), with a short note of what each does. Changed in AS-30d (Kiva 18:42Z, "choose for
      me based on other video editor behavior"): Fit its turn fills the gap to the next clip in its place like an
      editor's fit to fill, across rows while the clip runs on (the default), to its row's end when none follows;
      with "Stops at the row's end" it ends there at most. A use with its own length keeps it.
    - [x] **AS-30d** (step 7, AS-23) Clips on top and collage places dragged and sized on the big preview
      (PreviewBoxes.svelte): a click picks (its panel opens) and shows four corner handles (sizing from the opposite
      corner) and a middle dot (sizing around the middle); a click on the picture away lets go; box snapping to
      ¼ ⅓ ½ ⅔ ¾ full, the edges, the 4% margin, thirds, the middle and other boxes, with a yellow line, Alt exact
      (lib/boxsnap.ts). A collage place shows "1 · name" in its colour and lights in the panel. The clip-on-top panel
      in arrangement B: Where (nine spots or Custom, H, V) | Size (S M L Full, marker, number) | Timing; the small
      frame retired. Old words (`top left small`) are kept wherever a box is exactly one of them. Not built: the
      keyboard on the preview's boxes (the panel's numbers do it), handles in the small docked preview are tiny.
    - [x] **AS-30e** (step 6) The format word `place`; only rows changed get the new words (lib/placewords.ts):
      `place fills: a then b at "w"`, `place shares[ at X% Y% size W%]: a then b at 2.5 s`, `place on top[ left small |
      at X% Y% size W%]: a from 1 s for 4 s then b at 6 s`. Old words still read, a row nobody changes keeps them; a
      row changed is written whole in the new words. Each cut stays its own clip with its own time or word (for
      BD-1). Kept in the old words: cuts mixing words and times (`cuts at "w" 4.5 s`), a picture left in `same place`
      that no place lists. Place keys did not change, so `layers:` needs no rename. The inset edits moved to
      lib/insetedit.ts (timeline.ts at its ceiling).
  - [x] **AS-31** Swap a clip between the row's pictures and the clips on top (Kiva 2026-12-16 19:59Z: "easy ways to
    swap stuff between being used as a collage/sequence or inset"; mock-up https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB;
    her picks: Use as and drag, "stays where it was"; Go 20:06Z). Two steps:
    - [x] **AS-31a** Use as (lib/swap.ts, UseAs.svelte, the add dropdown's style): on a clip on top's panel and a row's
      pictures line, and as "Use as: …" on the right-click of a clip on top's strip, a picture in the row panel, a chip
      in the Order line and a box on the big preview. A clip on top becomes its own place in the collage (where it
      showed, set by hand) or joins a place (plays last there); a picture goes on top at its box, from its turn for its
      turn, stopping at the row's end (a picture that filled the frame: top right, small), or the whole place goes as one
      line; a picture leaves a shared place for one of its own (layout for the new count). The other places keep where
      they showed when the count changes. Its Files line is untouched; one Undo step.
    - [x] **AS-31b** One picture line in the row panel (Kiva 21:20Z: the panel's Use as, every picture × every way, was
      "in no way usable"; 21:22Z merge the two picture displays first; mock-up https://claude.ai/artifact/CEYc4XzQaMAtni8PCqsqf4,
      her pick B "grouped by place", Go 22:50Z). PictureLine.svelte replaces the file chips and the order line: places
      as boxes in their colour, chains split, the grey join joins, drag onto a picture reorders, into a box joins, onto
      "Drop here: own place" splits out; + Add. The picked picture's bar: what it is, In the timeline, Use as with only
      its ways, Sequence/Collage, Play from here. Where lost its place tabs and names.
    - [x] **AS-31c** Clips on top as one more box at the end of the line, after a divider (line + layers mark): drag a
      picture or a place's name in, a clip out into a place or own place; a ↳ mark at the start of a wrapped line
      (measured rows, lib/linewrap.ts, no end mark). A clip on top's click opens its own panel (Where, Size, Timing).
      The first try's strip-to-zones drag (branch claude/project-thread-456qog) was left out: the box does the same
      from the row panel, and the strips keep Use as on their right-click.
  - [x] **AS-32** Pick several files and add them as the row already is (Kiva 2026-12-16 19:59Z: "I desperately need file
    selection to allow me to select more than one without selecting a group"; 21:13Z "if there is a sequence it goes in
    the sequence, if only a collage it adds to the collage"; mock-up https://claude.ai/artifact/7fr3czfj1L9c9G4Aqg4ZRL;
    Go with Add as 21:14Z). lib/addas.ts: files added to a row join its sequence, or its collage a place each (an empty
    row or one picture given several: a collage); Reuse a file has "Add as: Sequence / Collage / On top" beside Add,
    starting on what the row is. Clips on top's Add (Choose a file… and Reuse a file…) takes several, at the
    playhead, each in its own small corner (it kept one before).
  - [x] **AS-33** Replace a picture with a newer version (Kiva 2026-12-16 21:58Z: "a replace feature in the edit mode of
    pictures ... to just quickly replace it with a newer version"; mock-up https://claude.ai/artifact/GqsXUoungJY57un2EccUxG;
    picks: a menu with From this computer… / Reuse a file…, turn and crop kept, other rows "give me a choice"; Go
    22:04Z). lib/replace.svelte.ts: the row keeps its place, timing, credit and edit, only the path changes (as a
    rename does); the old file stays; the note has Undo and, when other rows use the old file, "Replace it there too".

### Security (asked by the user, 2026-11-18, issue #267)

- [x] **SE-1** A Content Security Policy (no mock-up: nothing visible). Done 2026-11-18: a `<meta>` policy in the
  built page (GitHub Pages can't send headers): scripts only from this site (plus WebAssembly for the speech
  models), no `eval`, no plugins, no forms sent anywhere, stylesheets only from the app's files, and the page can
  reach only this site and Hugging Face (model downloads). No Referer on links out. Found while doing it: the speech
  models' runtime (ONNX Runtime's code and WebAssembly) was loaded from cdn.jsdelivr.net when a model started; it now
  comes from the app's own files (`lib/models.ts`). Every e2e test now fails if the page breaks the policy.
- [x] **SE-4** Security headers (D1: Cloudflare's free plan in front of GitHub Pages, the user's pick, 2026-11-18). The rule also removes GitHub Pages' `Access-Control-Allow-Origin: *` (ZAP scan, 2026-11-20).
  Done 2026-11-18: the domain's DNS moved from Hostinger to Cloudflare (every record kept; only the app's subdomain
  goes through Cloudflare, the Hostinger site and email are DNS only). One response header rule adds the policy with
  `frame-ancestors 'none'`, HSTS (this subdomain only), nosniff, X-Frame-Options, no-referrer, a Permissions-Policy
  allowing only the microphone, COOP and CORP; http redirects to https; TLS 1.2 at least; Cloudflare's page
  rewriting off. `src/lib/headers.ts` is the list; `.github/workflows/live.yml` checks the live site daily and after
  each deploy, and fails on a different header or a script that isn't the app's. COEP (faster speech models) waits
  for SE-5.
- [x] **SE-9** Integrity hashes on the app's own script and stylesheet (Subresource Integrity), asked by the user
  2026-11-18 after the Observatory dropped from 145 to 140 when Cloudflare's script (which had one) left. Done
  2026-11-18: the build stamps `integrity="sha384-…"` on them (`lib/sri.ts`); a changed file is refused; the daily
  live check fails if one is missing.
- [x] **SE-10** The sealed app (asked by the user 2026-11-18, board 89, "looks good"; first a PWA, then the user picked
  "the url or fully sealed": no installed app, the website stays as it is). Done 2026-11-18: each deploy also builds
  `script-studio-sealed.html` (`lib/sealed.ts`), the whole app in one file (about 36 MB) opened from the computer in
  Chrome or Edge, whose policy names no address (its script and stylesheet by SHA-256 only); GitHub signs a build
  attestation for it. ? › Download sealed (website only) opens a page with what to download and five checks for IT
  (Get-FileHash, `gh attestation verify`, CSP Evaluator, DevTools Network / Process Monitor / Wireshark, VirusTotal).
  In the file: links are copied, not opened; Feedback is Copy only; the example is kept in IndexedDB (no private storage for a file; added 2026-11-19, the
  user's pick: inside the browser, never a folder on the computer; PDF previews there run pdf.js as a blob: worker); the ?
  says "sealed". The daily live check fails if the file doesn't match its fingerprint or its policy names a site.
- [x] **SE-5** Speech models served from the app (D2, agreed; the sealed file's second download, the user's pick,
  board 89). Done 2026-11-19: `src/lib/models.lock.json` pins Moonshine and Whisper (revision and each file's SHA-256,
  printed by the "Pin the speech models" workflow); each deploy downloads them, checks every file, puts them in
  `models/<revision>/` beside the site and in `speech-models.zip`, a release asset (over Pages' 100 MB a file), with a
  build attestation. The policy no longer allows Hugging Face. Whisper uses q8 on WebGPU too (its q4 is 124 MB). The
  sealed app: Settings › Speech models takes the zip, checks it and keeps it (IndexedDB); Download sealed offers "The
  app and the speech models" with the zip's fingerprint. The live check fails if the models aren't served as pinned.
- [x] **SE-11** The speech models offered on the sealed app's first open (issue #327, board 92 agreed by the user). Done
  2026-11-19: a card under the top bar of Open your scripts folder (and the list), "Add the speech models?" with
  Import the models file… and Not now, shown once on that computer (kept in IndexedDB) and only when no models are
  kept. Its note says Settings › Speech models has them later. `screens/ModelsOffer.svelte`.
- [x] **SE-2** Supply chain checks (no mock-up: nothing visible). Done 2026-11-20: every Action pinned to a commit
  hash (version as a comment, checkouts keep no token, each workflow names its permissions; a unit test holds it);
  `.github/dependabot.yml` (npm and Actions, monthly, grouped, a week's cooldown); CodeQL (GitHub's Default setup, the app's
  code and the workflows) and OpenSSF Scorecard (`scorecard.yml`); `npm audit --omit=dev` in Tests. To pass it:
  KaTeX 0.19.1, and sharp (Node only, pulled in by transformers.js, never shipped) overridden to 0.35.5. Dependabot
  alerts and security updates, secret scanning and push protection are repo settings (docs/security.md).
- [x] **SE-3** Untrusted script files (no mock-up: nothing visible). Done 2026-11-20: `tests/unit/untrusted.test.ts`
  and `tests/e2e/untrusted.spec.ts` put scripts, `javascript:` links and `onerror` attributes in every part of a
  script folder and look for them in Write, Review, History, Share, Print, the exports and the teleprompter. They
  found three gaps, each stopped only by the policy (SE-1), now fixed: Images & files made `javascript:`/`data:`
  links (only http(s) now); an `.html` or `.svg` from the folder opened as a page at the app's address (now only
  pictures, PDFs, text, video and sound open in a tab, with a fixed type, `lib/openfile.ts`; the rest downloads);
  Copy for Teams left the status and version unescaped.
- [x] **SE-7** Proof of what's running (no mock-up: a file and a docs page, nothing in the app). Done 2026-11-20: each
  deploy writes `sha256sums.txt` (every published file's SHA-256, `scripts/hashes.ts`) and signs it with a build
  attestation beside the sealed file's; the live check downloads every file but the models and compares, and the
  models' lines against their pins. How to check (bash, PowerShell, `gh attestation verify`): docs/security.md. A build
  of main matched all 88 live files byte for byte, so IT can rebuild it too.
- [x] **SE-8** The IT pack (board 93, agreed by the user, with a contents list that stays pinned top left, lights the
  section being read and jumps to it). Done 2026-11-20: ? › For IT on the website and in the sealed file
  (`screens/ForIT.svelte`, its text in `lib/forit.ts`, docs/for-it.md made from it): in short, where the data goes,
  permissions, addresses (also Cloudflare's error-report address), what the browser keeps, five checks, Chrome/Edge
  policies, an ASVS summary, reporting; Print or save as PDF. `SECURITY.md` (private reports, an answer within 5
  working days, fix times), `docs/asvs.md` (all 70 ASVS 5.0 level 1 requirements). A unit test fails when the code
  keeps something in the browser the page doesn't list, or docs/for-it.md drifts.
- [x] **SE-6**: offline app, replaced by SE-10 (built).
- [x] **SE-13** Update the sealed app from inside it (asked by the user 2026-12-02; mock-up
  https://claude.ai/artifact/DdbuihZ2Lu6e6gPSFAhGzm, the four recommendations agreed). Done 2026-12-02: ? › Update…
  (sealed only) opens a window: Copy the Download sealed page's link (a link to the .html would open it as a page);
  drop the downloaded file in or Choose… it, and the app checks it's the sealed app (`<meta name="sealed-build">`,
  written by the build) and says whether it's newer, the same or older (older allowed, with a warning), with its
  fingerprint; Put it in place of this one writes it over the app's own file (Chrome's Save window the first time,
  checked to be this tab's file and build; remembered after, so one Allow) and reloads. A card then says which
  version is open and offers to remove the downloaded copy. The page can't tell it's out of date (no network), close
  its own tab, or keep properties stored on the file itself; shortcuts, pins and icons keep working as the path stays.
  `lib/selfupdate.ts`, `screens/SealedUpdate.svelte`, `screens/SealedUpdated.svelte`.
  Then (the user, 2026-12-02, after the new download landed on top of the app): Update's link opens Download sealed
  as `#update-sealed`, whose download is named with its version (script-studio-sealed-2026-12-02-pr383.html); a first
  install keeps script-studio-sealed.html.
### Core rebuild (asked by the user, 2026-12-08: "the system is getting bogged down and slow with larger files, and with each new addition I get the impression we are building up tech debt")

- [x] **CR-0** Measure first (2026-12-08). A made-up 300-row script with a take on every row, camera-size photos and
  25 videos, in test Chromium: a key press takes 6 ms in a 20-row script and 83 ms in the 300-row one (almost all the
  app's own sums, not drawing); with the processor slowed 4×, typing falls seconds behind. Scrolling is fine at full
  speed. Opening copies every video into memory (130 MB to 600 MB) and spends 30 s of processor time on small picture
  copies. The video export's memory is flat. Scripts and results: perf/stage-0/ in the project files.
- [x] **CR-1** One definition of the format. Part 1 (built 2026-12-08): a row's fields are one list
  (`src/lib/fields.ts`) that reading, writing, change files, merging, Ctrl+Z and History's comparison loop over. A
  field missing from a file reads as empty; lines under a label this copy doesn't know (a newer copy's field, after
  Files) are kept byte for byte in the row's `more` and merged as "Other lines"; a new field is one entry at the end
  of the list (tests/unit/fields.test.ts makes a newer copy with two more). Checked against the code before it on
  20,000 made-up scripts: the same reading, the same bytes written, the same change files and merges. Part 2 (built
  2026-12-08): one reader and writer for a Files line (`src/lib/fileline.ts`): its options (edit, credit,
  "(timeline)") are one list, a new one is one entry, and an option from a newer copy is read past and kept.
- [x] **CR-3** Typing stays fast (2026-12-08): each row keeps its own small results (`src/lib/rowmemo.ts`: its length
  and when each word is said, its part of the timeline, its word counts, its citations) and whole-script figures are
  added up from them; the page's text for an undo step is written without first copying the whole script. On the
  made-up 300-row script (test Chromium): a key press to the screen 83 ms before, 41 ms after; the app's own work per
  key 51 ms before, 12 ms after. What is left is the browser drawing 64,600 elements, CR-4's job, so one frame
  (16 ms) is not reached by this stage alone. Found already done: the safety copy of unsaved typing is written
  after a second's pause. Not done: the timeline is still laid out while folded (its bar shows the length), now 1 ms.
- [x] **CR-4** Draw only what is near the screen (2026-12-08): a Write row more than 1,500 px from the window is marked
  far (`src/lib/far.ts`) and skipped when the page is drawn (`content-visibility: auto`, keeping its last height); it
  stays in the page, so Find, jumps and the tests reach it. A tab's place is kept by the row being read
  (`lib/tabplace.ts`), and a jump to a row checks it landed (`lib/reveal.ts`), since a far row's height is a guess
  (180 px, then remembered once drawn). The timeline's row maps are kept while typing. 300 made-up rows, test Chromium: a key press to
  the screen 41 ms after CR-3, 20 ms now (31 ms with the timeline open, 90 ms at the start); scrolling holds 17 ms frames.
- [x] **CR-2** The row as shown: one helper hands screens and exports text already cleaned and safe, files with their
  edits and small copies; a test fails if new code reaches past it.
  - [x] Part 1 (2026-12-09): `lib/shown.ts` (`shown(row)`: text without citations, plain or with formatting, Files
    lines read once with their edits), kept with the row. The exports, captions, Assets' lines, read time, the
    timeline, voice and the teleprompter go through it; `shown.test.ts` fails a new file that cleans row text or
    reads Files lines itself.
  - [x] Part 2 (2026-12-09): Print, the timeline's preview, comments' Files quotes and a new script's copied files
    go through it too. What is left reading Files lines itself changes them (FilesCell, Assets' finders, the collage
    order, edited copies) or searches their raw text (Find), so a third part wasn't needed. Small picture copies
    stay with `makePreview(thumbKey(…))` (PF-21), already one helper.
- [x] **CR-10** Only the rows near the screen are in the page (the user, 2026-12-09, after the slowed-laptop run: "Build
  the full version"): after CR-2, Write keeps only the rows near the window in the page, with spacers for the rest;
  Find, jumps, the tour and the tests reach far rows through the script, not the page. Built 2026-12-09
  (`lib/rowwindow.svelte.ts`): in a script over 80 rows a far row is an empty box of its last height, keeping its
  `data-row`; `draw(id)` draws one before code needs its fields (Find, Assets' jumps, Ctrl+Z, flag steps); `reveal`
  draws the row it brings. A row with the cursor or an open window stays drawn. Replaces CR-4's `lib/far.ts`.
- [x] **CR-10b** Speed-aware drawing (the user, 2026-12-09: "make the load be speed dependent… predicts where it is
  going and where it needs to prune and how quickly"): rows coming near are drawn only while the page is slow, those
  ahead of the scroll first, a few ms a frame; rows behind stay drawn a moment. Slowed 4×, 300 rows: scroll frames 83
  to 17 ms median (P95 133 to 33), frames over 50 ms 255 to 1.
- [x] **CR-5** Videos and pictures on demand (shrunk after CR-0, the user: "Def gotta fix this"): the video cache
  copies only what the timeline is about to need; small picture copies never hold up typing. The export is left alone.
  Built (2026-12-09): `want` in lib/videokeep.svelte.ts copies the video at the playhead and the next two, and none
  while the timeline is folded (before: every video on opening); `warmThumbs` waits for a second without a key, press
  or wheel before each picture (`lib/quiet.ts`). No library: both are a few lines on the browser's own calls. One
  visible change: "Loading videos … n of m" counts the videos being fetched now, not the script's. Not seen for real:
  the VPN (docs/known-gaps.md).
- [x] **CR-6** Split the Editor: its side jobs into their own files. Built (2026-12-09): the script's sound (takes,
  the player, the top bar's length, Space and Esc, "Back to row N") is `lib/playing.svelte.ts`, its comments and flags
  `lib/notes.svelte.ts`, its tab counts `lib/tabnew.svelte.ts`; Editor.svelte went from 819 lines to 667. Nothing
  visible changes. No library: the code only moved. Left for the script session (next): opening, the 5 s check, the
  "is editing" file and being away.
- [x] **CR-7** Sensors in the code (the user, 2026-12-08: "add sensors to functions/actions… turn them on for
  debugging… multivariate path analysis to plan optimizations based on the finished product"). `lib/sense.ts`: a
  timer around reading, writing, changes, merging, the timeline's layout, saving, file writes, picture copies and the
  screens' whole-script values. Off unless turned on in the console (`sensors.on()`); then each reading holds its
  path, its time, its own time, what the person did just before, and the conditions (blocks, tab, timeline open),
  as a summary or a table (`sensors.csv()`). Names and numbers only, never the script's words. Each later stage adds
  sensors to what it builds. Settings > Speed sensors (the user: "Yes") is the switch for the team's computers, with Download (a .csv) and Clear.
  The switch lasts for that page only, off again after a reload (the user, 2026-12-09: "should only happen once… not
  save between sessions").
- [x] **CR-11** Leftover dead code pruned, and kept out (the user, 2026-12-09: "have we pruned the old code?", then
  "yes" to the plan). A knip scan after the rebuild found no dead files; it took out five functions only tests used
  (`withoutEdit`, which `withEdit(line, null)` already does; `ancestor`, which no merge used; `headingsOf`; `wordsOf`
  and `pageHtml` became small helpers in their tests), dropped `export` from 32 things used only in their own file,
  and listed onnxruntime-web (used by the sealed build) at transformers' exact version. Tests now runs `npm run knip`
  (knip.jsonc), so a PR that brings in dead code fails. No behaviour changed.
- [x] **AP-76** Settings in sections (asked by the user, 2026-12-09: "Settings is getting big, add a plan to make it
  into sections instead of one long list"). Today it is one scrolling window with nine headings (Screen, Voice-over,
  Read time, Timeline, This computer, Speed sensors, Citations, Keyboard shortcuts, and Speech models in the sealed
  file). Mock-up, agreed by the user's picks (2026-12-09): https://claude.ai/artifact/JFA8WLMmJfWnbL3DpMeRV3. A wider
  window with the sections as a list down the left (above, on a narrow window). Five sections, the small ones merged,
  each old heading kept as a small heading inside: General (Screen, Read time) · Voice-over (the microphone and
  clean-up, Speech models in the sealed file) · Citations (marked "team") · Keyboard shortcuts · This computer (the
  folder, Timeline's videos kept in memory, Speed sensors). Scrolling, the user's pick of three: one long page, the
  list lights up the section in view and a click glides to it; it opens at the top, as today. Each section becomes
  its own file, so Settings.svelte is only the list. Nothing about any setting changes. Built 2026-12-09, alongside
  the core rebuild at the user's word ("Now, alongside the rebuild"), as drawn: `GeneralSettings`, `VoiceSettings`,
  `ComputerSettings` beside `CiteSettings` and `Shortcuts`; the window keeps one height and its page scrolls inside;
  the foot says "For the whole team, kept in the wiki." while Citations is in view.
- [x] **CR-8** One of each thing (the plan's stage 7; the user, 2026-12-08: "if a type of element in style or function
  exists more than once then it should get a shared class/system/function"). Parts, each its own PR, in order: one
  media player; one window; shared styles (near-copies evened out, before/after shots of every screen, these PRs held
  for the user's review); small helpers (time, escaping, percent, outside clicks, dragging, nudging); one file
  handler with one cache; one interaction system (each object or view declares its hover, double-click, right-click,
  scroll, zoom, drag and keys; today's gestures only, plus a table of objects against gestures for the user to tick
  new ones later); one script session; one `.studio/` record store; one clock for background checks; one keyboard
  registry; one export pipeline; one undo; one settings list; one way to tell the user things; shared test helpers.
  Order agreed: CR-0, 1, 3, 4, 2, 8, 5, 6. Models: Opus, Fable for the player, file handler, script session and CR-5.
  Narrowed (the user, 2026-12-09, from the industry-practice review): CR-8 itself is players, windows (built on the
  native `<dialog>`), styles, small helpers and the file reader. Undo, the script session and the `.studio/` record
  store each get their own five-line plan, agreed by the user before building. Agreed 2026-12-09: the script session
  (one object for an open script's life, its six timers as one clock; built after CR-6) and the record store (one
  write-once store under `.studio/`, each folder a short spec, files byte for byte as today). Undo: Ctrl+Z already
  undoes everything in Write; the plan joins the toast's fallback and the People window's own undo into its list
  (comment cards keep theirs), nothing visible; agreed.
  Script session built (2026-12-09): `lib/session.svelte.ts` makes the saver, opens the script, runs every background
  look on one clock (the 5 s check, the 30 s alone pace, takes every 30 s, the "is editing" file every 60 s; one
  `EVERY` table), knows away, and closes. Editor.svelte has no timer and is 594 lines (819 before CR-6). Nothing
  visible or on disk changes. No library: a clock that counts in ticks is a dozen lines.
  Finish (2026-12-09): the rules learnt from earlier steps moved out of `.claude/CLAUDE.md` into six files in
  `.claude/rules/`, each loaded only when a matching file is worked on (tests, the script's format, screens, the
  folder, media, security and the build); five rules a look at the files can hold are now tests
  (`tests/unit/rules.test.ts`: a note beside every code file, no browser dialogs, no AudioWorklet, workers made the
  one way, no allow-same-origin). The rebuild is complete.
  Risk: each part touches many screens and is caught only by CI's screenshot tests and the user's review; long PRs
  collide with feature threads working in the same files.
  - [x] Part 1, one media player (2026-12-09): `screens/MediaPlayer.svelte` plays every video and sound a screen
    plays from a file (the file preview, an edited clip, the timeline's preview, Export's video, voice-over and
    subtitles); `lib/media.ts` holds the length and speed helpers that three files each had. Left out, with the reason
    in MediaPlayer.md: the Edit window's stage and a take's sound. One small change: the subtitles' video now takes
    its turn to sound like every other player. `oneplayer.test.ts` fails a screen that draws its own `<video>`.
  - [x] Part 2, one window (2026-12-09): `screens/Window.svelte`, on the browser's `<dialog>`, draws Settings, People,
    Credits, Reuse a file, the wiki window, the sealed app's update and Edit clip: the backdrop, title bar, ×, Esc and
    press outside, once. Opened with `open`, not as a modal: a modal would sit above Feedback and lock it out while a
    window is open (Window.md). `onewindow.test.ts` fails a screen that draws its own. Feedback now calls the dimmed
    page around a window "dialog" (was "presentation").
  - [x] Part 3, shared styles (2026-12-09, agreed by the user from before/after pictures): the dark button, the small button and every
    window's title written once (`app.css`, `Window.svelte`), and the grey line under a setting once for every Settings
    section. Evened out: Send back's dark button and the sealed update's small buttons get the same padding as the
    rest; the sealed update's and Edit clip's titles the size of the other windows'; Credits' Contact details (marked
    small but drawn full size) now small; Keyboard shortcuts' note 4 px closer. Every other screen unchanged pixel for
    pixel (the screen pictures). Left as they are, on purpose: `.hint`, `.error` and `.empty` elsewhere, whose look
    differs by place (page against window).
  - [x] Part 4, small helpers (2026-12-09): `lib/time.ts` (`clock`, `stamp`, `two`, `hex`), `lib/escape.ts`
    (`escapeHtml`, five copies before) and `lib/outside.ts` (closing a menu on a press outside, five copies). No library:
    each is a few lines, smaller than any package for it. Left as they are: dragging and arrow-key nudging (each place
    moves something different, so a shared helper would be a switch of cases) and percent (one expression).
  - [x] Part 5, one file reader (2026-12-09): `lib/read.ts` (`readFile`, `readText`, `fileOf`): every read of a file
    from a folder (over 30 places in 21 files before) passes through it, counted as `sensors.filesRead()`; a guard test
    holds it. No library: the browser's own File System Access calls are the machinery, and this is a door in front of
    them. On purpose it keeps nothing: a kept handle does not follow a file that was replaced (the example's folder),
    and a shared read could hand a reader what was there before a write. The kept media (thumbnails, videos, versions)
    stay where they are until stage 5 and the record store.
  - [x] Undo tidy (2026-12-09, agreed plan): one `undo` (lib/undo.svelte.ts) for the script's toast and the People
    window, its words and button in `screens/UndoMessage.svelte`, and the toast's deletes take back their own Ctrl+Z
    step: no copy of the blocks is kept (Write, Find and the timeline made one for every delete, paste and Replace
    all). When other steps came after it, Undo takes that one step back where it is (`Steps.takeBack`), so later
    changes stay; before, it put back the copy and lost them. Comment cards keep their own Undo. No library: this is
    the app's own list of steps.
  - [x] Record store (2026-12-09, agreed plan): `lib/records.ts`, one `shelf` per `.studio/` folder (versions,
    chapters, comments, changes, editing, notes, summary, people, news) that finds the folder, lists finished files,
    reads (null while half-written), reads eight at a time, writes and removes. Each module keeps its own names and
    which record counts. Files on disk are byte for byte as before: `studiofolder.test.ts` writes every kind with a
    fixed clock and compares with a golden folder made by the app before the change. No library: none works on the
    browser's folder handles. Left off on purpose (lib/records.md): News' own listing, the list's fingerprint, comment
    attachments.
  The local-folder feature ("Work locally and sync to the network folder", approved by the user) waits on the file
  reader and the record store: tell its thread once both are merged and checked live.
- [x] **CR-9** Guards for the rebuild (the user, 2026-12-09, from the industry-practice review):
  Risk: CI's speed ceilings come from a runner with no graphics card, so a slowdown that shows only with a card is
  not caught (KP-12).
  - [x] After CR-4: the slowed-laptop run again (processor 4× slower), to decide whether rows skipped by
    `content-visibility` are enough or the page must draw only the rows near the screen. 300 rows: a key press went
    from 7 to 12 s behind to 101 ms (200 ms with the timeline open); work per key 322 to 127 ms; the page still holds
    64,600 elements. Asked the user whether that is enough.
  - [x] A lasting speed-guard test: rows worked out again per key and elements drawn, held to a ceiling
    (`speedguard.spec.ts`, 2026-12-09: 6 row results a key, 2,262 elements, 4,884 with the timeline open; ceilings
    about twice those).
  - [x] Before CR-8: picture-comparison tests of every screen (screenshot diffs), their pictures made on the GitHub
    runner (2026-12-09): `screens.spec.ts`, 16 screens of the example with the clock fixed, pictures in tests/screens/
    (README there: a failing run prints new pictures in its log, to be looked at and committed). Runs only in CI.
  - [x] At the end: area rules from CLAUDE.md move into rule files for their folders; the ones a test can catch
    become tests (done with the rebuild's Finish: `.claude/rules/`, `tests/unit/rules.test.ts`).
  - [x] A fresh-eyes review of risky PRs before they merge (Kiva, 2026-12-11, plan 1 of tonight-more): a PR
    touching playback, saving, the folder, branches or the format gets Claude Code's built-in `/code-review high`,
    run by a fresh agent that sees only the diff and the notes; findings fixed in the PR or answered on it
    (`.claude/CHECKLIST.md` §4, working-style.md). Looked at: anthropics/claude-code-action (an API key as a repo
    secret, billed per run), CodeRabbit and Copilot review (paid, outside the project). Tried on PB-21 (#610) and
    AR-9a (#621): run on the old commits, the skill reviewed everything merged since (hence "on the PR's branch,
    before merge"); the two runs, independently, agreed on real bugs, listed as CR-12.

### After the rebuild: areas still to go through (the user, 2026-12-09: "we need to keep track of these so we can go through them one by one, in order of impact")

- [x] **AR-1** Review on a long script (the user: "I'd do review first and it has to share code with editor otherwise
  it's gonna get overcomplicated"). Review got the row-as-shown helper and the one player but still draws every row;
  Write draws only rows near the screen (CR-10, CR-10b). Review uses Write's row drawing code, not a copy of it.
  Built (2026-12-09): Review draws its rows through `lib/rowwindow` (one row is `ReviewRow.svelte`) and marks quotes
  and drafts through `lib/quotemarks`, widened for suggestions, drafts and Files; its two effects that found every
  quote again on each key and each card picked are gone. No library: the point was the two helpers Write has. Found
  on the way and fixed with the same helper: in Write a far row's quote stayed unmarked until the comments next
  changed. Made-up 300-row script with 221 open cards, test Chromium, before to after (slowed 4× in brackets):
  elements 10,128 to 4,328; switching to Review 0.6 to 0.4 s (3.1 to 1.6 s); scroll frames over 50 ms (126 of 402 to
  4 of 276); a key in the comment box 24 to 16 ms (67 to 51); picking a card 36 to 12 ms (193 to 67). Selecting a
  word is as before (about 110 ms): that is the comment box opening, AR-1b's. Scripts and results: perf/ar-1/.
- [x] **AR-1b** Review's comment cards on a long script (the user, 2026-12-09: "we can't forget about comment cards
  in the long run"): after AR-1 the 221 cards were 3,400 of Review's 4,300 elements.
  Measured first (2026-12-09, perf/ar-1b): a selected word showed in 20 ms, 127 ms slowed 4× (AR-1's 110 ms was a
  slowed figure too, and its clicks sometimes missed the word); about half of it went with the cards hidden.
  Built (the user: "Build it as planned"): in a list of more than 40 cards, Review's list and Write's Comments tab
  draw only the cards near the list's view (`lib/cardwindow`); a far card is an empty box in its slot. The window is
  the rows' own, taken out of `lib/rowwindow` into `lib/nearwindow` for both; no library. A card with a box open,
  a button being written or a reason unfolded stays drawn; a click on a comment's words, Alt+N and Alt+P, the list
  before Approve and History's link draw the card first. `contain: layout paint` on Review's list went in with it and
  came out the same day: the live check showed the picked card's ring cut 3 px short at the right edge, and its
  gain was within the noise. Before to after (slowed 4× in brackets): elements 4,348 to 1,540; a selected word
  20 to 12 ms (about 120 to between 85 and 110, runs differ that much); a key in the comment box 11 to 6 ms (29 to 21); picking a card 15 to 13 ms (66 to
  54); Alt+N 20 to 16 ms (50 to 45). Slowed, the word is short of the 60 ms hoped for: what is left is not the
  cards (AR-1c, AR-1d).
  The page moving down about 500 px after a click in a test (seen before AR-1): in the test folder the comments sit
  under the script (AR-1d), so the box or the card a click asks for is at the bottom of the page and the page goes to
  it. As built for a narrow window, not a fault.
- [x] **AR-1c** A click on a row in Review (found measuring AR-1b, 2026-12-09; not ranked by the user yet): slowed
  4×, a selected word still takes about 105 ms to show and about 50 ms of it stays with the cards hidden and
  nothing growing. The click picks the row for the player (`pickLine`), which the timeline and the video window
  answer (pictures looked up again, layers remade); the rest is the comment box growing open (`in:grow`, 180 ms, the
  user's ask in #214), which lays the column out on each frame. Measure the click alone first.
  Measured (Kiva: "Go, build it", 2026-12-11; perf/ar-1c in the project's files, the made-up 300-row folder, slowed
  4×): a plain click on a row is on screen in about 50 to 65 ms, then a video in the preview was copied whole to the
  graphics card on each of the next 30 frames (about 300 ms of work, blocking the next click). Built: copied on 7 of
  those frames (lib/shotstage.md); the work after a click on a video's row went from about 1.1 s to 0.6 s of
  processor time in the 1.5 s after it. No library: Pixi's own upload, asked less often. The selected word: about
  110 ms with the comment box's grow, about 50 ms without it, 12 ms either way at full speed; whether to keep the
  grow was Kiva's call: kept (2026-12-11). Checked on the live site: the copy test passes there.
- [x] **AR-1d** A suggestion's long reason pushes Review's comments under the script (found measuring AR-1b,
  2026-12-09; seen in the made-up folder only, at 1280 and 1920 wide, not checked by hand; not ranked by the user
  yet): the folded reason (`button.why` in `CommentCard`) is one line that can't shrink, so the column's least width
  becomes the reason's whole length (765 px there) and the column wraps under the script. Visible, so a mock-up or
  before/after shots first. Built 2026-12-10 (the user picked it on the mock-up): the reason stays one line with an
  ellipsis, and its text is `width: 0; flex: 1` so it no longer sets the column's least width; review.spec's #242
  test checks the card stays beside the script at 1280.
- [x] **AR-2** History on a long script or a long History: its record store is shared, the screen (398 lines) has
  never been measured.
  Measured first (2026-12-10, perf/ar-2 in the project files): fast on the big example (0.13 s); on a 300-row script
  with 2,000 versions, opening took 1.5 to 2 s and listing every version took 2 to 4 minutes of frozen page.
  Built (the user's go on the five-line plan): titles, the timeline's labels and comment placement read only the rows
  two versions differ in (lib/rowspan.ts, held to reading whole by `rowspan.test.ts`); titles kept for the visit;
  History's lookups by id use maps and its versions are `$state.raw`. After: every version listed in 2 to 4 s with
  no frame over 120 ms; opening 1.0 s (the rest is listing the folder's 2,000 files).
- [x] **AR-3** One export pipeline: Print, the exports, the voice-over and the video each walk the script their own
  way (all through `shown(row)` since CR-2).
  Measured first (2026-12-09): 8 loops over the script, rows numbered in 9 places. Found and fixed ahead of the rest:
  after Voice-over was opened, every change of format made the .mp3 again (0.6 s of freeze on 300 takes).
  Built (2026-12-09, the user's go on the five-line plan): `lib/exported.ts` is the one walk (rows and numbers, title
  lines, the screenplay's settings, the rows in time); the takes are read and the script laid out in time once per
  visit (`lib/exportsession.svelte.ts`); each format is its own small file in `ExportFrame`, mounted only while it
  shows (Export.svelte 524 lines to 98). Every saved file, page and screen compared with before on a 300-row script.
  - [x] **AR-3a** Voice-over on long scripts (2026-12-09, the user's go on the five-line plan; perf/voice-over in the
    project files). The takes are decoded four at a time and moved once to one worker for the visit
    (lib/voicefile.ts), which makes the .wav and the .mp3; a tick sends only the rows' order. 300 takes, full speed:
    opening 9.2 s to 5.2 s, longest freeze 0.9 s to 0.06 s, a tick's freeze 0.5 s to none (4× slower: 4 s to 0.15 s).
    The saved .wav and .mp3 are the same bytes as before.
  - [x] **AR-3b** A faster .mp3 encoder (the user picked "swap it, in a second PR"): lamejs replaced by
    wasm-media-encoders (LAME 3.100 as WebAssembly, MIT). 300 takes: Save ready 15 to 18 s after a tick instead of
    55 s, the same length, size and quality (compared against the .wav), not the same bytes.
- [x] **AR-4** Edit clip's inside (688 lines, its own stage player, left out of CR-8 on purpose). Measured first
  (2026-12-11, overnight queue; `tests/speedrest/clip.spec.ts` on the big example's 4K clip and reversed raindrop, full
  speed and slowed 4×, test browser): playing in place had no freezes and showed every frame (4K: 117 of 120 in 4 s,
  slowed 4× too), dragging the cut's end 80 steps none, the window opened in 15 to 67 ms. The one slow spot was the
  filmstrip on the 4K clip: its ten stills were drawn by the page at the file's size, 12 freezes of up to 125 ms
  slowed 4×. They are now made in a worker at twice the strip's size (`stillsAt`, lib/frames.md): 2 to 6. So, as
  planned, nothing else changed: the stage keeps its own `<video>` (the shared Pixi stage would buy nothing the
  numbers show) and the file is not split (no reason found).
- [x] **AR-6** One keyboard registry (Space, Esc, Ctrl+S, Ctrl+F, Ctrl+Z are each caught where they are used).
  Built 2026-12-10 (Kiva picked tinykeys, MIT): lib/keys.ts, one window listener per phase; the 21 page-wide
  listeners became layers (`keys.on`) or watchers (`keys.watch`). The newest layer hears a key first and one that
  takes it keeps it from the rest, so Esc closes only the window or menu on top. Write put aside is deaf (`within`).
  `rules.test.ts` fails a key listener of its own.
- [x] **AR-7** One interaction system (each object declares its hover, clicks, drag and keys), with the table of
  objects against gestures from CR-8's first list. Planned from the user's picks (2026-12-10, mock-ups
  https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq and https://claude.ai/artifact/6Y2RReU2NkQMrcwL9pF9i5), built in
  four steps, each its own PR. Libraries picked by the user: Bits UI (menus, the speaker list), dnd-kit for Svelte
  (grip drag, hold to lift).
  - [x] **AR-7a** Settings › Helpers (a seventh section: each helper a tick box and two working pictures, Off and On
    side by side, a double-click on a picture switches to it; lib/helpers.svelte.md), double-click edits a name (a
    branch on History's timeline, a link in Images & files; a click on either still does its job after a 260 ms wait
    for a second click, lib/clicks.md; no library: twenty lines), and the pencils beside those names are the first
    helper, on until switched off. A clip's speed already edited on a double-click. A new helper is tried by the
    user in a working mock-up before it is built (the user's rule, 2026-12-10).
  - [x] **AR-7b** Right-click menus: a row, a file in Images & files, a timeline block and a comment card get our
    menu of their actions and keys, from one list per object (lib/acts.md: each action is the same call as its
    button, and the list says what the thing can do now); Shift+right-click gives the browser's; text boxes keep the
    browser's. One menu for the app (screens/ActMenu.md) on Bits UI 2.24.0 (MIT, pinned; the user's pick), loaded
    after the page is up: about 32 kB zipped in a file of its own, nothing added to the start. Not in a list
    because the app has no call for them yet: "add a row above" and "add a hold after" from the menu.
  - [x] **AR-7c** Moving things: a grip on a row on hover; a hold (a ring fills) lifts a row or a picture, on a Write
    row only outside its text boxes (the user's pick); a file dropped outside the rows comes off its row, with Undo
    (its sign is a red bin, the user's pick 2026-12-11 over a cross or words: mock-up https://claude.ai/artifact/HunziaPcopjYerge6isdoZ); the file grip and
    lit rows are a helper. Built 2026-12-11 on dnd-kit 0.5.3 (screens/Lift.md): `Lift` and `SortBlock` round Write's
    rows, sections and files; the row order changes as it is carried and is saved once, when put down. The library's
    styles are served from src/lift.css because the Content Security Policy refuses the `<style>` tag it would add
    (the policy is unchanged). Left out: the library's keyboard carrying and its "draggable" roles (Alt+↑ / Alt+↓ and
    the menu move a row by keyboard); a grip on sections (a hold lifts one).
  - [x] **AR-7d** The speaker opens as a list and a first letter picks (pick 5C): one list for the app
    (screens/SpeakerList.md) on Bits UI's DropdownMenu, loaded after the page is up as the right-click menu, sharing
    its chunk and styles (src/menu.css); with a row's speaker focused a letter picks without opening it, the same
    letter again goes on to the next with it. A plain wheel zooms the timeline, braked (pick 6C, lib/wheelzoom.md, no
    library: a few lines): one ×2 step round the pointer at most every 330 ms, Shift+wheel scrolls, a wheel already
    scrolling the page carries on until it pauses 400 ms. History's join signs are a helper (pick 9C, `join`, with
    its Off and On pictures, screens/JoinPicture.md): the filled dot grows under the pointer with a hand and the note
    "Drag onto a version to join" beside it, a dashed line follows, the other dots glow; off, only the yellow ring
    follows (the mock-up's Off: the hand and the glow, there before, now come with the helper). A click on a
    timeline block in Review stays as it is (pick 7A). Built 2026-12-11.
  - [x] **AR-7e** (Kiva's go, 2026-12-11) Load dnd-kit lazily: it added about 35 kB zipped to the start. Built: the
    library is its own file (lib/carrylib.ts), fetched on the first pointer move or the first quiet moment; the Svelte
    adapter is gone (`@dnd-kit/dom` directly, its renderer and Sortable set-up kept in Lift and SortBlock). A press
    made before it comes still carries (pressed again for it); a failed fetch (a tab open across a deploy) leaves the
    page working with nothing lifting (Chromium keeps the failure; KP-11a's notice offers the reload). Start bundle 440 → 405 kB zipped.
- [x] **AR-8** One way to tell the user things, and one settings list (mock-up
  https://claude.ai/artifact/7xL2QTH6qezo7HSE8KiRx6; the user's picks and go, 2026-12-12), in two parts.
  - [x] **AR-8a** Messages stay where they happen, in one look (the user's pick, C, over one strip at the bottom and a
    strip with a bell list): `screens/Notice.svelte`, a box with an edge coloured by its kind (problem, note, done),
    used by the 40 screens that wrote a message style of their own (the script's toasts, the windows' red lines, the
    exports' waits, Feedback's done lines). Words and places are unchanged. No library: with messages left in place
    there is nothing for a toast library (svelte-sonner 1.2.3 was the one considered) to place or stack.
    `rules.test.ts` fails a `role="alert"` outside Notice; `notice.spec.ts`. Left as they were: the explainer on
    Published video, the conflict screen's heading, progress lines that are part of a control.
  - [x] **AR-8b** The Settings window lists every remembered choice and has a search box (the user's pick, B): six
    new sections (`screens/ScreenChoices.svelte`: Print, Teleprompter, Review, Side panels, Script list, Assets) show
    the same switches as their own screens under the same keys, so a choice saved by an older copy still reads. A
    screen open behind the window follows at once (`lib/choices.svelte.ts`). Find a setting shows the sections and
    parts that hold the words (a plain match on the page's own words; no library for about 45 settings). The print,
    review and assets choices are now kept in the folder on this computer with the rest (`SETTINGS`).
    `settingslist.spec.ts`, `choices.test.ts`.
  Risk: it touches every message and setting; settings saved by older copies of the app must keep working.
- [x] **ST-1** Settings in an order that makes sense, in groups (asked by the user, 2026-12-13: "Settings page order
  and categories need a rework"; mock-up https://claude.ai/artifact/AwW67WTkt4Udq91RwpvZyM). The user liked grouping
  by where you would look, found "by the stage of the work" too complicated and no groups "throwing away guiding
  info", and asked for a blind test because they know the settings too well: fresh readers saw only the group names
  and said where they would look for 19 errands (the sheets are in the project files, settings-order/blind-test/).
  Built as the winner, H (50 of 57 right first): You and This computer with no name over them; The tabs (Script
  list, Side panels, Review, Assets); Play and record (Voice-over, Speaking speed, Teleprompter, Timeline); Print and
  sources (Print, Citations: nobody looked for it beside You); Help (Help and helpers, Keyboard shortcuts, Big
  example last). General is gone: Hide help text is in Help and helpers, Read time is Speaking speed. This computer
  keeps its folder and Speed sensors; its video memory is Timeline. No library: one list in `screens/Settings.svelte`
  (`GROUPS`). Every setting, saved key and section id is as it was. `settings.spec.ts`, `settingslist.spec.ts`.
- [x] **ST-2** Speed sensors under Help (asked by the user, 2026-12-14: "Could the sensors go under help/debug").
  Speed sensors left This computer for a section of their own in Help, which the user named "Help and debugging":
  Help and helpers, Keyboard shortcuts, Speed sensors, Big example (still last). Nothing moved in what is saved (the
  sensors save nothing). No library. `settings.spec.ts`, `sensors.spec.ts`.
- [x] **AR-9** Shared test helpers (approved for the overnight queue, 2026-12-11; no library: Playwright's own
  `test.extend`). A `studio` fixture in tests/e2e/base.ts (`open`, `openExample`, `settled`, `readsDone`,
  `checkRounds`) and helpers in folder.ts: `checkRounds` (rounds of the check, counted as looks at the news folder),
  `readsDone` (no file read for a moment, `sensors.filesRead()`), `still` (the page's scroll, height and stand-in rows
  unchanged for 20 frames), `keptCount` (what IndexedDB keeps), `EXAMPLE`. Of the 84 fixed waits then, 31 now wait on
  what they waited for; the other 53 are windows where time is what is tested (nothing happens, a take this long, a
  rate) and each says so on its line (`rules.test.ts`). Of the 13 specs not importing folder.ts, 4 go through it by
  long.ts and 9 pick no folder at all (first screen, the example, the sealed file), so none moved. Five specs' own
  copies of "open the example" became the fixture. Checked by the whole suite three times over on CI before and after.
- [x] **AR-9a** Opening never ended when script.md already held the newer of two change files nobody folded in
  (found by AR-9, 2026-12-11; the user's go to start on it, 2026-12-11). The cause, in lib/saving.svelte.ts's sync: a
  stale change that clashed kept script.md's side through a new `text` that called `merged.text` after `merged` was
  replaced, so it called itself for ever. Fixed by working the kept text out first. No library: a one-line bug.
  handoff.spec's "a keeper closed after writing script.md but before its note" now waits for opening to end and for a
  whole round of the check (it failed on that before the fix) instead of a 6 s window.
- [x] **AR-10** The rest, measured once (the user's go, 2026-12-10: a one-off run): wiki pages and calculators,
  Feedback, the tour, the script list, the Planning panel, Find, on the 240-row script (the list: 31 scripts; the
  tour: the example), at full speed and slowed 4× (`npm run speed:rest`, tests/speedrest/README.md, never on a PR).
  Four sensors added where none was: "wiki: page", "wiki: calculator", "panel: side" (opening the side panel or a tab
  of it) and "feedback: picture". No library: web-vitals and Lighthouse only repeat our sensors. Each slow spot (over
  100 ms slowed, or a freeze over 50 ms) is a step below, biggest first, for the user to rank; numbers are 1× / 4×.
  Ranked by the user (2026-12-10), worst first; each gets its own thread: 1. Feedback's picture (AR-10a); 2. Find as
  you type and Replace all (AR-10b, AR-10c); 3. clicks beside the long script laying it out again (AR-10i, AR-10j);
  4. opening the long script, which the wiki panel waits on (AR-10d, AR-10f); 5. the tour's first step on each tab
  (AR-10k); 6. the timeline's preview in the example (AR-10l); 7. the script list and the People window (AR-10e,
  AR-10g); 8. the wiki's calculator (AR-10h).
  - [x] **AR-10a** Feedback's picture: 7.4 s / 17.5 s on the long script, the page frozen 5.8 s / 11 s. That reading's
    click landed on a row above the window, so the page itself was picked and all 240 rows drawn (46,000 px, too tall
    for a canvas); a row on screen took 0.29 s / 1.2 s. Built (the user's picks, 2026-12-10): a part taller than the
    window (such as the page beside the script) is drawn only where it shows on screen, now 0.7 s / 3.5 s;
    modern-screenshot kept, loaded when Feedback starts, and one copy of the page for both pictures: a row 0.28 s /
    0.8 s (lib/feedbackshot.md). The speed run now clicks a row on screen and then the page beside the script.
  - [x] **AR-10b** Find as you type on the long script: each letter freezes the page 123-195 ms slowed ("find" in the
    freeze), a key up to 40 / 165 ms to show. Done (the user's go, 2026-12-10, no library fits: they search only the
    text on the page): marks only on drawn rows, one read per field, kept between letters; slowed, each letter's
    freeze 57-66 ms with our code under 16 ms, a key 34-79 ms to show (src/screens/Find.md).
  - [x] **AR-10c** Find's Replace all on the long script: "find: replace all" 67 / 282 ms, the page frozen
    133 / 577 ms with the search run again. Done with AR-10b: one pass per field (lib/find.md); this run's
    "find: replace all" 114 / 591 ms became 16 / 86 ms, the freeze 237 / 1,103 ms became 97 / 382 ms (the rest is
    Write drawing the changed rows).
  - [x] **AR-10d** Opening the long script freezes the page 130-155 / 555-660 ms ("editor: planned", writeScript,
    parseScript in the freeze), in every area; "open script" is already in the per-PR speed session, the freeze isn't
    a step of its own yet. Done (Kiva's picks, 2026-12-10, no library: the cost was our own code): the drawer no
    longer measures the page while the script is being made (pindown, fullwidth, its height from the observer's
    entry), which laid the whole script out twice more; a long script opens with 12 rows drawn, not 40, the rest a
    few a frame after; the timeline opens zoomed to no more than those 12 rows (Kiva's add). Measured here, opening
    from the list, 4 runs each, main then this: the freeze 231-270 → 128-149 ms, slowed 1.0-1.5 s → 0.64-0.87 s;
    every freeze while it settles, slowed, 1.7-2.0 s → 0.9-1.1 s. "open: freezes" is now in the per-PR speed session.
  - [x] **AR-10e** The script list with 31 scripts: "screen: script list" 116 / 376 ms. Closed with no change (Kiva,
    2026-12-10): that reading was a browser that had never seen the folder, which reads every script's title before
    the list shows (and leaves a shared summary for the next computer). Opened again it is 32 / 76 ms (measured on an
    unminified build, 31 scripts, 2026-12-10).
  - [x] **AR-10f** The wiki panel opening: 95 / 903 ms with the example's wiki beside the long script (it reads every
    script's citations while the script is still opening), 47 / 191 ms with no pages, from the list. Built (Kiva's go,
    2026-12-10, no library fits: it was our own reading order): the pages show as soon as they are read, the sources
    beside them, and "cited in" fills in after, its reading started once the pages show. "panel: Wiki" 90-97 →
    60-69 ms, 523-602 → 358-382 ms slowed 4× (three runs each of `npm run speed:rest`, wiki area).
  - [x] **AR-10g** The People window from the list: 87 / 250 ms (31 scripts). Built (Kiva, 2026-12-10): the people
    show as soon as they are read, and "On 3 scripts" and "Credited on" fill in after (Remove waits for it). Which
    scripts credit whom reads only each script.md's front matter (its first 16 KB), eight at a time, no longer every
    script whole plus its History. "window: People" 84-101 → 35-36 ms, 267-298 → 48-82 ms slowed 4×.
  - [x] **AR-10h** The wiki's calculator: 96 / 258 ms from the page showing until it has run. Closed with no change
    (Kiva, 2026-12-10): timed from the click on the page, its frame appears at 67 / 228 ms (the wiki page drawing and
    the file read) and the calculator has run 13 / 100 ms after that; little is left to win.
  - [x] **AR-10i** Clicks in the wiki panel beside the long script (a page, Open wide and Narrow) freeze the page
    104-225 ms slowed with no code of ours in them: the browser laying the script out again beside the panel.
    Closed with no change (the user, 2026-12-10): it didn't come back in four runs slowed 4×, one with a browser
    trace. Those clicks lay out in 2-13 ms (about 950 elements, 8 of 240 rows drawn), no task blocks over 50 ms,
    and the few frames left are 50-68 ms with nothing blocking; the readings were the script still settling after
    it opened (AR-10d).
  - [x] **AR-10j** Opening or closing the side panel beside the long script: freezes of 54-75 ms slowed, layout only
    (the panel itself, "panel: side", is 71 ms slowed).
    Measured again (2026-12-10, after the player work): "panel: side" 23 / 101 ms, the freezes after it 54-90 ms
    slowed with up to 32 ms of script, the rest layout. About as before. Closed with no change (Kiva, 2026-12-10), like AR-10i.
  - [x] **AR-10k** The tour's first step on each tab waits for the tab and then for its part to settle: Review
    415 / 747 ms, History 182 / 316 ms, Assets 215 / 290 ms, the first Write step 276 / 867 ms with the script
    opening; every other step 10-30 ms. Done (the user's picks, 2026-12-10, no library: the wait was our own): step 1
    shows once its part is drawn (checked every frame), the ring follows it and scrolls to it again if it moves off
    screen; a later part is looked for when its step comes, left out if still missing after 1 s (src/screens/Tour.md).
    At full speed the first step went from Review 386, History 181, Assets 215 ms to 82, 47, 17 ms, each within
    30 ms of its tab; slowed 4×, within about 80 ms of the tab (Write's first step now shows with its tab).
  - [x] **AR-10l** The timeline's preview on the example (the tour unfolds it): "preview: cut" 383 / 571 ms, freezes
    up to 151 ms slowed with it; thumbnails ("makePreview") up to 187 / 696 ms; waveforms ("timeline: waveform") up
    to 225 / 661 ms, which AR-5c would remove.
    Measured again (2026-12-10, after PB-11 and PB-12): no better. "preview: cut" 396 / 691 ms and 39 / 488 ms in
    Review, never made ready ahead (the first shot after the timeline unfolds); one freeze of 422 ms slowed with
    "timeline: bars" and the cut in it (359 ms of script); thumbnails up to 237 / 910 ms (the PDF); waveforms up to
    310 / 838 ms. Plan, waiting on Kiva: split the cut's time into Pixi's start, the decode and the stage; make the
    first shot ready as the timeline unfolds (as PB-1 does for the next one) and fetch Pixi when the timeline is
    first opened; work out `timeline: bars` once per change, not per frame. Waveforms stay with AR-5c.
    Built (Kiva's go, 2026-12-10): the cut's time split into "preview: start" (Pixi's file and renderer), "preview:
    decode" (the photo) and "preview: draw" (1-4 ms; 30-60 ms only for the very first drawing). The photo now starts
    decoding as soon as its place-holder is there, beside Pixi's start, not after it (lib/raster.ts); Pixi's renderer
    is started ahead in a quiet moment and taken by the preview (`warm`). `timeline: bars` already ran once per unfold
    (0.2-1.3 ms), not per frame: no change. Four runs each, medians: Write's first cut 477 → 389 ms (1×) and
    775 → 534 ms (4×); Review's 62 → 48 ms and 578 → 542 ms. What's left is the photo's decode itself (10 kB), slow
    only while the browser is busy starting WebGL and the unfold (300-500 ms here, with software WebGL).
  The wiki's pages (32-64 / 54-85 ms), the Planning panel's typing (keys under 18 / 71 ms), the Files and Wiki windows
  (under 50 ms slowed) and the tour's other steps were fine.
  Run three times (the last after AR-6 merged): each reading within about 20% of the others, the first tour step
  up to 1,058 ms slowed.
- [x] **AR-11** Sensors across the app (the user, 2026-12-09: "do we have speed and desync sensors for media", then
  "could you come up with more sensor ideas that would help in the optimizing of the app", "looks good, also make sure
  we have sensors for all the existing tabs and interactions that could cause significant delays", and "Build it
  next" on the five-line plan). Two PRs, each merged and checked live:
  - [x] **AR-11a** Tabs, windows, reads (2026-12-09). Every screen, tab, panel and window says how long it took to
    show, from the click until what it waits for is in and the next frame is drawn (`lib/opening.svelte.ts`: "screen:
    script list", "tab: History", "panel: Comments", "window: Settings"…, and "startup" from the page loading;
    `tests/unit/opening.test.ts` fails on a tab or `<Window>` without one). Every file read ("readFile": its ending
    and bytes) and every folder listed ("listFolder": its entries), the folder listings brought into one `listing` in
    lib/read.ts. "scroll frame" and "drag frame" (one a frame) beside "input to frame", and "freeze" for any frame
    over 50 ms, with the sensors that ran in it.
  - [x] **AR-11b** Media and the rest (2026-12-09). Play: "play: take" (asking for a take until it is heard),
    "play: seek", "play: row gap" (a row ending until the next is heard) and "play: drift" (once a second while a take
    plays: where the sound is against the clock, + ahead or - behind, in ms). The timeline's video: "video: start",
    "video: drift" against the script's clock, and "video: resync" each time it had to be put back. Each export
    format's opening ("export: Voice-over"…) and build ("build: mp3", "build: zip", "build: video", "build: read
    takes"…); "readTakes"; speech ("speech: word times", "speech: hear video", "speech: start listening": the
    microphone and the models); "timeline: waveform"; "find" and "find: replace all"; "memory" every 30 s
    (Chromium); the copies on this computer ("local copy", "local copies: measure"). Thumbnails were already
    "makePreview". Tally: 55 to 82 sensors.
- [x] **AR-12** Shared colours kept (the user, 2026-12-09: "we haven't left shared styles behind with all our UI
  changes right?"). An audit of PRs 488 to 499: Review, export, comment cards and sensors kept to the shared styles;
  History's branching screens copied `#141414`, the accent as `rgba(…)`, and the green and red of added and taken-out
  words. Folded back (the user's pick): `app.css` gains `--added`, `--added-bg` and `--removed` (the version tag and
  suggestions use them); every exact copy of a shared colour in a screen's styles is its `var(--…)` (16 screens), the
  accent's tints are `color-mix`. Two tests in `rules.test.ts` guard it: no screen copies a shared colour, and the
  screens' hard-coded colours (684) never grow. Nothing looks different (the CI picture comparison holds it).
- [x] **AR-13** Speed readings on every PR (the user, 2026-12-09: "we need to be taking data for the sensor speeds to
  see what effect the code is having"; "Sounds good, go ahead" on the five-line plan). The Speed workflow plays one
  fixed session on the 240-row script (open, three takes, type, scroll to the end and back, every tab, Play, Find,
  Settings, three exports) with the sensors on, three runs at 1× and three at 4× slower (`tests/speed/`); each
  sensor's median, p95 and readings a run (`scripts/speed.ts`, `tests/unit/speedreadings.test.ts`). A PR's run summary compares with main's latest; each
  merge keeps its numbers on the `speed-readings` branch, `index.csv` a line a merge for the roadmap's chart. Never a
  required check. GitHub's machines differed by up to 2× between the first merges, so (the user's pick, 2026-12-09)
  a PR builds main too and the two take turns on the same machine; a change counts only when every run is apart.
  No library: github-action-benchmark wants a few benchmarks and its own chart page, not 160 series.

- [x] **AR-5** Recording and takes (2026-12-09; measured first, perf/ar-5 in the project files; the user picked "through
  the shared player"). A take plays in the one `<audio>` (lib/takesound.ts, drawn by `MediaPlayer`), led by the script's
  player: no whole-take decode before each ▶, the browser keeps the pitch at other speeds, and the voice store's second
  player is gone. The timeline makes waveforms only near its view, two at a time. lib/stretch.ts stays for the video
  export alone. Recording itself was quick and is as it was. Not looked at, and ideas for the user to rank:
  - [x] **AR-5b** Follow my voice opens the computer's default microphone, not the one picked in Settings.
    Built (Kiva's go, 2026-12-10): `lib/listen.ts` opens the chosen mic through `openMic` (lib/mic.ts) like a take;
    `openMic`'s third argument overrides a take's sound settings, so listening keeps echo cancellation and auto gain.
    When the picked mic is unplugged the default listens and the teleprompter says so, in a take's words. No library:
    one browser call.
  - [x] **AR-5c** Keep each take's waveform with the take, so the timeline never decodes a take to draw it.
    Built (Kiva's go, 2026-12-10; no library: wavesurfer.js, waveform-data and peaks.js would add code and still need
    saved points): a take's JSON keeps `wave`, the loudest sample of every 25 ms of the whole recording, made in the
    same decode as its measure (lib/cleanup.svelte.ts `waveOf`). The timeline crops and evens it out as Settings says
    when it draws (lib/waveform.ts `keptPeaks`), so the crop and the switches need no new one. Takes from before get
    theirs once, from `levelAll`, the rest of their note kept; until then, or in a folder that can't be written, the
    timeline decodes them as before.
- Code a library could replace (Kiva, 2026-12-10: "any parts of the codebase that would really benefit from being
  replaced by a library"). A survey of src/ (about 36,500 lines): most hand-written code is the app's own logic, and
  earlier steps already checked libraries for most machinery. Two small wins were found, for Kiva to rank:
  - [x] **AR-14** The four IndexedDB wrappers as idb-keyval (Apache-2.0, 6.3.0 of 2026-07-08, about 0.5 KB gzipped):
    `browserStore` in lib/versioncache.ts (History, comments, thumbs, drafts), the folder store in lib/remember.ts,
    the models store in lib/sealedmodels.ts and the record store inside lib/memfolder.ts. About 90 lines fewer. The
    database names stay, so the picked folder and kept copies survive; "a new version empties the store" becomes a
    new name (lib/formernames.ts already deletes old ones). Low risk, small effort.
    Done (Kiva's go, 2026-12-10): `idbStore` in lib/versioncache.ts is the one opening, turning a throw on open into a
    refused promise; memfolder's own write queue went too (IndexedDB runs them in order). 152 lines out, 70 in.
  - [x] **AR-15** The hand-made zip code as fflate (MIT, 0.8.4 of 2026-12-07, about 6 KB gzipped, loaded only with the
    Resolve / Premiere export and Word previews): lib/zip.ts (writing, stored) and `unzipEntry` in lib/preview.ts.
    About 80 lines fewer, and a read zip's checksums get checked. `zipIndex` in lib/sealedmodels.ts stays: it reads
    the large models zip in place by slices, and fflate would load all of it into memory. Low risk, small effort.
    Waiting (Kiva, 2026-12-10: "delay AR-15 until we are done touching the deploy, then reevaluate"): lib/zip.ts
    also writes speech-models.zip at deploy (scripts/models.ts), byte for byte the same for a lock, and its SHA-256 is
    published against a release made once; fflate writes other bytes, so the deploy would need a new release. A
    draft of the rest is in the project files (library-survey/ar15-fflate-draft.patch).
    Done (Kiva's go, 2026-12-10, after BX-7): the export's zip and the Word previews' unzip are fflate, a 10 KB chunk
    fetched only then. fflate's zip differs from ours only by the UTF-8 flag on plain-ASCII names (4 bytes a file,
    no option to set it), so the models' zip keeps its own writer in scripts/storedzip.ts, never shipped, with a test
    holding a known zip's SHA-256: the published checksum and release stay as they are.
  - Checked and not worth it: OverlayScrollbars or SimpleBar for lib/glide.ts (they jump to the mouse, and the glide
    was the point of UX-17); the browser's own private file system for lib/memfolder.ts (tried: Chrome refuses it
    on a file:// page, where the sealed app runs); zip.js for all three zip readers (about 72 KB gzipped);
    markdown-it, marked or micromark for lib/format.ts and lib/wikitext.ts (the app's own marks and `[[links]]`,
    and lib/find.ts mirrors `toHtml` letter for letter); citation-js for lib/cite.ts (a CSL engine many times the
    size of four styles); soundtouchjs for lib/stretch.ts (LGPL, and only the video export uses it);
    @floating-ui/dom for the tour card (its avoid and floor rules are its own; about 6 KB to save ten lines);
    node-diff3 for lib/merge.ts (it merges rows by id and field, not lines of text); wavefile for lib/wav.ts and
    textarea-caret for lib/caret.ts (neither released since 2022).

### A folder on this computer (asked by the user, 2026-12-09: "a local system folder and a network folder that you essentially ping to… temp files and cache and configs… stuff that is per device and needs local storage to remain quick")

Agreed by the user (2026-12-09: "Everything sounds good we can go ahead"); built once the core rebuild's file
handler and record store have landed, since both change the same files. Two steps, each merged and checked live:
the folder and this computer's things first, then the copies of opened scripts. Mock-up:
https://claude.ai/artifact/TLat5gMoJczv6nvRzTcbSw.

- [x] **LF-1** A second, optional folder on each computer, beside the team's folder on the network drive. The team's
  folder stays the one place scripts live and is only asked "anything new?"; the local folder holds what is that
  computer's alone: settings, caches (small pictures, the timeline's videos, History and comments already read),
  unsaved typing, temp files. Today those are in the browser's storage (IndexedDB and localStorage, lib/forit.ts lists
  them), one set per browser, lost when its data is cleared. Three levels for the user to pick from:
  - A: only the per-device things move to the local folder; scripts are read and saved as today.
  - B: A, plus a copy of every script opened (its `.studio/` files are written once, so a copy never goes stale; the
    team's folder is asked only for names not held yet). Saves still go straight to the team's folder.
  - C: B, plus saves written locally first and sent on, so work carries on when the VPN drops.
  Picked by the user (2026-12-09): level B; the local folder is optional (Setup offers it with "Skip for now", and
  without it the app works as today); only scripts that were opened are copied, up to a size limit set in Settings.
  Built in steps, each merged and checked live:
  - [x] **LF-1a** The folder itself, and the settings in it (2026-12-09; started before the rebuild ended, at the
    user's word, in files the rebuild doesn't touch). Offered once after the team's folder opens (Choose a folder… or
    Skip for now) and in Settings › This computer afterwards (Change folder…, Stop using it, Allow when the browser
    wants its OK again). Settings and shortcuts are kept there as `settings.json` (docs/local-folder.md): written on
    each change, taken when the app opens, so Chrome, Edge and the sealed file share them. Not the mock-up's sizes
    and Clear (nothing big is kept there yet), nor the full path (a browser gives only the folder's name).
  - **LF-1b** (not built, the user's pick, 2026-12-09: "Leave them in the browser") This computer's other things
    would have moved there: small pictures, History and comments already read, unsaved typing, temp files. The
    browser's own store is already on the computer and faster than files, and only it can save typing as a tab closes.
  - [x] **LF-1c** Copies of the scripts you open (level B; 2026-12-09, on the rebuild's one file reader,
    `lib/read.ts`). While a script is open, each file of 64 KB or more read from it (pictures, videos, takes, files on
    comments) is copied to `copies/` in the local folder, one at a time; after that the team's folder is asked only
    for the file's size and date and the bytes come from the copy, so a changed file is never read stale
    (docs/local-folder.md). Settings › This computer shows what they take, the limit (10 GB to start, oldest go
    first, 0 turns it off) and Clear. Not copied: small files and `.studio/`'s records (the browser keeps those).
  - [x] **LF-1d** The top bar's line from the mock-up, "Getting 14 new files…" (2026-12-09, `CopiesLine.svelte`):
    beside Saved and the length while files wait to be copied, gone when none do. Not built: "Up to date" (it would
    always be there) and "Can't reach the team's folder" (level C).
  Found while studying it (for whoever builds it):
  - Each folder needs its own permission; after a restart Chrome asks once for both (one prompt lists every folder the
    site had), or never with "Allow on every visit" (Chrome 122). Never seen here: test Chromium has no picker.
  - B and C put script text and media on each laptop's disk, where they stay after someone loses the drive: For IT
    (SE-8) must say so, and the user decides whether that is acceptable. A changes nothing IT hasn't seen.
  - A local folder inside a synced Documents (OneDrive) would upload the cache: Setup must warn.
  - B: a copy must follow removals too (the keeper removes folded change files, packed versions, old news), and
    script.md, plan.md, the wiki and assets are not written once, so they are compared by size and date.
  - C: "a change file over a minute older than script.md that the keeper's note doesn't list is taken to be in it"
    (docs/studio-folder.md) would drop saves sent late; a computer on its own thinks it is the keeper; two people
    away can both make "r3"; `freeName` only sees the local names. Each needs a new rule and two real computers.
  - It sits on the rebuild's one file handler and record store: a local folder is a second place behind the same door.

### Timeline playback (asked by the user, 2026-12-09: "I'd like to prioritize any timeline playback or export features as that's what I need next")

Kiva's six problems with the timeline's preview (2026-12-09): cuts a little late and out of time with the timeline;
items in a sequence cutting in at different times; the instant cut not smooth enough (a blend about a frame long);
Edge's picture-in-picture button over a video; the big preview not resizing smoothly; a shot starting blurry and
sharpening a moment later. Measured first (the example, the processor slowed 4×): the preview cut on the player's
100 ms tick (up to 100 ms late, a different amount each time); each shot showed only once its own files were decoded
(photos 17 to 50 ms, a video 83 ms); a video ran up to 84 ms off; 160 to 250 ms between a row's end and the next take.
Plan agreed by Kiva (2026-12-09, "Begin, in this order"), one PR each, merged and checked live. The export's output
stays as it is. Blend mock-up: https://claude.ai/artifact/QmxhMW9VZxVqFg4XqjMgNt.

- [x] **PB-1** On-time cuts. The timeline reads the player's clock every frame while playing (`Player.smooth`, a
  silent row's clock too) and a silent row's end is met on time, not at the next tick; the shot after the one on show
  is made ready under it (pictures decoded, a video paused at its first frame), so at its cut it only comes to the
  top, every picture in it together. A video a little off the clock is run up to 10% faster or slower until it is back,
  never sought (that stutters); over half a second it is still sought. Sensor "preview: cut" (ms from due to shown,
  `ahead` when made ready). Measured at 4× slower: cuts 0 ms late when made ready ahead (up to 100 ms + decoding
  before). Also expected to fix the blurry first frame (the browser's rough first drawing now happens under the shot
  on show): only Kiva's computer can confirm that.
- [x] **PB-2** No gap between rows (Kiva's pick: "Read ahead, plus a second player"). The Editor draws two `<audio>`
  for takes that take turns (lib/takesound.ts): while a take plays in one, the next row's take is read from the folder
  and sought to its start in the other, so it starts as the row before ends. Measured at 4× slower on the example:
  "play: row gap" 33 to 44 ms (160 to 354 ms before), and a video running on under the next row stayed within 18 ms
  of the clock (it had drifted to 276 ms while the clock waited for the take).
- [x] **PB-3** The blend, the preview only: one frame, 33 ms (Kiva's pick, 2026-12-09, after the mock-up's
  side-by-side of 33 and 67 ms). The new shot fades in over the old one, which stays whole beneath it until the fade
  ends; none with the computer's "reduce motion" set. The exported video keeps its instant cuts.
- [x] **PB-4** Edge's picture-in-picture button off on the preview's videos (`disablepictureinpicture` on every video
  MediaPlayer plays as edited or following; the bare ones with the browser's controls keep it). The big preview's
  video, uncropped, is now sized by CSS (`object-fit: contain` in a frame the size of the box) rather than from the
  box's measured size, so it is laid out in the same frame as the resize. The jerky resize Kiva saw could not be
  made to happen in the test browser (60 frames a second there before and after, 4× slower too): whether this cures
  it is for Kiva to see in Edge.
- [x] **PB-7** Videos in the exported file that didn't play (Kiva, 2026-12-09): a video in a collage was drawn as
  its first frame; now each plays (from its start, uncut) in its place. A video the browser can't decode (a phone's
  HEVC, say) was quietly a still; the page now names it, with the H.264 hint. Seen in a test render of six kinds of
  clip (collage row: 1 unique frame before, 174 after); HEVC can't be decoded in the test browser at all, so whether
  Kiva's computer decodes it is still to see.
- [x] **PB-8** A slowed clip in the exported file (Kiva: "slow down rendering is bad"; Kiva's pick, "Blend between
  frames"): at 0.5× each of the file's frames was shown twice. Now a moment between two frames is the two mixed by how
  far along it is (`between` in lib/video.ts). Seen in a test render of a 30 fps clip at 0.5×: 42% of the frames
  were repeats before, none after. The live preview is the browser's own video and is unchanged.
- [x] **PB-9** The timeline's media made again on reopening (Kiva, 2026-12-09: "resizing or reopening timeline
  causes all media to reload from scratch"). A video's still (and its length) is now kept in this browser as a
  picture's small copy is (lib/thumbs.ts), and made in the background on opening a script; the timeline's pictures
  stay read while the script is open, folded too (before, folding freed them, and opening again read every file and
  made every video's still again: 1.4 to 1.9 s a video on Kiva's computer). Seen in the test browser: no still made
  again after folding and opening, or after a reload. Making the preview big or small still makes it again (it moves
  between two places in the page); with the files read already, that is the browser loading a video from memory.
- [x] **PB-10** The page froze while a video was made (Kiva's sensor reading, 2026-12-09: 305 frozen frames of about
  200 ms, 60 s of the 85 s it took for 71 s of video). The frames were made back to back without the page getting a
  turn; now it gets one every 16 ms. Measured in the test browser with the processor 4× slower, a 1080p export with a
  slowed video: 37 to 46 frames over 100 ms before, 2 after; the export took no longer.
- [x] **PB-11** The playing preview drawn by Pixi.js (Kiva's pick, 2026-12-09, after asking whether a library could
  do it: "pixelated, then it sharpens" on photos and videos; the plan agreed the same day). One WebGL canvas
  (lib/shotstage.ts): a photo decoded off the page at the size shown, a video's frames copied from its unseen
  element with smooth scaling, a cut one layer over another on the frame it is due, crop and flatten as a mesh. The
  layout, the timing (PB-1 to PB-4) and the export are as they were. Pixi is 95 kB compressed, fetched with the first
  preview. No WebGL: the page's own pictures, as before. Seen in the test browser (software WebGL): colours on
  screen for a cut, a crop, a flatten, a 3000 × 2000 photo decoded at 256 px. Not seen: Kiva's graphics card, 4K
  video, whether the pixelation is gone (docs/known-gaps.md).
- [x] **PB-12** Reversed clips played smoothly (Kiva, 2026-12-10: sped up and reversed, "chunky"; the plan agreed the
  same day, everywhere they play). The frames are decoded ahead by Mediabunny in half-second chunks
  (lib/backwards.ts) and drawn on a canvas over the paused video: Preview, the tiles, the timeline's preview and the
  Edit window. Seen in the test browser: a 2× reversed clip gets a new frame most screen frames, going back. Not
  seen: long HD or 4K camera files on Kiva's computer. Fixed the same day (Kiva: "stuck at the start", and the play
  bar not smooth): decoded in a worker one key-frame stretch at a time, skipping ahead when the decoder is behind; the
  playhead moves every frame (it stepped on the player's 100 ms tick). Checked with the big example's clips.
- Ideas from PB's round (for Kiva to rank, 2026-12-09):
  - [x] **PB-5** Closed with no change (2026-12-11): Kiva's reading put it on PB-13 (done), PB-21 and PB-23.
    Collages slower than other cuts (Kiva, on the live site after PB-3). Not seen in the test browser, even
    with three 6000×4000 photos and the processor slowed 4×: every fade ran the same. Waiting on a sensor reading
    ("preview: cut") from Kiva's computer. Likely fix: decode the preview's photos at the size shown
    (`createImageBitmap` with a size) rather than whole, which would also make the preview lighter.
    Kiva's reading (2026-12-10, Chrome, the timeline played about 90 s): every cut after the first was made ready
    ahead ("preview: cut" 0 ms, 23 of 24), photos decoded in 26-74 ms, so the photos' decode is not it. What stands
    out instead is PB-13: on one row with a photo and a video (1:16-1:19 into the reading) the video was started
    again on every screen frame (PB-13, done: a video the browser couldn't decode, likely not the slowness).
  - [x] **PB-13** (Kiva's reading, 2026-12-10; Kiva's go the same day) A video in the timeline's preview started
    again on every screen frame: "video: start" 380 times in 3.2 s on one row with a photo and a video. Found: a
    video the browser can't decode (here random bytes, or HEVC in the test browser) never stops being paused, so the
    following player asked it to play on every frame (94 times in 1.5 s in the test). Done: it isn't asked again once
    the element has an `error` (MediaPlayer.md); test in timeline.spec. Each ask was cheap (0.4 ms), so this is
    probably not why collages felt slower (PB-5 stays open); it does mean one video on that row didn't decode in
    Kiva's Chrome, which the preview doesn't say.
  - [x] **PB-14** (Kiva's reading, 2026-12-10) At two cuts the preview's video was 2.9 s and 6.5 s from the script's
    clock ("video: drift", "video: resync") and was sought on the cut: a seek is a visible hitch. Every other second
    the video was within half a second. Guess: the layer made ready ahead is measured against the clock of the row
    before for one frame. Plan: reproduce at a cut between two clips of the same file, or a hold, and check.
    PB-17d: explained, not yet fixed. 2.9 s and 6.5 s are the lengths of rows 8 and 18: at the cut the layer going
    out is given the new shot's time (PreviewShot hands `at` to every layer not made ready ahead), so its videos are
    sought for nothing just as the new shot starts. It is part of PB-18's hitch: fix the two together.
    Done with PB-18 (2026-12-11): only the shot of the moment's layer follows `at` (screens/PreviewShot.md), and a clip
    that has run out while its row goes on is no longer sought on every frame (screens/MediaPlayer.md).
  - [x] **PB-15** (Kiva's reading, 2026-12-10) The first take after Play ran 0.68 s behind the clock for its whole row
    ("play: drift" -683 ms, 0:21-0:26), every later row 0-11 ms. It stalled once just after it began, while the next
    take was being read beside it (PB-2). Plan: reproduce on a fresh page, try readying the next take only once the
    first is heard steadily.
    Done (approved for the overnight queue, 2026-12-11): not seen in the test browser (a fresh page at 1×, 4× and 6×
    slower: the first take within 8 ms); in Kiva's readings only on the first computer (-290 and -790 ms on 2026-12-10,
    none on the second). Now (lib/takesound.md, lib/play.md): `Sound.play` resolves once the take's time really moves,
    so the clock and the drift start there; the next take is read once this one has played 0.5 s (or 1.5 s before its
    end); and both takes' players are wired into the page's audio together, not the second while the first starts.
    Tested with a take that stands 400 ms after it says it plays (takesound.spec): drift under 100 ms (400 before). Whether the stall itself goes on that computer is for Kiva's next reading.
    Follow-up (the live big example's reading after the merge): the wait also held takes made ready ahead, and a busy
    page at a cut noticed their start late, so "play: row gap" read 31 to 350 ms (4 to 30 before) though the sound was
    on time. A take made ready ahead no longer waits (takesound.spec: a readied take standing 300 ms, gap under 200 ms).
    And the timeline's videos no longer wait for the first take (they did from #615): it made the first cut's row gap
    about 100 ms on the big example (20 without), every run; a video off the clock is put right by PB-1's follow.
    Live big example after all three: first take's drift 1 to 3 ms, every row's under 7 ms.
  - [x] **PB-16** (Kiva's reading, 2026-12-10) "speech: word times" (Whisper in its worker) ran from opening the script
    to the end of the reading, over 110 s, and never finished; 24 of 27 freezes (50-192 ms, 2.5 s in all) had none
    of our code in them, all while it ran. Plan: check whether hearing is stuck or just long on Kiva's computer, and
    whether the freezes go when it is idle (a reading with it finished).
    Done (2026-12-11, the full option): hearing is background work, it waits while the script plays or records and
    goes on when it stops (lib/voice.md); "speech: word times" now times only the hearing, the wait in line is
    "speech: take" (lib/hear.md); the big example's takes are heard at build time (scripts/bigexample/words.md), so
    it opens with nothing to hear. Kiva's next reading shows whether the freezes go.
  Also in that reading, as expected: Save 187 ms and a small JSON written in 61-193 ms, the shared drive's own speed
  (our code 0.1 ms); the first cut 129 ms, down from 396 ms before AR-10l (#579), with freezes of 115 and 148 ms as
  the preview starts; 14 waveforms drawn in one go, the last after 368 ms; scrolling smooth (2 of 537 frames over
  17 ms); a click shown in 5 ms (median).
  - [x] **PB-17** Picture sensors (Kiva, 2026-12-10: "sensors that check if unexpected behavior happens on a pixel
    vs. time for a type of content", to judge speed work on videos and cuts). Kiva's picks: in the app and as a test
    run, the app first; a switch of their own; the test run measures only, no guard on PRs yet. Built (lib/pictures.md):
    Settings > Speed sensors > "Watch the picture while it plays". The timeline's preview hands over a 16 × 9 px copy
    of every drawing, and "picture: frozen", "picture: black", "picture: cut" and "picture: pace" go in the sensors'
    table by type of content (photo, video, reversed, collage) and clip speed. No library fitted (pictures.md).
  - [x] **PB-17b** (2026-12-10) `npm run speed:pictures` (tests/speedpictures/README.md): clips whose every frame
    carries its number are played through each type of content and cut while the screen is recorded, for an exact
    table of frames shown, skipped, out of order, held, black, and what a cut showed. Measures only (Kiva's pick).
    Its first reading and the picture sensors' first run on the big example are PB-18, for Kiva to rank.
  - [x] **PB-18** (PB-17's first readings and Kiva's own, 2026-12-10: "these issues … match my viewed behavior"; for Kiva
    to rank) A clip stands on its first frame after Play and after every cut, then passes over 3 or 4 frames to catch
    up: 250 to 320 ms with the numbered clips, 0.25 to 0.45 s on Kiva's computer (the big example's rows 3, 4, 9, 10,
    18, 19). Kiva's third reading (PB-17d): 180 to 250 ms after every cut to a video (rows 3, 4, 5, 9, 10, 12, 15,
    19; the collages of rows 11 and 18). PB-14's needless seek of the layer going out happens at the same moment.
    Done (2026-12-11, lib/shotstage.md): the preview's videos are unseen, and Chromium hands over an unseen video's
    frames only every 250 ms unless a frame was asked for after it started; the stage now asks in each `play` event.
    Numbered clips in the test browser: 233 to 313 ms before, 17 to 94 ms after, no frames passed over. New reading
    "picture: stand" (lib/pictures.md) to compare on Kiva's computers. Left: PB-25.
    Confirmed on the work PC (Kiva's reading, 2026-12-11): the stand after cuts is 2 to 44 ms; the reversed row 6 plays at 30
    frames a second.
  - [x] **PB-25** (found by PB-18's run, 2026-12-11; Kiva's go, 2026-12-11) A reversed clip still stands about 210 ms after
    Play or its cut: its frames are first decoded backwards when it starts (lib/backwards.md). Plan: start that
    decoding while it is the shot made ready ahead. Done (2026-12-11, MediaPlayer.md's `warm`): in the timeline's
    preview a reversed clip opens its backwards decoding while paused, both the shot on show before Play and the one
    made ready ahead. Numbered clips in the test browser: 150 to 256 ms before, 17 to 63 ms after, no frames passed
    over (5 to 8 before); a new case cuts from one reversed clip to another.
  - [x] **PB-26** (Kiva saw it on the work computer, 2026-12-11; Kiva's go, 2026-12-11) The big example's reversed
    snowplough (row 11's collage, 0.5×) never moved: the file has one key frame in 8 s, so all 240 frames were decoded
    and made into pictures before the first shown backwards; that work started only one shot ahead, and with the
    collage's two other clips playing it didn't end within the row (the picture sensors read parts 1 and 3, never 2).
    Done (2026-12-11, lib/backwards.md): a long stretch is handed over a part at a time from its end (only those
    frames made into pictures, the part before asked for in time); the timeline opens the reversed clips of the two
    shots after the one on show, and the player takes that one; until its first frame comes the element is stepped
    back; new sensor "backwards: decode". With the footage in a collage on a 4× slowed test browser: before, it stood
    still the whole row; after, it moved from its cut.
  - [x] **PB-19** (Kiva saw it, 2026-12-10; the sensors confirm) Connecting another audio device while the script plays
    stalls the take's sound: "play: drift" climbs a second every second (to 20.9 s in Kiva's reading), the row waits
    for a take that never ends, and its clip ends and stands. Pause and Play recovers. Plan: notice the take standing
    still (or the device change) and start it again where the clock is.
    Done (Kiva's go, 2026-12-11): a playing take whose time stands still for half a second is paused and played again
    from where it stands, as Pause and Play did by hand (lib/takesound.md, sensor "play: stall"); the browser's
    `devicechange` and the AudioContext's `statechange` wake the page's audio. Tested with a take frozen on purpose;
    a real device switch only on Kiva's computer (docs/known-gaps.md).
    Not fixed on a real Bluetooth disconnect (Kiva's work PC, 2026-12-11): the restart didn't fire, likely because
    Chrome paused the element itself. A pause with a notice is carded by the sensors thread (KP-9): PB-27.
  - [x] **PB-27** (Kiva's go, 2026-12-11; mock-up https://claude.ai/artifact/3QaAkPYSRFeZ4bLuTmBF5p) When the browser
    pauses a take by itself (Bluetooth earbuds disconnecting on the work PC), the script pauses at that moment and the
    existing notice at the bottom says "Paused: the sound stopped, most likely because your headphones or speakers
    were disconnected. Press Play to carry on." It goes on OK or Play (lib/takesound.md, sensor "play: stopped").
    Tested by pausing the take from the page; a real disconnect only on Kiva's PCs (docs/known-gaps.md).
  - [x] **PB-20** Closed with no change (PB-17d: row 8's videos play on Kiva's computer; the clock was PB-14's, fixed).
    (Kiva's reading and both test-browser runs, 2026-12-10) The big example's row 8, a collage with two
    videos: 1 to 6 new pictures a second for its 3 s, drawn about 90 times a second, both videos 2.9 s behind the
    clock at its end. Still there after PB-13. Beside PB-14 (the 6.5 s at row 19's cut, which also shows 0.27 to
    0.48 s of black). PB-17d: on Kiva's computer with PB-17c's sensor row 8's videos play; "2.9 s behind" is PB-14's
    mistaken clock, and the stuck video was seen in the test browser only.
  - **PB-21** (Kiva's reading, 2026-12-10; PB-5 measured) Row 2, a collage of four with slowed clips: its cut took
    329 ms (a photo still decoding, not made ready ahead), the picture stood 1.1 s, and the page ran at about 10
    frames a second for 4 s. The very first shot after opening: a 300 ms cut, then 0.6 s of black. Part of row 2's
    slowness is the picture sensor's own cost (PB-17c): read again once that is cheap. PB-17d: it was most of it.
    Row 2 froze 3 times (0.2 s) without the sensor, 50 times (4.9 s) with the first, 23 times (1.8 s) with
    PB-17c's. What is left is PB-23, and the black: 0.38 s at the first shot, 0.16 s at row 19's last cut.
    [x] The black (2026-12-11, Kiva: "please fix whatever needs fixing"): in all five readings it came just after
    the last row, as the preview went back to the first shot, a clip cut from 0:10 of a 4K file. A cut clip's shot
    was shown as soon as its seek to the cut's start was asked, before it had that frame, and the shot under it went:
    black until the seek ended. It now shows once it has the frame (screens/MediaPlayer.md, `sought`).
  - [x] **PB-22** Closed with no change (PB-17d: quiet footage, not a stall).
    (the same in three runs on two computers, 2026-12-10) The 4× clip (row 12) stalls three times, 0.44 to
    0.75 s. Row 15 (2×, cropped) stands 1.8 s after its cut and row 16 shows 2 to 3 new pictures a second for 8 s:
    the footage or a steady fault, the files not yet looked at (16 × 9 cells can miss faint movement). PB-17d:
    cleared. With frozen meaning the very same picture (PB-17c), none of the three is left in Kiva's third reading:
    quiet footage.
  - [x] **PB-17c** (Kiva, 2026-12-10: "do PB-17c and any other pixel sensor related fixes") A pixel reading took 28
    to 40 ms on the 4K clip and the four-way collage on Kiva's computer (3 ms elsewhere), and the page froze 101
    times against 27 without it: the read-back waited for the graphics card. Built (lib/pictures.md): the cells are
    asked for and fetched a frame or two later (0.7 ms a reading in the test browser, from 4.1), with `lag` for how
    long the card took; each video of a collage followed on its own (`part`); and frozen now means the very same
    picture, with `faint` counting quiet footage, which had read as frozen (PB-22's rows 12, 15 and 16, and most
    stalls in PB-21, were that). What is left after it in the test browser: row 8's first video truly stuck for the
    whole row (PB-20), row 18's collage and rows 3 and 19 hitching 0.26 to 0.42 s, 0.3 s of black at row 19's cut.
    Kiva's next reading decides PB-18 to PB-22.
  - [x] **PB-17d** (Kiva's third reading, 2026-12-10, /mnt/project-files/picture-sensors/) Three readings of the big
    example on Kiva's computer, side by side: without the picture sensor the page froze 20 times while playing (2.0 s
    in all), with the first one 96 times (9.0 s), with PB-17c's 65 times (5.1 s). PB-17c's reading costs 0.5 to 1 ms
    on light shots but still 8 to 17 ms on the 4K clip and the collages there (0.7 ms in the test browser). Built
    (lib/pictures.md, `budget`): a reading may take a tenth of the page's time, so the dearer the last readings
    were the more drawings go unread, never more than 120 ms apart, and every drawing for 300 ms after a cut;
    "picture: pace" counts them in `unread`. Never seen on Kiva's computer: their next reading says whether the
    sensor is now cheap there.
    What the three readings leave, in the order suggested to Kiva (2026-12-10; Kiva ranks):
    1. PB-23, 2. PB-18 with PB-14, 3. PB-24, 4. PB-21's black, 5. PB-15, then PB-19. Cleared as the sensor's own
    mistakes: PB-22, PB-20 on Kiva's computer, PB-14's seconds.
    Kiva's fourth reading (2026-12-11 01:15 UTC, with PB-17d's sensor, on another computer than the first three: "I
    am on a different PC right now"; "Feels like there is delay for videos to play
    after cuts, that's the only thing I noticed"): the sensors show that and little else. At 11 of 13 cuts to a
    video the picture changes in 1 to 3 ms, then stands on its first frame 230 to 258 ms (rows 3, 4, 5, 8, 9, 10, 12,
    15, 18, and row 19 twice; rows 2, 11 and 16 start cleanly): PB-18. PB-14's seek still shows at rows 9 and 19.
    The page froze once while playing (61 ms); a reading cost 0.5 to 1 ms, the 4K clip's too. Not seen this time:
    PB-23 (the 4K clip showed 22 to 25 new pictures a second), PB-24, PB-15: this computer takes heavy shots better,
    so PB-23 and the sensor's cost on the first computer (PB-17d) are still to be read there. The stand after cuts
    is on both computers (180 to 250 ms on the first). Black: 246 ms at the first shot, 134 ms at the end of
    row 19. Order suggested now: PB-18 with PB-14 first, PB-23 after a reading on the first computer. For PB-18: a stand of 230 to
    248 ms is under `FROZEN` (250 ms) and shows only as the pace's longest gap, so give the stand after a cut its
    own reading first, to compare before and after.
  - [x] **PB-23** (Kiva's three readings, 2026-12-10; Kiva's go, 2026-12-11) Heavy shots slow the whole page to 10 to 12
    frames a second on Kiva's computer, with or without the picture sensor: the 4K clip (row 1), rows 9 to 11 and
    the collages. Guess, not measured: each video frame is handed to the graphics card full size, with its smaller
    copies made anew. Plan: measure the hand-over by clip size first ("preview: draw" beside the clip's pixels).
    Kiva's idea (2026-12-10): "only use real size when rendering and the rest of the time just use enough size for
    the given preview". The export already reads the real files. The browser decodes a 4K file at 4K whatever the
    preview does, so: hand the card a frame no bigger than the preview's box; if decoding is the slow part, small
    preview copies of big clips (a bigger feature, its own decision).
    Kiva's rule for it (2026-12-10): "We need the system willing to take its time to do it right in the render": the
    video export keeps the real size and every frame, however long it takes; only the preview may be made smaller.
    Risk: a smaller preview must never reach the export (Kiva's rule above); nothing can be measured without the
    work PC's reading.
    Confirmed, on the work PC only (Kiva's reading, 2026-12-11): rows 1 to 4, 9 to 12, 18 and 19 at 7 to 8 frames a
    second against 25 to 32 on light rows; about 100 ms a frame behind on the graphics card; 28 freezes adding to
    3.1 s; the sensor costs 14 to 20 ms there.
    Built (2026-12-12): measured first, in the test browser, where the graphics card is the processor: a 4K frame
    handed over whole took 89 ms (9 pictures a second, the work PC's shape), four 1080p clips 23 ms; the smaller
    copies (mipmaps) were not the cost, the whole frame was. Now a frame bigger than it is shown is made smaller by
    the browser first, as wide as the preview shows it (steps of 64 px), and that is handed over: 21 ms for the 4K
    clip (30 a second), 8 ms for the four. The big preview copies it again, bigger. The video export is untouched
    (it never uses the preview's stage; rules.test.ts holds that). "preview: draw" now carries `px`.
    Left: Kiva's reading on the work PC (KP-12). If heavy rows are still slow there, decoding is the slow part:
    small preview copies of big clips, a bigger feature and its own decision.
  - [x] **PB-24** (Kiva's third reading only, 2026-12-10) The 4K clip stood still for the last 2.2 s of row 1. Seen
    once: reproduce before anything else.
    Reproduced (2026-12-11, /mnt/project-files/pb24/findings.md): the clip was waiting, its clock stopped while it
    still counted as playing (the reading's freeze ended only at the cut, and the clip never reached its end). In the
    test browser a 4K H.264 clip whose bytes came at 9.2 Mbit/s (it needs 11) gave the same picture; a CPU slowed 1
    to 8× never did (frames dropped, the clip ended on time). Likely the drive; a graphics card holding the decoder
    can't be ruled out here. Built (Kiva's Go): an edited clip off its row by over half a second is put back
    (screens/MediaPlayer.md), and "video: waiting" says how long and how much file was loaded ahead.
    Kiva's next work-PC reading: any "video: waiting" with `ahead` near 0 is the drive, plenty is the card.
    Was left: a collage with no turns gets no row time, so a clip in one that waits isn't caught up: PB-24a.
  - [x] **PB-24a** (Kiva's Go, 2026-12-12) A clip in a collage with no turns that waited for its file is put back on
    its row's time too: such a collage is handed the row's time (`at`, lib/previewhost), so MediaPlayer's catch-up
    applies to it as to a plain clip. Plain clips, collages with turns and the export are unchanged.
    catchup.spec holds it (a two-picture collage whose clip's file is held back 2.5 s).
  - PB-26 (Kiva's work-PC reading, 2026-12-11) Reversed clips inside heavy collages: row 11's snowplough never
    ran; row 18's coast, reversed, froze 1,659 and 801 ms. Cause for row 11: one key frame in 8 s, so going backwards
    decodes the whole clip first. Fixed: PB-26 above and BX-11 (a key frame every second).
  - [x] **PB-6** (Kiva's go 2026-12-10, plan 3 of the easy wins) Ask WebCodecs for the graphics card in the video export
    (`hardwareAcceleration: 'prefer-hardware'`, the browser's own choice as the fallback). Built: `tries` in lib/video.ts
    tries each format on the card first, then as the browser chooses, each on the three-frame trial. Measure on Kiva's
    computer (no GPU here).
    WebGPU is used only by the speech models, which already ask for "high-performance"; Chrome on Windows has long
    ignored that and used the GPU Windows gives the browser (Windows' Graphics settings can set it).
  - [x] **PB-7b** (was a second PB-7, renamed 2026-12-13, KP-29; found fixing flaky tests, 2026-12-10; Kiva's go the same day, plan 2 of the easy wins) The video
    Edit window's filmstrip (`drawStills`, lib/clipmedia.ts) and a video's frame in exports and collages (`picture`,
    lib/editmedia.ts) drew right after `seeked`: on a busy page the frame may not be there yet. They now wait for it
    as the row's still does (`onFrame`, `frameThere` in lib/preview.ts). Tested with frames made 300 ms late
    (`slowFrames`): both tests failed on the old code. A frame drawn usable but still the one before can't be told
    apart by the browser and is not caught.

### The big example (asked by the user, 2026-12-09: "the fanciest version for the example so that I can debug all of these changes on one big file that has all the edge cases")

Mock-up agreed 2026-12-09: https://claude.ai/artifact/DZZHadohUJHWF1WN32RpYh (the episode, the sealed app's download,
and a Settings section on the website).

- [x] **BX-1** The big example as a zip to download, unzip and open as a folder: "How the Water Cycle Works", 19 rows,
  NASA footage (public domain, CREDITS.md), collages of 3 and 4, every clip edit, a 4K clip, H.264, VP9 and a ProRes
  file no browser plays, a take on every row (two Outdated), comments of every kind, flags, a History of 14 versions
  with two branches and a join, a plan and a wiki. Made by `scripts/bigexample/build.sh` and published as a release by
  the "Big example" workflow; nothing in the app or the site (scripts/bigexample/build.md).
- [x] **BX-2** A "Big example" section at the bottom of Settings on the website: open it (fetched from the site, kept
  in this browser), Start over, Remove. The deploy puts the release's files beside the site. The sealed app shows the
  download steps instead.
- [x] **BX-3** Every row shows its own pictures (Kiva, 2026-12-10: "an awful lot of under next"): most clips were far
  longer than their row's take and ran on under the rows after them (row 12's 48 s clip hid rows 13 to 19). Each is
  trimmed to its row now; Kiva's pick kept one of each SB-20 choice: row 10 runs about 2 s under row 11, row 12 is cut
  (`clip stops`), row 16 waits for its wind. `build.test.ts` lays the script out with the real lengths and stops the build
  if a clip hides a row again.
- [x] **BX-6** Settings › Big example never opens it by itself (Kiva, 2026-12-10, mock-up
  https://claude.ai/artifact/Ex3ABDpZQdVfAHEn3zRVeF, "Go, build it"): Get (was "Open the big example") and Start over
  show their progress, then Open breathes until clicked. Start over with it closed seemed to do nothing (bug): it copied
  and fetched 150 MB with nothing on screen, then jumped into the example; now it runs in the section with Undo for
  10 s and a failure in red. With it open, Start over works in place as before.
- [x] **BX-8** No clip stands still before its row ends (Kiva, 2026-12-10, a priority: clips "too short for their
  speaking time" looked like a freeze). BX-3 had trimmed clips to each take less half a second, but the example's takes
  aren't cropped; each clip now lasts its take. Row 4 plays the waves at 1.5× (4× of a 12 s shot can't fill 7.4 s),
  row 18's snowfall and coast at 1.5×, and the 4× moved to row 12's Harvey rainfall, which still stops at the row's end.
  Only row 5's waves end before the line (3 s of 4.6 s), to show that once (Kiva: "only do that once to show it
  off"). `build.test.ts` stops the build if any other clip ends more than 0.1 s before its turn, or if row 5's no
  longer does.
- [x] **BX-5** Each clip of the big example sits inside one shot (Kiva, 2026-12-10, "Go: all six clips + a guard"):
  six clips started or ended on another shot (sea-and-sun's waves, coast repeating row 4, misty-lake, the forest
  clips, the snowplough). They start where the cuts allow now (clouds-over-forest is 11.5 s, as its shot is 11.9 s);
  row 5's crop is `crop 10% 25% 80% 45%` on the waves. `media.ts` runs ffmpeg's scene filter (above 0.3) on every
  clip it makes and stops the build if a cut falls inside (`scripts/bigexample/cuts.md`).
- [x] **BX-4** In the big example, Feedback starts with "Cover the script's words and names" off and "Say which
  script" on, since it is public (Kiva, 2026-12-10); other scripts keep covered and unnamed. A tick changed stays
  until Feedback is closed.
- [x] **BX-7** A new big example reaches the site by itself (found 2026-12-10, built 2026-12-10): a change to scripts/bigexample/ runs
  Deploy and Big example at once, and Deploy finishes before the release exists, so someone has to run Deploy again by
  hand. Built as agreed: once Big example publishes a release, it starts Deploy itself (`gh workflow run`, with
  `actions: write`; a run started by the workflow's own token is allowed to start another). Nothing runs when no
  release was made. No library: one step in the workflow.
- [x] **BX-10** The big example's clips named for what they show (Kiva's go, 2026-12-11, plan 3 of
  tonight-more/plans.md): sea-and-sun is surf-on-the-beach, misty-lake winter-lake, wind-in-the-forest
  wind-over-the-valley, snowfall snow-on-the-sign. snowfall held three shots (a street sign, the crossing sign from
  0:13.2, a branch from 0:18.6): it is now the crossing sign alone, 5 s, and row 18 plays it at 0.75× (a single shot
  can't fill 6.5 s at 1.5×), so it runs 6.7 s as before. BX-5's guard missed both cuts: soft cuts between grey, snowy
  shots scored 0.19 and 0.29, under its 0.3; it stops at 0.15 now (single shots stay under 0.1), and every clip passes.
- [x] **BX-9** Deploys that time out (found 2026-12-10, Kiva: "a huge issue that needs fixing, not just raising the
  timeout"). Every merge published the whole site again, 420 MB: about 340 MB of speech models and the big example,
  which change only with a new pin or release, beside a few MB of app. GitHub's publishing step took 0.5 to 6.6
  minutes and twice ran past its 10-minute limit. Built (Kiva's pick, 2026-12-10, option 1 of 3): the models and the
  big example are on a second GitHub Pages site, https://p2p-files.kivamccr.xyz/, from the repo
  kiva-mccr/p2p-script-studio-files, whose Publish workflow runs this repo's scripts every hour and publishes only
  when the pins or the newest big example change (src/lib/filesite.md, scripts/filesite.md). The app's policy allows
  that one address (and the For IT page says so); the deploy carries only the app and checks first that the files
  site has the pinned models; the live check covers the files site. BX-7's start of Deploy after a new big example is
  gone: the files site picks it up within the hour. No library: GitHub's own Pages actions.

### Smooth tab switching (asked by the user, 2026-12-10: "most of the slow is actually the feeling of swapping between tabs, like the transitions and resets between different screens don't feel completely smooth")

Measured first (240 rows, the processor slowed 4×): back to Write rebuilt every row (about 0.6 s, a frozen frame of
up to 0.65 s, then 3 to 9 jumps over 1.5 s while heights settled); Review and History first save and check History,
about 1 s on a drive at 150 ms a call even with nothing typed. Plan agreed overnight ("feel free to build this
overnight according to your recommendations"); no library fits (Svelte has no keep-alive; it is an attachment).

- [x] **TS-1** Write stays alive while another tab is shown (lib/aside.md): its elements are moved out of the page and
  put back, with its own row window (paused meanwhile). Back to Write lands exactly where you left it in one move, no
  row drawn again; slowed 4×, the longest frame went from 420-670 ms to 200-280 ms (the timeline, drawn again).
- [x] **TS-2** Review and History open at once when nothing changed since the newest History entry (`leave()` stops
  once the save is done; before, each switch listed History and read script.md, about 1 s on a slow drive).
- [x] **TS-3** Resting the pointer on a script in the list starts reading it (the user's pick, 2026-12-10;
  lib/readahead.md), and opening reads script.md once instead of twice. On a drive at 150 ms a call, opening went
  from 1.4 s to 1.0 s, 0.9 s after a rest.
- [x] **TS-4** Pictures are made once and shared by every view (Kiva, 2026-12-21: "the reloading of assets between
  views seems unoptimized", picked "Both of those", then Go; lib/madepics.md, quick-lru): back to Write from Review,
  Assets or History, Assets again, and the Storyboard opened again show the same pictures, none read or decoded
  again (each switch had made new ones, 0.2 to 0.5 s in the example). Freed when the script is left.

### The roadmap updates itself (asked by the user, 2026-12-11: "Has anyone built a tool to make roadmaps and history updates easily visible but take less context?" and "Can we also show values and charts?")

- [x] **RM-1** Each merge's size in `tally.csv` (scripts/tally.md): Speed's save job adds files, lines, functions,
  tokens, sensors and the PR's title to the `speed-readings` branch, beside the speed readings, so no thread types
  them. The roadmap page itself (Next, Now, News: Kiva's plans) stays out of this public repo, in the project's
  shared folder, and draws its charts with Chart.js (the user's picks, 2026-12-11).
- [x] **RM-2** What shipped, on GitHub (the user, 2026-12-11: "any way that I can see this roadmap in github"; picked
  a GitHub page of shipped work): Speed's save job writes the `speed-readings` branch's README.md
  (scripts/readings.md), the newest merges with their PR titles and Mermaid charts of the app's size and speed. Public,
  so no plans.
- [x] **RM-3** A better GitHub page (the user, 2026-12-11: "where are the roadmap steps??? and the charts look mid";
  picked step names only and Vega-Lite images): the README shows the steps being worked on and next (names only,
  from the private plan, published by the roadmap folder's sync; a step drops off once a merged PR names its ID),
  then the merges, then charts drawn by Vega-Lite (scripts/charts.md) with the size running from the rebuild's
  start (scripts/tally-before.csv).

### Rebuild less later (planned 2026-12-11, /mnt/project-files/rebuild-less/plans.md; Kiva's go on each)

- [x] **RL-1** One way to get a video's frame (lib/frames.md): the row's still, the Edit window's filmstrip and the
  export's video pictures are decoded by Mediabunny's `CanvasSink` (already the export's and reversed clips'
  decoder, MPL-2.0) instead of seeking a hidden `<video>` and waiting for `seeked`; the seek is kept only as the
  fallback where WebCodecs can't decode. web-demuxer with raw WebCodecs (more of our own code) and ffmpeg.wasm
  (about 30 MB) were looked at. Tests: clipedit, editexport (now checking the collage's video half has a picture) and
  previews, each with and without WebCodecs (`noWebCodecs`), passed three runs over at 4 and 8 workers.
- [x] **RL-2** A lasting playback guard in CI (tests/e2e/playguard.spec.ts): a five-row script (a cut clip, a photo, a
  video, a reversed clip, a collage of two; 720p clips with noise, so seeks and decoding take time) plays through
  with the picture sensors on, and black, the stand after cuts, the reversed clip's stand, late cuts and Play's start
  are held to ceilings about twice the worst of five CI runs. Undone, PB-21 read black 127 to 138 ms (ceiling 60) and
  PB-25 a reversed stand of 222 to 258 ms (ceiling 100), every run. PB-18's stand no longer comes back in the test
  browser with its fix undone, so pictures.spec's PB-18 test stays its guard. Play's ceilings were tightened once
  PB-15 landed (600 to 400 ms and 1,300 to 700 ms, from six CI runs). No library: Playwright and our own sensors.
- [x] **RL-3** Timeline.svelte split (894 lines to 306), nothing on screen changed: the open drawer's tracks are
  TimelineTracks.svelte, the strip TimelineStrip.svelte, and the playhead (lib/playhead.svelte.ts), the tracks' scroll
  and follow (lib/timelinescroll.svelte.ts) and what the preview shows (lib/previewhost.svelte.ts) are classes the
  Timeline makes, as CR-6 split the Editor, so they outlast folding as before. Each has its note. Checked by pictures of
  the timeline in 13 states (open, a block picked, hover, zoomed, scrolled, the playhead dragged and dropped, folded,
  the folded strip hovered and dragged, Review folded and open) identical to the pixel before and after, and the
  timeline, playback, scroll, cover and tour specs. No library applies (code layout only).
- [x] **RL-3a** (Kiva's Go, 2026-12-11; found by RL-3's review, as old as the drawer) The drawer folding during a playhead drag
  (the tour, or the scroll-up auto-fold) leaves the drag held, so the playhead and preview stay at the dragged time
  until the next drag; and the tracks' `fit` and view box read sizes as they are made (screens.md, AR-10d), now on
  every unfold. Both are a few lines now that the scroll and the playhead are their own classes.
  Risk: low; only the tour and the scroll-up auto-fold reach it. Done: the drawer folding or opening mid-drag ends the
  drag there as a let-go (lib/playhead.svelte.ts), the tracks are measured in a ResizeObserver's first call.

### Better equations (asked by the user, 2026-12-11; mock-up https://claude.ai/artifact/Uh9UfwNrtLYA17e6Nes6C1)

- [x] **EQ-1** Two helpers in Settings › Helpers, both on until switched off, each with working Off and On pictures:
  "Type equations visually" (on: the equation the caret is in opens in MathLive's field, MIT, pinned 0.111.4, with its
  symbol keyboard, loaded only when first needed; off: a live KaTeX preview of the code under the cell) and "Start
  equations from a sample" (on: ∑ Equation, just above the typed-in cell, offers a fraction, a power, a root, Greek, a
  reaction and units; off: it adds an empty one). Chemistry and units (KaTeX's mhchem, `\ce` and `\pu`) in Write,
  Review, History, Print, the wiki and the plain text over the video. Kiva's extras: a broken equation gets a red wavy
  line everywhere and Review says why ("a brace is missing"); colour a term with one of four app colours, saved as
  `\textcolor`. script.md keeps plain `$…$` (lib/equations.md). The editor sits in a strip
  under the cell rather than inline in it, as the cell stays one text box. Still open: real equations over the video.
- [x] **EQ-2** Real equations over the video (Kiva's go, 2026-12-11, "as its own step"): the on-screen text over the
  timeline's preview draws `$…$` with KaTeX as Review does (chemistry, units and colours too), and the exported video
  draws each as a picture (KaTeX drawn to a canvas by modern-screenshot, both already in the app; lib/texpicture.md).
  plainTex stays the fallback: before KaTeX loads, for an equation it can't read, or if the picture fails. No new
  library (MathJax's SVG output was the other choice: a second renderer that would look unlike Review).
- [x] **EQ-3** The equation box (the user's report, 2026-12-14): MathLive's ☰ menu closes on Esc (staying in the
  equation), a second tap on ☰ and a click in the equation, not only a click well away from it; its symbol keyboard no
  longer covers the row (the script scrolls up until the equation sits above it). ∑ Equation puts in an empty
  equation straight away: "Start equations from a sample" and its pop-up went (the user's pick; MathLive's ☰ menu has
  Insert). Settles EQ-1's two helpers down to one.
- [x] **EQ-4** No spelling or grammar squiggles on the `$…$` code in a Dialogue or On screen box while it is typed in
  (the user, 2026-12-14). Done by SP-1a: our own spell check never looks at an equation's code.

### Our own spell check (asked by the user, 2026-12-14: Edge's squiggles in our boxes couldn't be clicked, "I would rather use ours"; mock-up https://claude.ai/artifact/74PbNpdVP8Kv4vyXxaBN2F)

The app had no spell check of its own: every squiggle was the browser's. The user's picks (2026-12-14): spelling
only for now; added words go in the script's shared word list; Go.

- [x] **SP-1a** Write's Dialogue and On screen boxes (and Send back's note): Harper (Automattic, Apache-2.0, on this
  computer, offline; about 8 MB downloaded once) underlines misspelled words while a box is typed in; a click on one
  opens a card with up to three fixes, Ignore (this tab) and Add to the script's words (`.studio/words/`). The
  browser's own check is off in those boxes once ours runs. Equation code, citations and link addresses are never
  underlined (EQ-4). Settings › This computer › Spelling: British (default), American, Australian or Canadian.
  Library check: Harper (picked: maintained, offline, suggestions, dialects), nspell + Hunspell dictionaries (last
  release 2022), typo-js (dictionary only, slow suggestions), LanguageTool (needs a server).
- [x] **SP-1b** The same in the Markdown boxes (CodeMirror, lib/livemd.ts): Planning, a comment, a reply and the
  wiki. `[[Page]]` links, code, file lines and front matter are never underlined. A wiki page is the whole team's, so
  its card has Ignore but not Add to the script's words.
- [x] **SP-3** American spellings accepted too (the user, 2026-12-30: "we should have english versions of the words on
  there too"; mock-up https://claude.ai/artifact/Eo7tUP8mw2CWudM7XvVh27). Built: "British and American English" is a new
  first choice in Settings › This computer › Spelling and what everyone gets unless they picked one; a word is
  underlined only when both call it wrong. The user picked it for everyone, over British staying the default. Still
  Harper, nothing new to download.
- [?] **SP-2** Grammar too (Harper's other rules), as a Settings switch. The user picked spelling only for now.

### Helpers pass (the user, 2026-12-11: 29 objects gone through in a table, https://claude.ai/artifact/C8R9WH421bBs52HV5BzKN8; ten ticked, each tried in its own working mock-up and agreed before building)

How helpers work is Claude's pick unless high risk; the look is the user's, from the mock-up (the user, 2026-12-11).
One PR each, in this order.

- [x] **HP-1** A ⋯ on things that have a menu (mock-up https://claude.ai/artifact/MhkcGstbeqCUbZvrvqb5Hq, "Looks
  right"). On the thing under the pointer (a row, a file, a timeline block, a comment card: whatever lists actions,
  lib/acts.md), in its top right corner; a file's line is too low for that and has its own buttons at that end, so
  its ⋯ sits just past it. A click opens the menu a right-click opens, and the menu's last line says
  "Shift+right-click: the browser's menu". One button for the whole app, in screens/ActMenu.svelte, so a new thing
  with a list gets it with no more code. No library: it rides on the Bits UI menu already there. Helper `dots`, on
  until switched off, with its two working pictures in Settings › Helpers.
- [x] **HP-2** Keys under the row you type in (mock-up https://claude.ai/artifact/LfgNAAZNgrdxLf43ZBxMox, "Looks
  right": key caps with a word each, in the row's own space, steady while typing). One grey line (new row, move, row
  to row, delete) under the Write row whose text box has the cursor, in the row's bottom padding so no row moves;
  the keys are read from the shortcuts, so a changed key shows changed. Shown by CSS alone (`:has(textarea:focus)`):
  nothing runs as the cursor moves. Helper `row-keys`, with two working pictures in Settings › Helpers, one over the
  other. No library (screens/RowKeys.md).
- [x] **HP-3** "Drop here" on every Images & files cell while a file is dragged over the page (mock-up
  https://claude.ai/artifact/M5DjuuiRZKNx7BZwSnspCs, "Looks right": dashed, the one under the pointer solid).
  Done 2026-12-11: the `drop-cells` helper (screens/FilesCell.md). Off, only the cell under the pointer shows.
- [x] **HP-4** "Hold to move" beside the ring, and the row's grip faint on every row (mock-up
  https://claude.ai/artifact/4iJTszApWDexpKMZbfUqjM, "Looks right"; on AR-7c's grip and hold).
  Done 2026-12-11: the `row-hold` helper (screens/Lift.md, screens/WriteRow.md). The words are a row's or a section's, not a file's.
- [x] **HP-5** A ▾ on the speaker and "Type a letter to pick" atop its list, starting off (mock-up
  https://claude.ai/artifact/PERw4q16tqUZ22KbGf56jv), and "Wheel zooms · Shift+wheel scrolls" beside the timeline's
  − + (mock-up https://claude.ai/artifact/51Q4JFPknsPeQhqwLem8Ph). Both "Looks right".
  Done 2026-12-11: the `speaker-list` helper, the first that starts off (what is switched on is kept in
  `helpers-on`, lib/helpers.svelte.md), and the `wheel-zoom` helper, whose words take only free room on the
  timeline's line. The wheel's two pictures sit one over the other in Settings: side by side the words had no room.
- [x] **HP-6** Learning mode (mock-up https://claude.ai/artifact/XFjWtZgDVsENXSiC67uNfm, "Yes, with these
  numbers"): a sign fades once its gesture has been used 3 times and returns after about two months unused; the
  welcome returns after 7 days away in the first week of use, 30 days after a few weeks, never after months. A helper
  switched off by hand stays off. Kept in this browser only.
  The signs' half is done (2026-12-11): the `learning` helper atop Settings › Helpers with its two working pictures,
  each helper's gesture counted where it happens, worked out as the app opens (a sign never vanishes under the
  pointer), a faded helper named under its switch (lib/learning.md, lib/helpers.svelte.md). The first and last day
  opened are kept from now on; the welcome's return was built with the welcome itself (HP-7: `welcomeBack`;
  "months" read as 60 days of use or more).
- [x] **HP-7** The first-open welcome (mock-up https://claude.ai/artifact/UoNmEWwQrZPFUYrLCei2vy, "Looks right": a
  small card, bottom right, never blocking): Take the tour, Meet the helpers, Turn helpers off; the same three in the
  example's bar; one switch for all helpers atop Settings › Helpers, with Undo.
  Done 2026-12-11 (screens/Welcome.md): the card on the first open and, with Learning mode, as "Welcome back";
  Take the tour opens the example and plays the tours from anywhere; Turn helpers off / on in the card and the
  example's bar, with an Undo bar; "Helpers on / off" atop Settings › Helpers, each switch grey with its tick kept.
  "Meet the helpers" joins the card and the bar with HP-9, which builds it.
- [x] **HP-8** A helper's first-time intro (mock-up https://claude.ai/artifact/3BPw1VHVzixcNZxUEyqy1T, "Looks
  right"): once, for a helper the tour has not introduced; the sign ringed, a card, the gesture shown; gone on "Got
  it" or when the gesture is done; "Turn this helper off…" opens Settings › Helpers with it and Learning mode lit.
  Done 2026-12-11 (screens/Intro.md, lib/intros.md): eight helpers introduce themselves (not "Drop here", whose sign
  shows only mid-drag), one per opening. Simpler than the mock-up in one way: a pointer glides to the sign and taps,
  but the small plays (a menu opening, a block widening) are not built. No library: driver.js and Shepherd are made
  for blocking step sequences.
- [x] **HP-9** Meet the helpers, the tour's optional last part (mock-up
  https://claude.ai/artifact/4ya8CvZ2UnPZSkbn9yTjN2, "Looks right"): an offer on the tour's last card, one card per
  helper that is on, ending on Settings › Helpers.
  Done 2026-12-11 (screens/Tour.md, lib/tour.md): the link on every tab's "Your turn" card, a button on the welcome
  and a link in the example's bar; the mock-up's eight cards and words, plus one for the speaker list when it is
  switched on; each sign ringed with a pointer on it; "Turn this helper off…" opens Settings at that helper and
  closing it returns to the card; a helper met here does not introduce itself again. It plays on Write, in the
  example. Simpler than the mock-up as HP-8 was: the pointer taps the sign, the small plays are not built. The
  pencil's card rings a link's pencil in Images & files (the script's own name has none). No library, as HP-8: the
  part is nine lines of steps on the tour already there. The helpers pass is complete.
- Parked by the user as "Helpers, later pass" (come back to it in a long time): Feedback's picture (a quick
  animation on first open), teleprompter keys, play keys, row tools faint, a ▶ by every row number, paste a whole
  script, quoted words, the citation mark, Esc on a take, double-click in Reuse a file, comment card keys, a block in
  Review, the ruler and playhead, the folded bar, a word's cut, the preview window, the plan; and two features with
  no intro: Ctrl+wheel in the clip picture's key line, ticks on the timeline.

### Side panels as tabs that dock (asked by the user, 2026-12-11: "a tab management system for planning comments and wiki, that way you can see more of them at the same time… grab the tab and drag it out it can lock to the left side of the screen and then they meet in the middle over the script")

- [x] **DK-1** Planning, Comments and Wiki dock left or right (mock-up
  https://claude.ai/artifact/XrZHQqoLkzz337eGDyxayy; the user picked C, "Between, plus grow to the middle", fixed
  widths with no new library, and "the order should always stay the same on either side, planning then comments then
  wiki"). Built so (2026-12-11, lib/docks.svelte.md, screens/SideDock.md): a tab carried out of its panel, or off the
  window's edge when folded, docks on the half of the window it is dropped on; "Move to the left / right side" on its
  right-click menu does the same. Each side folds and opens by itself and has a ⤢ that grows it to the middle over
  the script (before, only the wiki opened wide, to 720 px). With a panel open on each side, Write folds columns for
  now to fit (Images & files, then On screen, then Speaker), never remembered. The timeline's drawer starts where the
  left side ends. Review's Planning docks the same way. Libraries: dnd-kit, already in the app (Lift), for the carry;
  Dockview (a full docking system, far more than three tabs need) and PaneForge (only for dragging a width) were
  looked at and left out; golden-layout is unkept since 2022.
- [x] **DK-2** A moved tab takes on the state of the side it lands on (the user, 2026-12-11: "if you drag an open
  window over to a closed bar it should close too… and vice versa"; a five-line plan, "Go, build it"): dropped on a
  folded side it joins the tabs on the edge and the side stays folded; on an open side it is shown; by drag or by the
  menu alike. A side with no tab yet opens; a tab put down on its own side changes nothing. Done 2026-12-11.
- [x] **DK-3** A half-typed reply survives the move (the user's go, 2026-12-11): a reply or an edit being typed in
  a comment card, with its files, is back in its box after the Comments tab is carried or sent to the other side, or
  its side is folded and opened (lib/typed.md; in memory, for this visit). Done 2026-12-11.
- Ideas from DK-1, unranked: drag a panel's edge to set its width (PaneForge, MIT); two panels stacked on one side; a
  helper (a sign and a Settings picture) for the tab drag.

### Lessons from comments (asked by the user, 2026-12-11: "add an option to save a comment to the wiki to later train an LLM to give feedback and prevent repeat mistakes")

- [x] **WL-1** Save a comment as a lesson (mock-up https://claude.ai/artifact/LSTYut2JbKoWmNjSeMiYBY; the user picked
  one page per lesson, the lesson asked for and needed, the bookmark on every comment open or done, names kept, and
  for the icon "bookmark regular when unselected, bookmark with + when selected"). Built so (2026-12-11,
  lib/lessons.md, screens/LessonSave.md, docs/wiki.md#lessons): a grey bookmark before each card's time (not after
  it: the ⋯ helper sits in the corner), and "Save as a lesson" on its right-click menu, open a window for the lesson;
  Save writes `wiki/Lessons/<name>.md` with one-line front matter and the row (as shown), comment, replies and how it
  ended; the bookmark turns blue with a + and opens the page in Write ("Open the lesson" on the menu). No library:
  the front matter is the app's own one-line kind (yaml and js-yaml are kept but more than this needs; gray-matter and
  front-matter have had no release since 2023).
  Then, with LM-1's live box, a lesson's front matter showed on top of its page: hidden like the title line (2026-12-11).
- [x] **WL-10** Rules for the rules (the user, 2026-12-30: "take the rejected and approved comments and allow the user to
  use an agent to improve the prompt based off that data, rules for the rules, ya know? Allowing a cycle of self
  improvement"; mock-up https://claude.ai/artifact/JQQnJzZ8RpWbYHFvuoo8bq; picks: how rules are written, not
  screening's prompt too; left unticked is turned down, over a tick and a cross; a folded line under Update the
  rulebook, over a third tab). Built so: every suggestion's fate is kept with the update (`.studio/rulebook/`), with a
  "Why not?" that can be skipped and "None are right"; the folded line copies them, and the ticked answer goes to the
  wiki page "Rules for the rules", which the rulebook's next copy follows. Libraries: prompt optimisers (GEPA, Promptim)
  are Python and call a model themselves, so the app's own copy and paste.
- [x] **WL-9** Reword a suggested rule in the rulebook's tick list (the user, 2026-12-30: "an option to edit the rules in
  the tick list", "like double click to edit"; mock-up https://claude.ai/artifact/DvejxfHPRao7FUPvRjjeg5; picks and Go the
  same day: an edited rule ticks itself; "Not when" is "a dropdown with the common options and then a write in custom
  space"; hovering "from 3 comments" shows them). Built so (screens/BookChange.md): double-click, F2 or the pencil, Put
  back for the assistant's words; the dropdown has five common exceptions (Claude's, for the user to change:
  `EXCEPTIONS` in lib/rulebook.ts) and the rulebook's own. Libraries: the Svelte ones for editing in place had their
  last release in 2019 and 2020, so the browser's own text box, dropdown and popover.
- [x] **WL-8** An assistant's answer pasted as one block (the user, 2026-12-30: "some agents like giving everything as one
  block where I then have to go in and and lines before every single "NEW""; Go the same day, for both paste boxes).
  Only the first change or flag of a block was read. Now each NEW, CHANGE and ROW starts its own, wherever it sits; the
  pasted text stays as it is (lib/assist.md, `entries`). No library: the answer's form is the app's own.
- [x] **WL-7** Say whether a lesson applies, and why (the user, 2026-12-29: "a way to say the lesson does or doesn't
  apply and why so it can be used as data to get better"; mock-up https://claude.ai/artifact/DMNi2qzTWGxycS33WNs23u;
  picks: one line you can skip, over ready-made reasons and a required one; the card stays until the row is fixed, over
  folding away). Built so: Applies beside Doesn't apply on every card under Past lessons, kept in `.studio/prescreen/`
  for everyone. The next copy for the assistant says what applied, what didn't and why, here and in other scripts; the
  rulebook's update takes each answer with a reason as a review, so it can lead to a "not when". Never who said it.
  Libraries: feedback tools (Langfuse, Label Studio) need a server, so the app's own shelf and cards.
- [x] **WL-6** A team rulebook the assistant keeps up to date (the user, 2026-12-29: "research and experiment internally to
  figure out which methods of recording and learning from comment and revision data work best for creating a ever
  improving assistant system"; research and experiments https://claude.ai/artifact/SmfXoo2dozSY6h3DBjJYAV, mock-up
  https://claude.ai/artifact/GbkkqwCUVqdKvhVRweGUJk; picks and Go the same day: learns from every script in the folder,
  each change ticked before it is saved). On made-up scripts a rulebook caught 25 of 25 planted slips, bookmarked lessons
  14. Built so (lib/rulebook.md, screens/AssistantBook.md): Screen with an assistant's second tab copies the wiki page
  "Team rulebook" and every comment ended since the last update; the answer's NEW and CHANGE lines are ticked and
  saved to the page, with each rule's raised and set-aside counts, and screening reads it. The brief now says never to
  flag quoted words. No library: the copy-and-paste window, picked pages and the plain-line reader were already there.
- [x] **WL-5** Learn from the assistant's notes (the user, 2026-12-28: "they need to be able to be learned from just like
  comments"; mock-up https://claude.ai/artifact/32D35Rr7dDLETnUhEwjnzx; picks and Go the same day: bookmarked notes and
  used swaps teach, "Doesn't apply" is remembered in every script, resolved notes fold under Resolved). Built so
  (lib/notelearn.md, screens/PastLessons.md): Resolve and a comment's bookmark on each note, and the next copy says what
  was set aside (the newest 30 from other scripts). No library: comments' own lesson window, pages and matching.
- [x] **WL-4** Discard the assistant's notes (the user, 2026-12-28: "a way to discard all the past lessons that way someone
  can go add them again later with whatever updates"; mock-up https://claude.ai/artifact/2gJwa1pJjYsrxtvgqy8MmW; picks
  and Go the same day: only the assistant's notes, the button at the top of the opened list). Built so
  (lib/screening.md, screens/PastLessons.md): one press clears the script's pasted notes for everyone, with Undo; the
  app's own matches stay. Nothing is deleted: an answer with no notes is written. No library: the app's own Undo and
  `.studio/` records.
- [x] **WL-3** How lessons show (the user, 2026-12-28: "Could we rework how lessons show?", "what about inside the
  lessons?"; mock-up https://claude.ai/artifact/87SKuMBD5ZQ248VnXcafsB; picks and Go the same day: the newest three, a
  click unfolds it in the list, its page like a comment card, rules with no comment as one list page). Built so
  (screens/LessonList.md, screens/LessonView.md, lib/lessonread.md): the lesson files are unchanged; which pages count
  as rules is WL-2g's own list. No library: the page's shape is our own.
- [x] **WL-2e** Past lessons mark the words they are about (the user, 2026-12-28: "past lessons from the assistant need to
  highlight what they are concerned about"; mock-up https://claude.ai/artifact/2efTxNmzTW295efknNZ4g1; picks and Go the
  same day: blue with a dashed line, every card's words while the list is open, the clicked card's stronger). Built so
  (lib/notemarks.svelte.md): in Dialogue and On screen and on the card, for the matches by words too; a note on a whole
  row gets a line at the row's edge. No library: the browser's CSS highlights, as the comments' marks. The same line in
  Review's comments, WL-2e's other half, is an idea on ROADMAP.md.
- [x] **WL-2g** Wiki pages in Screen with an assistant (the user, 2026-12-28: "add an option to include wikipages for
  wording rules or a style guide"; mock-up https://claude.ai/artifact/P65Y8Uz8v1mZGrvrRRuFBC; picks and Go the same
  day: an Add a page button, remembered for everyone in the folder; then "these could be treated as lessons just
  without the relevant comment"). Built so (lib/screenpages.md, screens/AssistantPages.md): picked pages show as chips
  in the window, and each item of their lists is copied as a lesson with its own code, so a note names the rule and
  opens its page. Picks are kept in the picked folder's `.studio/screenpages/`. No library: the wiki's own page list
  and Markdown reading.
- [x] **WL-2f** Screen with an assistant, by copy and paste (the user, 2026-12-26: "seems really helpful", "we do have
  approved LLMs at work", "NO WRITING", "suggestions sometimes, but full out writing, hell no"; mock-up
  https://claude.ai/artifact/HevxzPWTSBoRy3JRYdpp5h; picks and Go 2026-12-28: the answer as cards under Past lessons,
  swaps of 8 words at most). Built so (lib/assist.md, lib/screening.md, screens/Assistant.md): Export / Share ›
  Screen with an assistant… opens one window. Copy puts the script's rows, the lessons and accepted suggestions, the
  brief (the wiki page "Screening guide", or a built-in one) and the instructions on the clipboard, for the person to
  paste into an assistant their workplace has approved; speakers' names only when ticked, never who commented. The
  pasted answer is read as plain words, line by line: flags show as cards "from the assistant" under Past lessons,
  a swap over 8 words is left out, and nothing on a card changes the script. Kept for everyone in
  `.studio/screening/` (the newest answer shows); Doesn't apply and Undo as WL-2a. The app itself still sends
  nothing. Not as the plan said: one menu item and one window with both steps, not two items. No library: the
  browser's clipboard, and a line reader of our own (an answer format of ours, nothing to reuse).
- [x] **WL-2a** The pre-screen, by words (WL-2's first step; options https://claude.ai/artifact/KVPLKq6Y9ARoGhiisULMAB,
  mock-up https://claude.ai/artifact/3kDfH3y1623JeKp1yikPBB; the user picked, 2026-12-25: match lessons by words, learn
  from saved lessons plus accepted suggestions, keep everything in the folder, show it folded in the Comments tab).
  Built so (2026-12-25, lib/prescreen.md, lib/pastlessons.svelte.md, screens/PastLessons.md): Write's Comments tab gets
  one folded line under the comments, "Past lessons · 3 may apply", when rows share words with a lesson in
  `wiki/Lessons/` or with a suggestion accepted before in any script of the folder. Each card names the row, the
  lesson, the words matched and the script it came from; Open lesson opens its wiki page, Doesn't apply sets it aside
  for that row for everyone (`.studio/prescreen/`, with Undo). No AI and nothing leaves the folder. Library:
  MiniSearch 7.3.0 (MIT), fetched when first needed. Not built from the mock-up: the matched words tinted in the row.

### Live Markdown editing (asked by the user, 2026-12-11: "live markdown editing support, with a preview code view mode, but like I want stuff to update")

Mock-up https://claude.ai/artifact/CTZhEBTeBGanW7u5gwD6AU. The user picked B, "one box, marks where you type" (over A,
side by side), on the wiki, the Planning notes and comment boxes. Libraries: CodeMirror 6 (MIT, its Markdown language
on @lezer/markdown) for the box; looked at and left out: Milkdown, Tiptap and Toast UI (WYSIWYG editors that write the
Markdown back their own way; Toast UI unkept), carta-md (side by side only, its own renderer), ink-mde (no release
since 2024). Write's cells keep their own field (they already show marks only while typed in).
- [x] **LM-1** Wiki pages (2026-12-11, lib/livemd.md, screens/MarkdownBox.md): the page is one box, formatted, and the
  line the caret is on shows its Markdown; Edit and Done are gone. Headings, bold, italic, strikethrough, underline,
  links, `[[Page]]` (a click follows it), equations (KaTeX), lists, tick boxes (a click ticks and saves), quotes, code,
  and `![[file]]` pictures and calculators drawn in the box. CodeMirror is fetched the first time a box shows (about
  90 KB gzipped), never with the app.
- [x] **LM-2** The Planning notes as the same box (2026-12-11), in Write and Review: no more shown-then-typed swap
  (AP-71's click-to-type, placeIn, gone). Its list buttons stay above the box; Enter, Backspace and renumbering are
  lib/format.ts's own (AP-29: one Ctrl+Z now takes back a change and its numbers); Ctrl+B, I, U, K format. The
  floating Bold/Italic toolbar of Write's cells is not in the box (keys only).
- [x] **LM-3** Comment boxes as the same box (2026-12-11): a new comment, its reason, a reply, and editing a comment
  or reply. A suggestion's new words stay a plain box (they are the script's words, not a comment). Comments and
  replies are shown formatted (NoteText), the reason in one line (toHtml).

### A new UI style (asked by the user, 2026-12-11: designing a new style elsewhere, "prepare for stuff to land when I am done")

- [x] **UI-1** One token layer, nothing visible changed (2026-12-11, the user's pick: colours, type, corners and
  shadows; spacing left as it is). src/tokens.css holds every colour (the named roles, then 173 by family, lightest
  first, keeping the exact values the screens wrote out), type size, corner and shadow; the screens, app.css,
  menu.css and lift.css use only var(--…), and rules.test.ts fails a value written by hand. The 17 screens were
  pixel-identical before and after. A style brief for the style chat: /mnt/project-files/ui-style/style-brief.md.
  Left by hand: SVG fill attributes, canvas and video drawing in lib/ (no var() there), the monospace and print
  fonts. Risk: a screen the 17 pictures don't show uses a token wrongly; each token keeps its old value, so only a
  typo could show.
- [x] **UI-2** The standard landed (2026-12-12, the user's pick: "centralizing, refining, and defining a style and
  standard" from the look as it is, fiddling with the look after). The design system "P2P Script Studio"
  (https://claude.ai/artifact/2uY4N9QarQZBZE4acQjfoD) is the reference: its README says where each role goes, its
  "Landing the standard" section is the map used. src/tokens.css went from 173 shades by family to about 45 roles
  (surface, tray, faint, ink-2, accent-tint, flag-tint, …); 655 uses in 107 files renamed by script; type sizes 9,
  10, 11.5, 15 and 20px gone (nothing under 11px), corners from 15 to 5 plus pill and round, shadows from 21 to 6;
  the right-click menu and the bar's menus are one style; window titles 18px; weight 700 only for the script's own
  bold. Inter now comes from the site (@fontsource-variable/inter 5.3.0, OFL), the app mounting once it is ready.
  Kept apart on purpose: the edit preview's two greens (added-line), the fold button's hover. Every screen's picture
  changes by under 2% of its pixels. rules.test.ts holds tokens.css to roles. Left: the timeline's peach mark is now
  amber (flag-line) and the recording block danger red, to look at when fiddling.
- [x] **UI-3** The top bar's state joins the title (2026-12-12, Kiva's pick of board C,
  https://claude.ai/artifact/Gsmd3BcAquLswLMnt3pWCR): under the script's name, one grey line reads "● In review ·
  4 weeks · Saved · 0:23/0:28"; the green pill on the right is gone, and every button stays. Kiva on board B: "too
  much essentially gone, so much less info and functionality": minimal, never at the cost of what people use.
- [x] **UI-4** Speaker joins the dialogue (Kiva's go, 2026-12-13; board B of the row mock-up,
  https://claude.ai/artifact/7eirSxBfyS9Xy7oKSZ38tC): Write has no Speaker column. Write and Review name the speaker
  above the dialogue, small capitals with their dot, where a named speaker starts and on a section's first row
  (lib/whoshown.ts); nothing for the narrator, and no one in a script with one voice (Kiva: "when there is only one
  speaker it should not display"). In Write the name shows on any row on hover and opens the list as before.
- [x] **UI-5** ⋯ and ? look alike (Kiva, 2026-12-12: "3 dots and the ? have different styles"; 2026-12-13: "make
  both ... & ? round"): ⋯ is the same 36 px round button as ?, the word buttons keep their shape. Not wanted: the lighter comment cards;
  parked: the quieter edges (example banner, side rail) and the calmer row's tools on hover.

- [x] **UI-6** History's version detail puts the wording first (Kiva's go, 2026-12-13: "I like C, looks good"; board C
  of https://claude.ai/artifact/5fGeoutZwMkZ7gu72T9aF3, after: "its the writing history and how those comments are
  responded to that matters"): no boxes; a Dialogue or On screen change marks only the changed words in one line
  (the `diff` package, already used), a mostly rewritten line or one with a mark or an equation changed keeps before
  and after; a comment is one line under the change it led to; the rest are one link that opens them; Status is one
  quiet line. Not wanted (2026-12-13): the calmer timeline and the one-picture History (list as timeline).
- [x] **UI-7** One icon style (Kiva, 2026-12-14: "Icons don't feel unified"; picks on cards: Lucide, typed characters
  swapped too, filled when on; go: "go ahead worst case we revert"; mock-up https://claude.ai/artifact/JdxP529yw7u3EMFGRgzGia):
  every icon is Lucide's (`@lucide/svelte`, already in) through `screens/Icon.svelte`, at one line weight set once in
  App.svelte; about 40 hand-drawn icons on five grids and eight weights, and about 60 typed characters (× − + ▶ ↓ ⠿ ✓ ▾
  ⋯ ‹ › ? ❚❚ ● ↗ ↻ ⤢), are gone. Kept as drawn: pictures that aren't icons (pointers, the record and mic rings, the crop,
  GitHub's mark), Kiva's own broom (AS-3) and the credit's solid quotes (Kiva's pick), both settled; rules.test.ts
  fails a new hand-drawn icon or typed character. Then (UI-7b, 2026-12-14, "the new question mark isn't bold enough … my
  feeling for most of the icons"): line weight 2.5 for all, Kiva's pick of four drawn on the real screens, and the help ?
  in the same ink as the ⋯ beside it.

### Known problems (asked by the user, 2026-12-11: "let's add more problems to the roadmap in general"; unranked)

- [x] **NV-1** (found 2026-12-13, fixed 2026-12-13): typing just before the new-version notice's Reload could be lost.
  The Reload's save was only set up once comments, takes and counts were read (`Session.start`), but the script can be
  typed in as soon as it shows; under load Reload then saved nothing. The save is now set up as the script opens
  (lib/session.svelte.md). `newversion.spec` Reload test: 3 failures in 8 under load before, 0 in 110 after.
- [x] **KP-8** The files site's hourly publish (BX-9, p2p-files.kivamccr.xyz): on 2026-12-11 its hourly schedule ran
  once in about 17 hours; every other publish was started by hand. Done 2026-12-11: every Deploy starts the files
  repo's Publish itself, and so does a new big-example release; the deploy's `ready` waits up to 40 minutes for a new
  pin. Needs the app repo's secret `FILES_PUBLISH_TOKEN` (fine-grained, Actions: write on the files repo, renew by
  2027-12); without it, a warning and the hourly schedule as before (src/lib/filesite.md).
- [x] **KP-9** Headphones unplugged while playing (idea, 2026-12-11): when the sound device goes away mid-play, pause
  and say so in a small message instead of carrying on through the speakers. PB-19 already restarts a take after a
  device switch; a real switch was never seen. Mock-up first. Done 2026-12-11 as PB-27 (PR 678); a real unplug on
  the home PC is still to be seen (docs/known-gaps.md).
- [x] **KP-13** Reuse a file, several ticked (AS-11): when one copy fails part-way, the ones copied so far are handed
  to the row, which closes the window, so the "couldn't be copied" message and the files still ticked are never seen
  (screens/SharedFiles.svelte `add`, FilesCell `addShared`, WikiPage). Keep the window open on a partial add.
  Done 2026-12-12 (Kiva's Go): `onAdd` only adds and the window closes itself once every file is in; a partial add
  keeps it open on the failed file and the rest, ticked, with the message (shared.spec).
- [x] **KP-14** A sequence inside a collage (AS-12): a left-out picture between two pictures breaks `same place`.
  `placesOf` (lib/timeline.ts) counts left-out pictures, the panel's + links only shown ones, so the + seems dead and
  moving a picture can quietly unlink two (timeline, preview and exports).
  Done 2026-12-12 (Kiva's Go): `placesOf` counts places over the shown pictures only, so a marked picture joins the
  shown one before it, past a left-out one; the panel's `sameAfter` keeps a left-out picture's own mark. Format
  unchanged; timeline, preview and exports all read `placesOf` (timeline.test, collage.test, timeline.spec).
  Leaving a picture out keeps the others' places (the one after it is unmarked). A script saved before with a picture
  left out at the head of a shared place reads one place fewer (its next picture joins the place before).
- [x] **KP-15** History's timeline (HI-6): a dot reached with Tab or Find can stay out of view when zoomed in or in a
  narrow window; `overflow: clip` stopped the browser scrolling to it and nothing pans to it instead (HistoryTree,
  lib/panzoom.svelte.ts). Done (2026-12-12): a dot or name reached with the keyboard glides into the middle of
  the view, the zoom kept, at once with less motion (`PanZoom.show`). The browser's own Find in page sends no event,
  so a match it finds in the timeline can still sit out of view.
- [x] **KP-16** Done 2026-12-13: tests for all three (handoff.spec, editexport.spec, sources.test). They found one
  bug, fixed with the user's go: a new wiki source with the title of a teammate's source saved since the wiki was read
  wrote over it; its key is now picked against the folder's files too. Was: Untested deletes in the shared folder: saving clears old change files in `.studio/changes/` (`#keep`
  in lib/saving.svelte.ts) with no test that it keeps the ones not yet read. A slip there loses a teammate's save
  without a sound. Also untested: an export with a missing clip ("Saved, but N files couldn't be read", lib/editmedia.ts)
  and a source saved twice keeping its file (lib/sources.svelte.ts).
- [x] **KP-17** The licence disagrees: LICENSE and README say MIT, package.json says GPL-3.0-only. The user picks one;
  the fix is one line. Done 2026-12-11: MIT, the user's pick.
- [x] **KP-18** The Guardrails are out of date: "No sidebars" (the docked panels, DK-1, are side panels now) and "the
  team's OneDrive folder" (a mapped network drive now), also in Decisions. New wording for the user to agree.
- [x] **KP-19** Notes that no longer match the code: screens/Editor.md names five things gone (`lookForRow`,
  `officialNumber`, `sideOpen`, `sideTab`, `openThreads`), lib/followrow.md names `playKeys`; screens/SortBlock.svelte
  and lib/speech.worker.ts have no note; lib/sandbox.md sits away from public/sandbox.html. Done (2026-12-13): the notes name today's code; SortBlock.svelte and speech.worker.ts were
  already covered by the headings of screens/Lift.md and lib/listen.md; lib/sandbox.md stays in lib/ (public/ ships
  every file) and says so.
- [x] **KP-20** .claude/status.md is one bullet of about 110 lines, mostly "X is done" that ROADMAP.md already holds.
  Rewrite it as about 15 lines: Now, Next, Waiting on the user. Done (2026-12-13): about 25 lines, Now, Next, Waiting on the user, Standing notes.
- [x] **KP-21** Small: a suggestion's "Why" in the Comments panel shows an equation as raw TeX (`renderMath` isn't
  called there since LM-2). Done (2026-12-12): the Why draws its equations (`use:math`, now one action in lib/format.ts
  instead of four copies).
- [x] **KP-22** The big example's "Shorter cut" branch blanks Write (found 2026-12-12): its script.md holds row 19
  twice, so the timeline strip's rows clash (Svelte each_key_duplicate) and Write draws 0 rows, after a reload too.
  Cause: the build's stand-in folder (scripts/bigexample/diskfolder.ts) keeps a file's old bytes when a shorter text
  is written over it; the browser clears the file first, so people's own saves are not hit. Any script with a row id
  used twice (a row copied by hand in Notepad) blanks Write the same way.
  Fixed (Kiva's go, 2026-12-12): the stand-in folder starts a file empty as the browser does; the build checks each
  copy of the script reads back as written with no id twice; opening a script gives a repeated row id a new one
  (`giveIds`, lib/script.md), so Write shows every row. A new big-example release follows the merge.
- [x] **KP-23** Small: History's Join panel lists rows keyed by id without `giveIds` (lib/joining.ts), so a recorded
  version holding one row id twice (saved before KP-22) would draw nothing there. Found by KP-22's review. Done
  (2026-12-12): History mends repeated ids in the versions it joins (History.svelte), on load only; a row with no id is left as it is.
- [x] **KP-24** Done 2026-12-13: a fold keeps every block that didn't change as it was (`keepSame`, lib/script.md),
  so the box clicked or typed in keeps its cursor; only a row someone else changed is drawn again. Was: Small: opening a script shows it, then folds in the change files saved since (`#sync` in
  lib/saving.svelte.ts), and the fold makes every block anew, so Write draws every row again: a click in a row in that
  moment (about half a second) loses its cursor, and so does any fold while someone types. Found by AR-7e's CI
  (shortcuts.spec now waits for opening to finish).
- [x] **KP-26** Flaky tests on CI (Kiva, 2026-12-12: "I trust your judgement with the flaky tests"). Four failed on
  today's code: play.spec's SB-22 test hid a real bug (a row recorded while the take before was still being saved
  lost its recording when that save ended; fixed in lib/voice.svelte.ts, voice.spec "still saving"); newversion.spec
  counted a check rightly asked by PixiJS's lazy chunks failing under the test's deploy (reproduced 2 in 16 under
  load; only the entry goes now); feedback.spec's ring click now waits for the picture to hold still (shortcuts.spec's
  Alt+J was traced by AR-7e at the same time: KP-24). Saves of stopped takes now go one after another (found by the review; no test tells the order apart
  yet). Left to watch: timeline.spec "a cut in a sequence keeps a decoded picture" and playguard's stand ceiling,
  once each on main (2026-12-11), and timeline.spec's RL-3a drawer-during-drag test (`.foldbar .at` never showed,
  PR 692's run, 2026-12-12).
- [x] **KP-27** Done 2026-12-13: a second Stop waits for the first, Esc after Stop keeps the take, and a delete
  or Undo drops a take still saving for that row (lib/voice.md). Was: Small, found by KP-26's review (not seen happen): a double click on Stop, or Esc during the cue while a
  stop is waiting, sets the recorder's `onstop` twice in `record()` (lib/voice.svelte.ts), so the first stop never
  settles and `saving` stays set; and a take deleted or undone while its save still runs comes back when it lands.
- [x] **KP-28** Done 2026-12-13: the window asks `skimOf` at each move, and a skim with no first still is dropped
  to be tried again (lib/skims.md). Was: Reuse a file: after skimming more than 24 different videos in one sitting, going back to one of the
  first shows only its plain still, and the console logs an InvalidStateError. `skimOf` (lib/skims.ts) drops the
  oldest skim past `KEEP` and closes its pictures, but SharedFiles.svelte keeps its own map of skims while the window
  is open and draws the closed ones. Fix: ask `skimOf` each time instead of keeping a second map. Smaller: a skim
  whose first still came back empty (a broken worker) is kept and never asked for again.
- [x] **KP-29** Small, text: ROADMAP.md has two ticked **PB-7**s (the export's collage videos, and the filmstrip
  waiting for `seeked`); the user picks a new ID for the second. screens/List.md says "Last edited by" isn't shown,
  but List.svelte shows it (one more for KP-19). Done (2026-12-13): the second is PB-7b (the user's pick), notes and code comments follow; List.md fixed.
- [x] **KP-30** Done 2026-12-13: `parseVersion` (lib/script.ts) parses and mends repeated ids; History, Review,
  changes, merge, visit, comealong, autoresolve, started and steps all read old texts through it. Was: Small, found by KP-23 (seen in an e2e test): a version holding one row id twice still gets the wrong
  summary in History ("Edited rows 1 and 2" when only row 1 changed), because the summary and the other readers of
  old versions (lib/history.ts, changes.ts, visit.ts, comealong.ts, merge.ts, autoresolve.ts, started.ts, History's
  `rowNumbers`, Review's "since review") parse without `giveIds`. The first save of such a file (Write's or a join's)
  carries the mended ids, so its own summary is off too. Fix: one `parseVersion` (named so) that parses and mends repeated ids
  (`giveIds(script, true)`), used by all of them.
- [x] **KP-32** Done 2026-12-14 (found 2026-12-13 by NV-1's review): a script left while it still opened kept its
  clock. Editor.svelte's `onMount` called `session.start()` after its reads without checking the screen was gone, so
  on a slow drive the left script kept writing "… is editing" every 60 s; the opening's own file also came after the
  one marked `left`. `start()` now does nothing once `close()` ran, and `close()` waits for the opening first
  (session.test.ts).
- [x] **KP-33** Done 2026-12-13 (the user's report, the second time): the timeline's drawer sat under the rows of a
  short or empty script when a side panel (Comments, Planning, Wiki) was open as the script opened. The panel, as tall
  as the window, made the page look full to `pinDown` (lib/pindown.ts), which now measures the drawer's own column.
  Tests: timeline.spec "with a side panel open from the start" (empty and two rows, Write and Review).
- [x] **KP-36** Done 2026-12-14 (the user's report): the timeline's voice waveforms looked two ways, a short take's
  as a solid shape and a long take's as thin separate lines, at many sizes. Every take was drawn as 200 bars whatever
  its width. Now each take gets one 2 px bar every 3 px on screen at any length or zoom (`evenBars`, lib/waveform.ts),
  the spacing of Reuse a file's waveforms; the user's pick A (bars, not a filled shape). Tests: waveform.test.ts,
  takesound.spec "spaced the same on screen".
- [x] **KP-37** Done 2026-12-14 (the user's report: "what I see exporting and on the timeline are very different"):
  the MP4 played a collage's videos uncut (their cut, speed, backwards, crop and `fit row` were dropped), and a clip
  whose start an earlier row's clip covered started from its first frame where the timeline shows it partway in. The
  export used the right version of the script all along. What the timeline shows is now one function
  (lib/onscreen.ts) and a test holds the export's plan to it every quarter second; the Resolve / Premiere zip's
  covered clips start partway in too. Tests: onscreen.test.ts, video.spec "a collage's video plays its edit".
- [x] **KP-43** Done 2026-12-15: `stop` and `useFile` hand Write the take as written, so its Undo is offered the
  moment the row shows it, with no read back (a new test slows the folder's reads; 80/80 under load). Was: (seen 2026-12-14 on PR 760's CI) tests/e2e/voice.spec.ts:107, a double click on Stop (KP-27),
  fails about 3 runs in 20 on main under load (`--repeat-each=20 --workers=8`): "Record row 1 again" shows before
  Write's `newTake` has read the take back (`voice.hold`) and registered its Undo, so a quick Ctrl+Z finds nothing to
  undo. The same gap is real for a person pressing Ctrl+Z at once. Find the root cause, no retries (rules/tests.md).
- [x] **KP-47** Done 2026-12-16 (issue #791): on History's timeline a branch's person (" · Sam") sat ~22 px after its
  name: the hidden pencil and bin still took their room. They now come after the person and "in review".
- [x] **KP-48** Done 2026-12-16 (issue #790): a branch split off an official version (a pill) was drawn forking from
  the save under the pill, though Split Off's preview drew it from the pill. It now forks from the pill (lib/tree.ts).
- [x] **KP-49** Done 2026-12-16 (issue #789): a long note in Send back (also Still open and Send for review) ran the
  menu off the bottom of the window with no way to scroll; the menu now stays in the window and scrolls.
- [x] **KP-50** Done 2026-12-16 (issue #780, part): History opened on the newest official version, so after a review
  the timeline's ring sat on the pill, not where the person was. It now opens on the newest save of the branch worked
  in. The rest of #780 ("where you are" and how comments are carried need untangling) waits for a plan.
- [x] **KP-52** Done 2026-12-16 (issue #779; the user: the picture comes out "Blank"): Feedback's picture of the side
  panel. A scrolled panel was pictured at its top, not where it was scrolled to; what is scrolled out of view is now
  left out of the copy (which also keeps a panel's pasted screenshots out of it). A picture with words in it that
  comes out one flat colour is drawn again once, then refused ("couldn't be made"). The blank itself was never seen
  in Chromium here: whether Edge on Windows now draws it is unverified.
- [x] **KP-53** Done 2026-12-16 (seen on PRs 794-796, 801 and on main): the speed check failed about one run in three at
  tests/speed/session.spec.ts:72, row 1 "not found" after Assets → Write. Not slowness: the session scrolled back up
  the same number of wheel turns it went down, but the rows above get their real heights on the way, so it stopped
  145-1,354 px short of the top; Write kept that place and row 1 wasn't drawn. Now it scrolls up until the top.
- [x] **KP-54** Done 2026-12-16 (seen on PR 804 and on main, 1 run in 40): longscript.spec.ts:63 "Find reaches a far
  row…" failed when rows drawn above, after lib/reveal.ts had stopped watching (three in-view looks), pushed row 200
  from the middle to just under the Find bar; "in view" still, so it stayed, and once Find closed it was under the top
  bar. Now reveal watches until no row near is waiting to be drawn, and brings the row back if it drifts over 40 px.
- [x] **KP-55** Done 2026-12-16 (the user's report: timeline menus "keep closing on me and stuff moving around"; their
  picks "Steady drawer" and "Only when you ask"): the open clips on top closed on any press outside them (the
  playhead, zoom, View, Play) and a quarter second after the pointer left an unpicked stack; a close shrank the drawer
  under the click, so View took two clicks; a panel opening under the tracks lifted the tiles 133 px, then the
  stack's lines pushed them back. Now the drawer keeps one height in Write (a hint holds the panel's place, which
  never shrinks while open), the clips on top grow it upward by just their lines, and they close only on Esc, Close, a
  row's tile or a press outside the timeline; Pin went (lib/keepat.ts, screens/InsetStack.md).
- [x] **KP-56** Done 2026-12-16 (issue #826, the user's Feedback in Edge at 2124 × 1015: "the scroll wheel is in the
  middle of the document"): Export > Print / PDF's page preview is shrunk with CSS `zoom`, and the app's own scroll
  bar for its rows was placed at the zoom's share of the way across, so it sat mid-page; a drag on it also ran off
  the mouse. lib/glide.ts now divides screen pixels by the track's `currentCSSZoom` (`glide.spec`).
- [x] **KP-44** Done 2026-12-14 (the user's report: the timeline's View "gets longer on cuts and flickers back"; their
  pick A): "Loading videos for smooth playing" showed while any clip was being copied into memory, and a copy from this
  computer takes about 13 ms, so at each cut it flashed in beside View for a frame and View, zoom and Fold jumped left
  and back. It now shows only after half a second of copying and stays at least a second (lib/patience.ts).
  Part B (the user's "actually both", picked again 2026-12-16): the status moved to the left, beside the length, so a
  slow copy (the shared drive) still says so and View, zoom and Fold stay put.
- [x] **KP-45** Done 2026-12-17: Stop on a row with a take stops the mic first; the old take is read for Undo only
  after, in the take's own turn in the save queue (lib/voice.svelte.ts). Before, a slow shared drive kept the mic
  recording through that read, so the take ran long and Stop looked slow. Test: voice.spec "stops the mic before".
- [x] **KP-46** Done 2026-12-17: a new take's Undo holds the take it really replaced, read after the row's queued
  saves, so two quick takes (a recording, then a sound file) undo one at a time; a sound file waiting behind a save is
  dropped, as a recording is, when the row's take is deleted or undone meanwhile. Tests: soundfile.spec KP-46 (two).
  Only simulated with a held-up folder in Chromium; never on the real shared drive.
- [x] **KP-38** Done 2026-12-17: Export › Video's "Left out" leaves out only rows with dialogue and no take; silent
  rows and rows given a length by hand keep their length (`leaveOutUntaken`, lib/voice.svelte.ts). The box now reads
  "Rows with dialogue but no take", and its other choice "Silent, as long as on the timeline". Test: voice.test.ts.
- [x] **KP-51** Done 2026-12-17 by HI-10 (PR 838): "committed" is gone; "You are here" moves beside its dot when above
  it would sit on a line's name.
- [x] **KP-40** Done 2026-12-17: the strip measures the tracks' own width, never the box's scrollWidth, so hover text
  hanging past the end no longer turns ◀ ▶ on (lib/timelinescroll.svelte.ts). Test: timeline.spec KP-40 (the overhang
  is faked; the real moment was seen only in a test).
- [x] **KP-60** Done 2026-12-18 (Kiva's Go on the plan card, known-problems/plans-2026-12-18.md): a new comment no longer
  vanishes. CM-9's "same comment again" check (lib/notes.svelte.ts `add`) now compares with the open card's words
  now (an edited card isn't the same) and only within TWIN_GAP (10 minutes) of the card's newest twin; the same words
  later are a new card. Test: notes.test.ts (KP-60).
- [x] **KP-62** Done 2026-12-18 (same Go): "Pick from before" is made fresh for each draft (`{#key}` on the draft's id
  in ReviewComments.svelte), so switching straight from one suggestion draft to another (Continue on a folded draft)
  never offers the first draft's wordings. Test: review.spec.ts (KP-62).
- [x] **KP-33** Done 2026-12-18 (same Go): History's list draws a send's note and the reviewers' notes with their
  formatting (`toHtml`, lists as Write shows them); anything else stays text. Test: history.spec.ts (KP-33).
- [x] **KP-61** Done 2026-12-18 (Kiva's Go on bundle 2, known-problems/plans-2026-12-18.md): Use as › A clip on top
  takes out of the row only the pictures that went on top. A turn wholly under a clip running on from an earlier row
  stays in its place, and if nothing went the swap is refused with a notice (lib/swap.ts `refused`). Test: swap.test.ts
  (KP-61).
- [x] **KP-63** Done 2026-12-18 (same Go): a window opened from a menu gives the focus back only to that menu's own
  button (lib/behind.ts `buttonOf`, read at the press and the click), never to another open thing such as the
  timeline's bar; from the right-click menu it goes nowhere, so Enter no longer folds the drawer. Test: windowkeys.spec
  (KP-63).
- [x] **KP-64** Done 2026-12-18 (same Go): picking Full or Big preview clears "opened by scrolling", so ArrowUp, PageUp
  and Home no longer fold it. Test: timeline.spec (KP-64, both layouts).
- [x] **KP-65** Done 2026-12-18 (same Go): the storyboard frees a picture finished after it closed and doesn't call
  onReady, as Print's KP-69. Test: storyboard.spec (KP-65).
- [x] **KP-39** (seen 2026-12-14, not built) The `speed` check (not required) fails at tests/speed/session.spec.ts:103
  "the session at 4× slower": an element is not found in time. It failed on the main build in the same run as well as
  the branch (PR 756, a text-only change), so main has it, not one PR. Likely a wait in the test too short under the
  4× CPU slowdown; find the root cause, no retries (rules/tests.md).
  Done 2026-12-18: the same cause as KP-53 (the scroll back up stopped short, so row 1 was never drawn), fixed by
  PR 828; every speed check since (35 runs, 3 to 6 slowed sessions each) passed.
- [x] **KP-57** (seen 2026-12-16 in CI, passed on re-run, not built) feedback.spec.ts:112 "panel is always whole on
  screen": the Feedback panel ran 26 px past a 520 px window once.
  Done 2026-12-18: caught at exactly 546 px. Measured at the instant the picture loads, the panel is still where its
  smaller self fitted; it is placed again before the frame is drawn. The test waits for the picture and two frames.
- [x] **KP-96** (medium-low) A Storyboard frame of a picture with no turn or crop keeps its preview's address
  (lib/storystills.ts ~62, `own: false`); once the shared picture store (lib/madepics.ts, about 1,000 pictures, the
  "Every script" search and Reuse a file count too) lets that preview go, the frame shows blank until the script is
  opened again. Fix: ask `makePreview` again on each use, or key the frame by its preview.
- [x] **KP-97** (low) A picture that came back empty is kept for the whole time the script is open
  (lib/madepics.ts): a read that failed once over the network drive shows its chip in every view until the script is
  closed. Fix: keep only pictures that were made.
- [x] **KP-98** (low, speed) A PowerPoint or web-page tile holds one of the two picture-making turns for up to 20 s
  (lib/boxpicture.ts, `AT_ONCE = 2`, `WAIT`): a few of them stall every other thumbnail, Write's included. Fix: their
  own turn.
  Done 2026-12-23 (the audit's bugs, built under Kiva's standing yes for clear bug fixes): KP-96 a frame that is the
  file's preview asks for it again on each use; KP-97 an empty preview of a file that can't be read now (one byte is tried) is thrown inside the preview store, so it
  is read again next time, while a file with no preview stays kept as none (the verification round caught that forgetting
  every null remade damaged decks on each view); a Storyboard frame with no picture is not kept; KP-98 the
  locked box's pictures take turns of their own, one at a time; and KP-99's Keynote and PowerPoint half, the saved
  picture read with `zipPart` (lib/zip.ts: the zip's list and that part only). Tests: storystills, madepics,
  previewlanes, zip.
- [x] **KP-100** (low) A quote of the script's words (CM-7) shows its last line as `> — Row 3 · Dialogue` in History,
  the `>` included (History draws comment text in one paragraph, not with NoteText). Fix: draw it as Write's
  Comments do, once the look is agreed. Mock-up (2026-12-23): https://claude.ai/artifact/QXLMBb5ocBF386Mmjv2p1B .
  Done 2026-12-23 (Kiva's pick "quote as in Comments" and Go 14:20Z): History draws a comment's and a reply's text
  with NoteText, so a quote is a grey-bar quote with "— Row 3 · Dialogue" under it, a link that takes Write to the
  row (a row gone: a notice); the one-line comment under a change drops the `>` marks (`flatQuotes`). Tests:
  replyquote, history.spec "comments that led to it".
- [x] **KP-71** (seen 2026-12-18 in KP-58's load runs; Kiva's go 2026-12-18 02:50Z) review.spec.ts:124 "comment on a
  whole row, reply, resolve and reopen": after Reopen the list still said "Open · 0". A test race, not the app's: as
  Resolved opened (it grows) and the card just resolved slid out of the open list above it, the Resolved card moved,
  so a press begun on Reopen ended on the card and was no click (caught by logging the presses, with the drive slowed
  at random). The test now waits for the comments to stop moving, and types the reply only once its box has the
  cursor (as KP-58). Slowed drive: 300 of 300 (about 1 in 60 failed before); plain load at 8 at once: 300 of 300.
- [x] **KP-69** (low) Closing Export › Print while its video, TIFF or PDF stills are still being made (EX-31, one at a
  time, Print.svelte ~66-93) keeps the stills made after closing in memory and still calls onReady. Same as KP-65.
  Fix: a `gone` flag set by the cleanup, checked after each wait.
- [x] **KP-70** (low, edge case) With one file used twice as a clip on top, the stitch loop check (lib/stitchspots.ts
  ~58, `topsOf`) can look at a different use of the file than the timing does (it gets the clips sorted by start, the
  timing takes them in line order), so a looping stitch may be written or a good one refused. Fix: build `topsOf` in
  line order, as `insetsOf` does.

- [x] **KP-11a** A tab left open across a deploy (2026-12-11): a test swaps the site under an open tab (the old build's
  files answer 404); the voice-over's worker broke quietly. Now a part that can't be fetched, or the tab coming back,
  checks the site, and "A new version of the studio is live" offers Reload, which saves first (lib/newversion.md).

Fixed in the code audit of 2026-12-28 (PRs 965 to 998), each with a test:
- Working while the drive is down (LF-2): a big file whose upload took over 5 minutes was given up on and uploaded again
  under a new name, for ever; a file cut short on its way got a second name; typing not saved yet was lost when the first
  try to send failed; "whose to keep" was never asked when the drive went again right after sending; the browser taking
  back its OK to the folder on this computer left saving stuck until a reload.
- Review: approving with Only changed ticked left the whole script folded, with no tick to open it (since RM-2).
- Past lessons: a row wasn't flagged when the new word sat inside a longer one ("use" in "because"), or when it had the
  number a lesson's row had the day it was saved; Doesn't apply pressed while the folder was read dropped the notes.
- Screen with an assistant: an answer pasted after leaving the script went by today's row numbers, not the copied ones.
- Wiki: a file added to a page with a table could land too far down, even inside another table.

### Simpler code (survey, 2026-12-13; the user: "any opportunities to simplify the existing codebase without sacrificing functionality?"; ranked, nothing built)

- [x] **SM-1** Two stale libraries swapped for kept ones. The .mp3 encoder (wasm-media-encoders, last release May
  2024) for Mediabunny's own (@mediabunny/mp3-encoder, MPL-2.0, same maker as mediabunny already in the site), which
  also writes the .wav, so lib/wav.ts's hand-made header goes; TIFF previews (utif, last release 2022, reads files
  from anyone) for `tiff` (image-js, MIT, typed, so its globals.d.ts stub goes). Small. About 60 lines less, one
  package fewer. Risk: low; checked by decoding the made files in tests. Opus.
  Done 2026-12-13 for the .mp3 only: @mediabunny/mp3-encoder, the same speed and size; the voice-over's worker grew
  185 → 590 KB (made only on export). Kept: lib/wav.ts (it streams the file a slice at a time, which Mediabunny's
  whole-buffer WAV wouldn't, PF-6) and utif (`tiff` hands back raw samples, so the colour conversions would become
  our own code: more lines, not fewer).
- [x] **SM-2** Word lining-up by jsdiff (`diff`, BSD-3, 2026): lib/timeline.ts `matchHeard` (cuts on a word, words
  lit as spoken) and lib/joining.ts `pieces` (History's Join) each build their own n × m table; `diffArrays` does it
  and is faster on a long video. lib/subtitles.ts keeps its own (it pairs misheard words, which jsdiff can't). Small.
  About 25 lines less. Risk: low to medium, a tie may pick another equal word; the unit tests hold the picks. Opus.
  Done 2026-12-13: the same picks on 4,000 words (3,230 matched either way), 171 ms against 195, and no 29 MB table.
- [x] **SM-3** Wiki pages drawn by a Markdown library: lib/wikitext.ts `pageChunks` is a hand-made Markdown reader
  (about 70 lines, its own HTML escape) with no nested lists or tables. `marked` (MIT, updated 2026-12) with raw HTML
  off and two small extensions (`[[Page]]` links, file embeds). Gains nested lists and tables for free. Medium.
  About 60 lines less. Risk: medium, strangers' text becomes HTML; untrusted.spec.ts and wikitext.test.ts must
  pass unchanged. Opus.
  Done 2026-12-18 (the user's Go 02:52Z): marked 18.4.2 reads the blocks (nested lists, tables, `---` rules, start
  numbers); our own code draws them, the words through the field marks and `[[Page]]` links as before, so marked never
  writes HTML and no extension is needed. A file on its own line splits the page before marked reads it, as before.
  Not fewer lines (we draw the blocks for safety): wikitext.ts 155 → 122 plus wikilines.ts 50, the titles and file
  lines start-up needs without marked (start-up 250.1 → 249.5 kB). Six example pages pixel-identical before and
  after. The live edit box (CodeMirror) still shows a table as written: an old version and a source's notes draw it.
- [x] **SM-4** One "size as text": eight screens write file sizes their own way (some 1,000,000 bytes a MB, some
  1,048,576; "MB" or "GB" by hand). One `size()` beside `clock` in lib/time.ts, by the browser's own
  Intl.NumberFormat. Small. About 15 lines less; a few sizes read slightly differently (all one way). Risk: low. Opus.
  Done 2026-12-13: there was one already (`sizeText`, in lib/comments.ts), so it moved to lib/time.ts and seven
  screens' own ways went; no Intl needed. Sizes now all count 1,024 (the speech models read 315 MB, not 330), and
  nothing reads "0 MB" for a few KB.
- [x] **SM-6** Done 2026-12-16: 406 ticked steps moved to docs/roadmap-done.md (ROADMAP.md 433 kB → about 75 kB). Was: ROADMAP.md is 368 kB: 348 ticked steps, 43 open. Ticked phases move to docs/roadmap-done.md (IDs kept,
  searchable), Decisions and everything open stay here. Small, text only. Every session reads less. Risk: low. Opus.
### Locked against getting worse (asked by the user, 2026-12-15: "we need to lock off more parts of the codebase to prevent degradation"; the user's picks: automatic guards only, no approval gates; all four, safest first)

Guards in the required `test` check, so a later change can't quietly make a finished part worse. No app code changes.
Each guard is shown to fail on a break made on purpose. Left out: stricter type settings (1,630 errors to fix first),
mutation testing (Stryker: too slow for every pull request), ESLint for import rules alone (a whole linter for one job).

- [x] **LK-1** Import rules (`npm run imports`, `.dependency-cruiser.cjs`; dependency-cruiser 18.9.1, MIT, picked over
  ESLint with eslint-plugin-boundaries, which needs a linter the app doesn't have, and madge, last released 2024):
  `lib` never imports a screen; no new import loop (History's known loop of three files is named, to be undone, never
  added to); a worker never reaches a `.svelte.ts` file and the carrying library comes only through lib/carrylib.ts
  (both moved from regexes in rules.test.ts: the tool follows real imports, through `.svelte` files too); the app
  never imports tests/, scripts/ or src/box. Six rules, each seen to fail on a break made on purpose; 5 s in Tests.
- [x] **LK-2** Size ceilings. A code file stays under 400 lines, or under its own number in tests/unit/sizes.test.ts
  (22 files are over today; each gets its length on 2026-12-15 plus a tenth, Editor.svelte 938 → 1,040), and a number
  comes down when its file shrinks by a quarter. The start-up download (index.html, the first script, the styles;
  brotlied) stays under 510 kB: 464 kB today (`npm run size`, .size-limit.json; size-limit 14.3.0 with its file
  plugin, MIT; the file lengths are a few lines of our own test, since no library holds a ceiling per file without a
  linter). A pull request that must pass one raises the number in its own diff and says why. Both seen to fail on purpose.
- [x] **LK-3** A test floor (`npm run floor`, the unit tests with Vitest's own coverage, @vitest/coverage-v8, MIT;
  floors in vite.config.ts). Twelve core files keep at least the share of their lines the unit tests reach on
  2026-12-15: the script format (script.ts 99%, version.ts and exported.ts 100%), History (history.ts 96%, chapters,
  joining and merge 100%, comments 89%), the timeline (timeline.ts 100%), saving and the folder (changefiles 80%,
  folder 58%, saving 55%: mostly held by the browser tests), and all of `lib` together 54% (55.4% today). A floor
  only goes up; a pull request that lowers one says why. Seen to fail with merge's tests taken away (95% under 100%).
  Found on the way, not built: the unit tests reach none of 61 `lib` files (shotstage, most of video and voice:
  playback is held by the browser tests and playguard instead).
- [x] **LK-4** More locked pictures (tests/e2e/lockedlooks.spec.ts, eight pictures beside tests/screens/, Playwright as
  before): the timeline open, with a block chosen and folded; the big preview, Reuse a file over it and a file shown
  big over both; the Edit window on a picture, whole and cropped to a rectangle. A made-up script of flat-coloured
  pictures, so nothing waits on a video; the page behind is put at its top before each picture (where it rests under
  the timeline differed by a few pixels one run in 30, which made the first try flaky). 180 runs of 180 alike under
  load. Not locked: anything with a real video in it (its frames differ run to run; playguard holds playback).

### Queued for the user's Go (2026-12-11 evening; plans in the project files, queue-work/plans-2026-12-11.md)

- [x] **BX-11** The big example's clips get a key frame every second, so reversed and sought clips start fast (PB-26);
  after the snowplough fix (Kiva's go, 2026-12-11; planned as BX-10, an ID already taken). Built with ffmpeg's
  `-force_key_frames expr:gte(t,n_forced)` (scripts/bigexample/keyframes.ts) rather than `-g`, which counts frames and the
  clips run at 25, 30 and 60; the build stops on a clip with a gap over 1.1 s. All 16 clips rebuilt from NASA's
  footage: every gap 1.0 s (the 4K clip, copied as filmed, already was; ProRes is all key frames). Opus.
- [x] **AS-14** The asset browser re-measured now that video previews landed (Reuse a file, Files, on the big example);
  fix only what is slow. Opus. Measured (Kiva's go, 2026-12-11; tests/speedrest/README.md, `assets.spec.ts`): the big
  example plus 11 copies of its episode (13 scripts, 288 pictures and videos, 1.6 GB), test Chromium, numbers full
  speed / slowed 4×. Not slow: Reuse a file shows in 0.2 / 0.6 s, every script listed and the pictures in view by
  0.4 / 1.6 s the first time, 0.35 / 1 s after; Find 29 / 121 ms a key at worst; the Assets tab's 26 pictures
  0.36 / 1.06 s. Slow, each a step for Kiva (a five-line plan and a Go each):
  - [x] **AS-14a** Looking through the other scripts the first time: pictures keep coming 7 s after the last scroll
    (32 s slowed), and the page froze 127 times (11 s in all) while scrolling slowed. Each video's still is a whole
    frame (a 4K one too) decoded and shrunk on the page itself (preview.ts `videoStill` through `frameAt`): about 2.3
    s of the page's time full speed. Fix: make it in the frames worker at tile size (`stillsAt`, as the skim and Edit
    clip's filmstrip), which Write, Assets and `warmThumbs` share. Built (Kiva's go, 2026-12-12): `stillAt`, in one worker
    kept for every ask (one started per video was 4 s slower over 276 videos). Measured with the same run: everything
    in after the scroll 11.6 → 9.5 s full speed, 41 → 29 s slowed; freezes while scrolling 5 → 0 full speed, 127
    (11.3 s) → 68 (4.8 s) slowed, the same as with every picture kept (that rest is AS-14c).
  - [x] **AS-14b** A skim's first moment takes 1.5-2 s on every video, every time the window opens: a worker is
    started, ten stills are sought across the clip and sent all at once, and they are dropped when the window closes.
    Fix: send each still as it is made, the one under the pointer first, and keep them while the app is open.
    Built (Kiva's go, 2026-12-12, lib/skims.md): the moment under the pointer asked alone first (the nearest come shown
    meanwhile), the other nine after, the last 24 videos' stills kept. First moment 1.5-2.0 → 0.3-0.4 s full speed,
    2.0-2.2 → 0.6 s slowed; skimmed again after the window reopens, 0.2 / 0.4 s with nothing made.
  - [x] **AS-14c** Scrolling slowed 4×, even with every picture kept: about 20 frames a second and 60 freezes (6 s) in
    10 s. Nothing of ours runs in them; Chromium's trace shows painting and layering. Suspect: a hidden skim canvas on
    every video tile (276 canvases, each a layer of its own). Fix: the canvas only on the tile being skimmed; measured
    before and after with the same run.
    Tried (Kiva's go, 2026-12-12) and not kept: with the canvas only on the tile being skimmed, the same run still had
    62 freezes (6.2 s), frames 46 ms, slowed: the suspect was wrong. At full speed scrolling is smooth (frames 6-10 ms,
    no freeze). Closed with no change (Kiva, 2026-12-12).
  Seen too: the big example's ProRes .mov never gets a still (Chromium can't decode ProRes); its tile shows "MOV".
- [x] **TR-1** The tour, future-proof (2026-12-12; the user: "smart and adaptive to the features themselves rather than
  hardcoded"). The user's picks: each feature carries its own step (our own ring and card stay; driver.js still wants
  one list, intro.js and Shepherd are AGPL); every screen must say whether it is in the tour; animations later (TR-2).
  Built: a screen declares its cards beside the part they ring (`tourStep`, lib/tour.md) and the tour, Meet the
  helpers included, is whatever is declared; no central list. `tour.test.ts` fails a card whose part is not in its
  file, and a screen whose note has no "Tour:" line. Nothing visible changed (every card's words, order and ring
  place compared before and after).
- [x] **TR-2** Animations in the tour where they help (split from TR-1, the user, 2026-12-12). The ring and card
  already glided, so this is showing gestures. The user's picks (mock-up
  https://claude.ai/artifact/4pdgdXbPnaHw7Xdvd58nB7): A, a ghost pointer acts the gesture out on the page, on a copy,
  never on the script; it plays once by itself with ↻ Again on the card; with reduced motion the end is shown still.
  Built: `demo:` in a card's `tourStep` line (select: Review's "Select text to comment"; hold, drag and wheel: their
  helpers' cards), drawn by screens/TourDemo.svelte from lib/tourdemo.ts, moved with Svelte's own `Tween` and `fade`
  (no new library; Motion One, GSAP and Lottie weighed more for the same four moves). The card keeps clear of the
  demo. Not seen: real Windows with "Animation effects" off (docs/known-gaps.md).
- [x] **HI-7** Play a version in History (Kiva's pick "Play button + side player" and Go 2026-12-23 14:17Z, mock-up
  https://claude.ai/artifact/M1a1xXbksb1cmy2BkcHswm): Play this version in the picked version's heading opens a small
  player right of its changes (the timeline's preview, with a player of its own), starting on the first changed row
  that plays. Then / Now switches to the script as it is today at the same row; the newest version has no switch. ✕,
  Esc or picking another version closes it; Space plays and pauses. Takes and replaced pictures are rewritten in
  place, so an old version plays today's: a row whose words changed since passes in silence at reading pace, its old
  words over the picture, tagged "words changed since, no take". No editing, no scrubbing, no new library.

### Plugins (the user, 2026-12-11: "an external tool addon at some point… a way to take advantage of others' code and tools without rebuilding from scratch or otherwise complicating the codebase, basically HTML based plugins")

- [x] **PL-3** Add a plugin from one zip (the user's idea, 2026-12-13; mock-up agreed 2026-12-18:
  https://claude.ai/artifact/7ERMHWEh7iuCcErn4FibWz; docs/plugins.md "From one zip"). Drop a .zip on ⋯ › Plugins:
  fflate (already in the app) opens it in the browser; the app is plugin.json's, else index.html, else the only .html;
  the name is plugin.json's or the page title; the licence is plugin.json's or read from LICENSE / LICENSE.txt
  (lib/pluginzip.ts `licenceOf`, our own: no maintained library reads licence text in the browser). The user's picks:
  a zip that names itself and its licence goes straight to the "Add …?" page (with "Change the details" for the form),
  and the licence's own words are readable there, folded under its name (also for plugins already in the folder).
  Nothing is written before Allow; every file goes into plugins/<name>/, plugin.json last. Refused with a reason: no
  .html at the top, over 500 files or 50 MB unpacked, a name that climbs out (`../`) or the shared folder can't keep.
- [x] **WK-1** A calculator's picture into the files (Kiva, 2026-12-13, mock-up agreed:
  https://claude.ai/artifact/SbXgfTJD5xCQRXzMFpLeDZ; docs/wiki.md). It came out of asking whether the wiki could run
  Python and whole LaTeX documents: Kiva dropped Python (Pyodide is 15 to 25 MB, needs a security review of the box
  and can't run in the sealed app) and meant equations by LaTeX, which the equation helpers cover. Kiva's picks: the
  person chooses each time, the script's files or the wiki's; a name already there offers Replace it (by swapping: a
  new file, and the rows or pages that showed the old one show it instead; the old file stays, so History and major
  versions are never wrong; chosen over writing over the file, which the folder's only-new-files rule forbids) or Keep
  both; a Take a picture button on every calculator; a brief and a starter file to help people and assistants build
  calculators. Built so: the box already caught a calculator's download (PL-1b) and the wiki ignored it; WikiFile now
  offers it through the plugins' one check (`madeFile`, lib/madefile.md) and `WikiMade` saves it. Take a picture: the
  site can't see into the box, so the box draws itself with modern-screenshot (MIT, the library Feedback uses, built
  into sandbox.html beside Penpal) and hands the PNG over. Build a calculator… on a page opens the brief (Copy) and
  Get the starter file (lib/calcstarter.md). Also fixed: a window opened from the wiki beside a script had its title
  under Write's column heads (screens/SideDock.md). No new library.
- [x] **PL-1** HTML plugins (designed and agreed 2026-12-12, mock-up https://claude.ai/artifact/1nPUZViArmHsieKuD118q8;
  docs/plugins.md): a tool someone else wrote runs unchanged in its own page inside the site. The user's picks:
  plugins come from a `plugins/` folder beside the scripts (not a list in the site, not a web address); each says
  whether it wants a tab or a window; they read and suggest only, and a file they make is saved as a new file;
  Penpal (MIT) carries the messages. The user's direction: host other people's open-source (MIT-like) HTML apps
  unchanged, with an optional small adapter of ours beside them, or apps built for the site; the licence shows before
  adding. Three steps, one PR each:
  - [x] **PL-1a** (2026-12-12) The folder, the manifest, the Plugins window and the locked box. A plugin is a folder
    of `plugins/` holding the app as published and a `plugin.json` (name, licence, source, tab or window, the app's
    file; every field checked, shown as text only). ⋯ › Plugins lists them; Add shows the licence, the source and what
    a plugin can't do, then Allow, once per browser; the site keeps the SHA-256 of the manifest and app, and files
    changed since are not run until agreed to again; Remove forgets the agreement and leaves the folder. An .html
    file dropped or chosen gets a short form and is put in the folder. A tab plugin shows in the side panel's
    Plugins tab (one tab for all of them, in Write), a window plugin in a wide window. It runs in sandbox.html
    (`sandbox="allow-scripts"`, the calculators' policy, unchanged), with stand-ins for localStorage and
    sessionStorage; the sealed file shows a note. No library needed yet (the manifest is five checked fields).
    Found while building: the box can't switch off WebRTC (KP-31), so the Add page says "add it only if you trust
    where it comes from" and never "can't send anything out".
  - [x] **PL-1b** (2026-12-12) A file in, a file out, no adapter. A row's file › Open in <plugin> hands that one
    file to the app as if dropped (into its file box when it has one), and the app's own Download (a `download`
    link to a blob: or data: address, pressed any of three ways) is caught in the box and shown as "It made <name>:
    Save as a new file on row N"; only that button saves, through `addAsset`, so always a new name. The Add page now
    says a plugin is handed a file you choose and that a harmful one could send it out (KP-31). Not caught: a save
    through the browser's save picker, a new tab or a form.
  - [x] **PL-1c** (2026-12-12) An adapter script beside the app plus Penpal messages. plugin.json may name an
    `adapter` (a .js file in the plugin's folder, part of the fingerprint) and what it `asks` for: `"words"`
    (`studio.words()`: each row's id, number, dialogue and on screen, as they read) and `"suggest"`
    (`studio.suggest({ row, field, quote, replace, why })`: a suggestion in Comments by "<name> (plugin)", accepted
    or rejected like a reviewer's). The Add page lists what is asked, and says a harmful plugin could send out the
    words it reads (KP-31). Every part of a suggestion is checked by the site; 30 at most per plugin while a script
    is open, none on a published script. Library: Penpal 8.0.1 (MIT), its box half built into sandbox.html
    (lib/boxbuild.ts), since the box loads no file. A wiki calculator gets no `studio`.
### Your name, picture and colour (asked by the user, 2026-12-12: "let's allow people to change their name, picture, and color")

- [x] **ME-1a** Name and colour (2026-12-12). Settings › You, the first section: your name with Change name, eight
  set colours and Any colour (the picker, fetched on its first press). Both are kept in the folder's people
  (`.studio/people/`: `colour`, and `was` for earlier names), so everyone sees them. A person's dot (their letter on
  their colour) sits beside their name in comment cards, History, the People list and "Who has been here". A rename
  rewrites nothing: comments, versions, branches, send-back notes and "… is editing" files are shown under the name
  their writer has now (lib/renamed.md), so they stay yours to edit, and the page loads again to bring that in.
  Another person's name, or earlier name, can't be taken. "Is that you?" (not in the mock-up; needed so two people
  who share a first name are never merged): when a browser still has someone's earlier name it asks, one press takes
  the new name, or a different name is typed. Not followed, on purpose: names typed into the script (flags, finders,
  credits, speakers) and a wiki version's file name. Risk: the real shared drive and a second computer are unseen
  (docs/known-gaps.md).
- [x] **ME-1b** The picture (2026-12-12). Settings › You: Choose a picture… keeps the photo's middle square at once;
  Place it… shows the whole photo dimmed outside the circle with thirds lines, drag to move, the wheel or the slider
  to zoom, Centre again, Keep it like this (svelte-easy-crop 5, MIT: library first, it is what the mock-up drew by
  hand); Remove brings the letter back. Shrunk in the browser to a 128 px JPEG (about 5 KB) and kept in the person's
  file among the folder's people (`picture`, a data: address), never on GitHub or in the browser's storage; it takes
  the letter's place in the dot, ringed by the colour. Feedback's Cover hides it (every picture is covered). Place
  it… is there while the photo is in hand (this visit); later, choose the photo again. A file the browser can't read
  (a phone's HEIC) is said in words. Unseen: a real phone photo, the shared drive (docs/known-gaps.md).
- [x] **ME-1c** A phone's photo (2026-12-13; the user: a .jpg "loaded but wouldn't save", "I'd like it to just
  resolve itself, and when uploading only display what it can deal with", "I imagine there is a library for that").
  The chosen file is read once into memory and never again; what it is comes from what is inside (file-type), not
  its name; an iPhone's HEIC converts by itself (heic-to, fetched only then); the file chooser offers only picture
  kinds that can be dealt with; a failure says why (couldn't be opened, couldn't be converted, not a picture).
- [x] **ME-3** Pictures in Credits (2026-12-19; the user: "Credits should include peoples icons", "and allow you to
  change or add icons", "if someone doesn't have an icon already, it should only work to help, not override"; picks:
  click their dot, Credits window only). Each credit shows the person's dot. A click on the dot of someone with no
  picture, or with one a helper added, opens Choose a picture… / Place it… / Remove under their row (the same
  chooser, placer and 128 px square as Settings › You). A helper's picture is kept with `pictureBy` (who added it);
  a picture with none is the person's own (every picture from before), its dot is no button and it is never replaced,
  and a picture they choose themselves later takes the helper's place. Printouts stay names only. No new library.
- [x] **FT-2** Pictures that sort themselves out in every upload (2026-12-13; the user: "this sort of image
  conversion should apply to not just profile pictures but also ones uploaded as script content", "use the original
  assets when possible, but when not possible things need to be universal and simple"; LGPL is fine, GPL isn't). One
  shared helper (lib/usable.md): a person's file on its way into the folder is looked at by what is inside it
  (file-type); one the browser shows is kept exactly as it is; an iPhone's HEIC or HEIF is saved as a JPEG of the
  same name (heic-to), one at a time, and a note says so (or that it couldn't be converted). Used by Images and
  Files (choose, drop, paste), the timeline's Add pictures, a wiki page's files, a comment's files (when the comment
  is saved), a source's picture and your own picture. Left alone: files already in the folder, copies between
  scripts (Reuse a file, Use in script), videos and sound.
- [x] **FT-1** (the user asked how file types are handled, 2026-12-13; Kiva's Go 2026-12-18 02:52Z, ranking round):
  one list of file kinds, lib/filekinds.ts, in place of the seven (lib/preview.ts `KINDS`, Attached, Print, timeline,
  video, editxml, editmedia) and the pasted picture's types. A `.jfif` is a JPEG by name; a file whose name says
  nothing the list knows (no extension, or `.dat`) is looked at inside with file-type, so a JPEG called `photo` gets
  its picture. Nothing else looks different. `filekinds.test.ts` fails on a new extension list anywhere else.

- [x] **ME-2** Each person's comments in their colour (2026-12-19; mock-up https://claude.ai/artifact/LxtFxn2MpVhjRLcNPq77J6).
  The words a comment is on, in Write and Review, take a light tint of the colour its writer picked in Settings ›
  You and a line in that colour (the user's pick: tint and line, not yellow with a coloured line); the comment being
  read is stronger, as before. Where two people's comments share words, the newest is drawn there (the user's pick),
  the card picked above all. A card's quote (while editing, and in History) has its line in the same colour (the
  user's pick). No pick keeps the yellow: a dot's colour taken from a name doesn't count. The contrast floor holds
  for any colour (pale ones get a stronger tint and a darkened line; tests/unit/contrast.test.ts). Found on the
  way: today's yellow line (--comment-line, 2.0:1) is under 3:1 and not in the test; left as it is, sent to the
  roadmap's Known problems.

### Licences and credits (asked by the user, 2026-12-13: "what does LGPL do to the project… Do we include credit where needed?")

- [x] **LI-1** A licences list (Kiva's Go on the card, 2026-12-13): the site and the sealed file had no licence
  notices (the build strips the libraries' headers). rollup-plugin-license writes `licences.txt` at build time from
  what the page and every worker really bundle, plus by hand LAME (LGPL, inside wasm-media-encoders' .wasm), the Inter
  font (OFL) and the speech models; ? › Licences shows it on the website and in the sealed file (lib/licences.md). The
  build fails on a GPL, AGPL or unlicensed piece. Copyleft shipping today: mediabunny (MPL-2.0), LAME (LGPL) and heic-to
  (PR 714, LGPL-3.0, with libheif and libde265 inside, added by hand), each in a file of its own.

### Scrolling in pop-up windows (asked by the user, 2026-12-14: "We need to work on scroll logic when in other windows like the asset browser")

- [x] **PW-1** The page stays still behind a window (Kiva's pick and Go on the cards, 2026-12-14): a wheel past the
  end of a window's list (Reuse a file), or over the dimmed page, title or footer, scrolled the script behind, and that
  unfolded the timeline's drawer behind the window. Now `html:has(dialog[open], [role="dialog"][aria-modal="true"])`
  holds the page (app.css, lib/held.md) and the drawer's push and Play's following ignore scrolls while a window is
  open. No library: the scroll-lock ones (body-scroll-lock, tua-body-scroll-lock) work around iPhone Safari; Chrome
  and Edge do it with CSS. See it big and the teleprompter are held the same way.

### Which window sits on top (asked by the user, 2026-12-14: "work on the ordering of the preview and the asset browser and stuff"; mock-up https://claude.ai/artifact/GHh4JfBRtTTJZfckzim8HS)

- [x] **LY-1** One order for what floats (Kiva's picks 2026-12-14: a window covers the big preview; the big preview
  keeps clear of open side panels; Go on the card). Reuse a file opened from the inset track's Add sat inside the
  timeline drawer's layer, under the big preview and the top bar, and so did its big view. Every window and the big
  view are now drawn at the page's top level (`{@attach toBody}`, lib/tobody.md; bits-ui's Portal was tried first and
  broke focus and bound elements, as it mounts the window apart). The layers are one list in tokens.css (`--z-…`,
  bottom to top), and rules.test.ts fails a z-index of 7 or more written by hand. The big preview's room leaves out
  the side docks, open, wide or folded to tabs (lib/docked.svelte.md).

### From the GitHub issues and the user's overnight asks (2026-12-16; unranked, nothing built)

- [x] **CM-1** Done 2026-12-16 (the user's pick A): how far through a review round (issue #788): a bar at the top of
  Write's Comments, "4 of 6 from this round resolved", for the comments made since the last send for review (held
  and older ones don't count), green "All 6" at the end, a few words at the start, halfway, one left and the end (the
  user: kept "for now"). Mock-up https://claude.ai/artifact/3BGUudCQHb5X2y1xLe73Kp. lib/roundprogress.ts.
- [x] **CM-2** Done 2026-12-16 (the user's pick B, not Claude's A): a comment whose words are typed over is resolved
  only when the cell is left (issue #784). Till then its card stays in place, faded, with "Resolves when you leave this
  cell: old → new" (the user: "make sure it previews the resolve message"); words typed back keep it open. Mock-up
  https://claude.ai/artifact/6kAmHngew4JViwemZZn5WQ. lib/typingcell.svelte.ts.
- [x] **CM-3** Done 2026-12-16 (the user's pick A): a comment keeps its line as it read when made (`line`), and a hand
  Resolve writes it with the line at Resolve (`was`, `now`), shown on the card as History marks a change, four words
  around it ("Resolved by Kiva · the line changed: … running a ~~tiny~~ food factory"), or "the line didn't change"
  (issue #781). Older comments keep nothing. Playable mock-up https://claude.ai/artifact/5g9Kt9tRGk2oPRi5XhfJ8n.
  lib/notes.svelte.ts `#line`, lib/wordchanges.ts `around`.
- [x] **CM-4** Done 2026-12-16 (the user's pick A): a comment's highlight stays on its words, faint (the comment yellow
  at half strength), while the cell is typed in, and follows the words through every change (issue #785). Mock-up
  https://claude.ai/artifact/AzzSbQgPGGNM7VWkyjykC6. lib/quotefollow.ts.
- [x] **CM-5** Done 2026-12-16 (the user's pick A): "Replies to you · newest first" above the scripts in For me (issue
  #777): who replied, on which script, row and column, the first words and when; a click opens the script in Write at
  that comment, and the reply leaves the list. Mock-up https://claude.ai/artifact/9RtenBBZd5iJ8i8pap52cb.
  screens/ListReplies.svelte.
- [x] **CM-5b** Done 2026-12-17 (Kiva: "Make it configurable. Maybe have it ask as a helper, only run once"): Settings ›
  Script list › Replies to you: In For me, Their own tab (a Replies switch with its count), Off. The `replies-ask`
  helper's one-time card on the list asks the same (lib/intros.ts `choose`). lib/replies.svelte.ts.
- [x] **CM-6** Done 2026-12-16 (the user's pick A): a lesson saved before its comment ended fills in "How it ended"
  by itself once it is resolved, accepted or rejected (issue #783): who, when, and for replaced words "old" → "new";
  the rest of the page is kept. lib/lessons.ts `ended`.
- [x] **CM-7** Done 2026-12-16 (the user's pick A): words copied from the script and pasted into a reply (or an edit of
  one's own comment) go in as a quote with "— Row 3 · Dialogue", a button to the row; one Ctrl+Z leaves the plain
  words (issue #786). lib/replyquote.ts.
- [x] **CM-8** Done 2026-12-16 (the user's pick A, mock-up https://claude.ai/artifact/MJMhvWGu3zHYnrXBrFeT4D): while a
  suggestion is written in Review, a note says when its new words put back what an accepted suggestion changed away
  from (exact match, suggestions only; never blocks), with See it; Pick from before lists the selected words as
  History's versions wrote them (issue #787). lib/undoes.ts, screens/SuggestPast.svelte.
- [x] **CM-9** Done 2026-12-17 (the user's Go on the backlog cards): the same comment written more than once (same
  person, branch, cell, words, text, new words and files) shows as one card with every reply; the twin whose
  state changed last leads, so one Resolve clears it and ones resolved one by one stay resolved; Delete does all
  twins. Nothing is deleted from the folder (issue #778). Why they were written: a save whose write reported a failure
  after the file had landed (a far drive failing the close), then the person trying again. Now such a write counts as
  written, and the same comment sent again while the first is open isn't written. Twins are written within 10 minutes
  of each other and before any was resolved; files are told apart by name and size. lib/comments.ts `sameKey`.
- [x] **CM-10** Done 2026-12-17 (the user's picks, issue #787's comment half): a new comment on words an earlier
  comment's or suggestion's change put in (anyone's) warns "This may undo Ana's comment of 3 Dec: the line changed
  from "tiny" to "food" for it. See it", with the line's earlier wordings inside the warning box; a click on one turns
  the comment into a suggestion of those words, the comment becoming its Why. Never blocks. Playable mock-up
  https://claude.ai/artifact/5g9Kt9tRGk2oPRi5XhfJ8n. lib/undoes.ts `mayUndo`, screens/UndoWarn.svelte.
- [x] **CM-11** Done 2026-12-23 (Kiva's ask "make on hold comments accrue as yellow", picks and Go 2026-12-22 17:51Z,
  mock-up https://claude.ai/artifact/WxH1FyjC9GnnbgHQFJ8wCr): CM-1's round bar now counts comments on hold, a yellow
  (`--comment-line`) stretch after the green, "64 of 70 from this round resolved · 3 on hold". Only holds left is
  done (pick A): full bar, "All dealt with. Send it back for review when ready." lib/roundprogress.ts `dealtWith`.
- [x] **CM-13** Done 2026-12-28 (the user: "Could we sunset this?", "Let's remove it but leave the see past wordings.
  Like a history feature."): the warnings that a suggestion or a comment may undo an earlier change are gone (CM-8's
  note, all of CM-10). Pick from before (CM-8) stays in the suggestion box. lib/undoes.ts is now lib/wordings.ts (lib/camebefore.ts since CM-14).
- [x] **CM-14** Done 2026-12-29 (the user: "Could we rework it? Make mockups to make it alil history like", picks and Go
  2026-12-29 00:13Z, mock-up https://claude.ai/artifact/RU8wejXWW8cLf7JrQ79Mby): "What came before" in the comment and
  suggestion boxes, in place of Pick from before (CM-8): how the selected words, or the whole row, changed, newest
  first on a line, with who, how and why, from History and the comments (lib/camebefore.md). Clicking a wording
  suggests it; a comment becomes a suggestion and keeps what was typed as its reason.
- [x] **CM-12** Done 2026-12-24 (Kiva's ask 2026-12-23 "A comment on a row that is resolved manually should log what
  changed in the row", pick and Go 2026-12-24 03:26Z, mock-up https://claude.ai/artifact/MfYjZHxiqnFaYHn53Lkhpq):
  like CM-3 for words, a comment on a whole row keeps its row (`cells`: speaker, dialogue, on screen, file names) and a
  hand Resolve writes the columns that changed (`changed`); the card names each one with its words marked (pick A),
  file names taken off struck and put on, or "the row didn't change". Timeline-block comments keep nothing (the
  recommended answer; Kiva's card left open), nor do joined or older comments.
- [x] **RL-1** Done 2026-12-18 (Kiva's ask "if you ctrl-c ctrl-v a set of words from a row into a comment it should
  show the words … if you click it it works as a link to goto or preview in a popup that row"; picks: words in the
  sentence, hover previews and a click goes; mock-up https://claude.ai/artifact/P2guGKsxkuo6y2n9DkjwUG): words from
  one line of a row pasted into a new comment, a reply or an edit go in as `[the words](#row/<id>)`, shown in the
  sentence dotted-underlined with "· row 3"; resting on them shows the row's three columns with the words marked
  (Bits UI's LinkPreview), a click takes Write or Review to the row; one Ctrl+Z gives the plain words. Several lines
  keep CM-7's quote; a deleted row leaves the words grey. lib/replyquote.ts `linkFor`, screens/RowLink.svelte.
- [x] **RF-1** Write and Review take turns: the tab for the wrong step is locked, a click points at the step's
  button, and a Quick fix way in (issue #782). Mock-up https://claude.ai/artifact/Vns17jX9rXaM8H7kEFYwRG (pick A).
  - [x] **RF-1a** Done 2026-12-16: in review Write is locked, a draft has Review locked (approved and published lock
    neither; the try-it examples never, the user's pick); a click on the locked tab shows why with the step's button,
    which pulses; a send or send back moves you to the open tab. lib/turns.ts.
  - [x] **RF-1b** Done 2026-12-16: Quick fix. The cue's "Just a typo? Make a quick fix" opens Write while in review
    with an amber bar and Done; History titles those saves "Quick fix during review: …", and Review tags the rows
    changed since the send "Changed during review".
- [x] **WK-2** Done 2026-12-16: the wiki page's tools take less room (issue #776; the user's pick B, mock-up
  https://claude.ai/artifact/R7agc9hYTQtae97RNFznUu). One Add dropdown by the page's title (Choose a file…, Reuse a
  file…, Build a calculator…), and Versions in the line under the title; the row of four buttons is gone. A pair of
  helpers since 2026-12-17 (Kiva: "A and B, pair of helpers"): `wiki-add` (that Add dropdown; off: the row of
  buttons) and `wiki-dots` (on to begin with, Kiva: "I like the 3 dots": a ⋯ by the title holding Versions and Save as a major version, and the ways to
  add when Add is off).
- [x] **BD-1** Storyboard (the user, 2026-12-16): one frame for every cut (each clip's turn in each place, run-ons,
  holds, placeholders, clips on top), numbered in time order. Kiva's picks (2026-12-16, mock-up
  https://claude.ai/artifact/NUsHEVtRh9bqeNUT1Vd5T5): reading order, not a snake; no
  arrows, only the one picture line's wrap mark starting a line that carries on; a tick for each detail under a frame
  (Time and row, File and length, Words, On screen), remembered; frame size S/M/L; only from Export / Share, as a
  print or PDF; a collage cut where one place switches greys the rest, tags the switched place New and says the switch
  in words. Done: Export > Storyboard (lib/storyboard.ts, screens/Storyboard.svelte), read from the video's own plan.
- [x] **BD-2** The storyboard as a full page from the timeline (the user, 2026-12-16: "I would be open to a timeline
  button later"). Kiva's picks (2026-12-18, mock-up https://claude.ai/artifact/7hEfv6aX7sdz2h6e2cUJDn): a fourth
  choice in the layout switch (Drawer · Full · Big preview · Storyboard), not a button of its own; a click on a frame
  selects it and moves the playhead there, a double click goes to it (back to the drawer, its row picked in Write).
  Done: screens/TimelineBoard.svelte; the frame under the playhead outlined; the ticks, S/M/L and Print… shared with
  Export / Share's (lib/storyhow.svelte.ts); the ` key steps through all four, Esc comes back.
- [x] **EX-31** Printed exports without file names, with video stills (Kiva, 2026-12-17, mock-up
  https://claude.ai/artifact/XD2TxB16aJMoE5td2k87gF): a File names tick, off at first, on Print / PDF and the
  storyboard (whose "File and length" became File names and Length); the three-column sheet prints a video's first
  frame as it plays (cut, speed, crop), a TIFF's and a PDF's first page as pictures; a video's still carries a play mark
  and its length on both. A Word file prints nothing while names are off (its page as shown is EX-32).
- [x] **EX-32** A Word file's pages as they look (Kiva, 2026-12-17: "render them as they would be shown"; mock-up
  https://claude.ai/artifact/QZ3KswQZhj5sxaRXKDnTh6, Kiva's picks and Go 2026-12-18 15:34-15:40Z). A .docx shows its
  page 1 as a picture with "Page 1 of N" in a row's Images & files, Review and History, prints it on the three-column
  sheet, and shows it as a thumbnail in the Assets tab and Reuse a file (Kiva: yes). The big view shows page 1 at once
  and draws each later page as it scrolls near (Kiva: page 1 instantly, then more as you scroll). docx-preview
  (Apache-2.0) draws the file in the locked box (lib/wordpage.md), handed over as text; JSZip taken as MIT. A file it
  can't draw (an old .doc, a damaged one) and the sealed app keep the first lines of text.
- [x] **EX-33 / AS-38a** PDF and TIFF thumbnails in Reuse a file, and an icon for the rest (Kiva, 2026-12-21: "all
  assets in the asset browser should have a thumbnail"; picks and Go 13:43Z, the rest of AS-38 is in ROADMAP.md).
  Reuse a file and Every script draw the same kinds as the Assets tab (lib/tilepics.svelte.ts `PICTURED`). A drawn
  page carries its kind in a corner (PDF, Word, TIF). A file with no picture shows its kind's icon and name
  (PowerPoint, Zip…) in place of its bare extension; a video no browser decodes (Apple ProRes) shows a film icon and
  its length, read from the file's header (Mediabunny).
- [x] **AS-38b** PowerPoint, 3D splat and web page thumbnails (Kiva's picks and Go 2026-12-21 13:43Z). A .pptx shows
  slide 1 ("Slide 1 of N" in a row, big view and print), drawn by PptxViewJS (MIT) in the locked box; one it can't
  draw shows the picture PowerPoint saved inside it. Drawing comes first, not the saved picture as the card said: the
  saved one is often older than the slide (tools like python-pptx write a stock one). A .html shows how it looks at
  the top, drawn in the box with its scripts and inline handlers taken out (lib/boxpicture.ts). A splat's tile shows
  its start view (Spark). Each carries its kind in a corner.
- [x] **AS-38c** HEIC, Photoshop, Keynote, Illustrator and text thumbnails (Kiva's pick 2026-12-21: "your six plus the
  cheap ones"). A HEIC photo is made a JPEG (heic-to, already in) and a Photoshop file shows its flattened picture
  (ag-psd, MIT; lib/madecopy.ts), both as TIFFs do. A Keynote file shows the picture of slide 1 it saves inside, an
  Illustrator file its PDF part's page 1, a text or Markdown file its first lines as a little page. With AS-38a/b,
  AS-38 (Kiva, 2026-12-21: "all assets in the asset browser should have a thumbnail if possible"; mock-up
  https://claude.ai/artifact/1LxH1kUyg6FSSYhqAeC5Lp) is done.
- [x] **EX-36** Play the video preview before saving (Kiva, 2026-12-19: "in video mp4 why can't u play it?"; mock-up
  https://claude.ai/artifact/FmYrXVeSNnVVXBwyGA2fCY). Kiva picked a Play button, drawn live as it plays (over a quick
  small copy made first). ▶ on Export › Video's still plays from the block picked, with the file's own sound mix (a
  WAV in the one player), through the same frame code as the file (lib/reel.ts `Reel`, out of lib/video.ts, now
  shared by `makeVideo` and `playLive`); a frame it is late for is stepped through, not drawn. Stop, a click on a block, another sound starting or a changed setting
  ends it. No new library.
- [x] **EX-37** The usual frame shapes one click away (Kiva, 2026-12-23: skip a 4:5 box, "a lil info icon that someone
  can click to see the common formats aspect ratios ... click them to quick select"; mock-up
  https://claude.ai/artifact/TWw1LKL7pebkH2NNDUYugz, Kiva's pick: beside "Frame size", Go 14:23Z). An info button
  beside Frame size in Export › Video and Resolve / Premiere lists 16:9, 9:16, 1:1, 4:5 and 4:3 with what each is for;
  a click picks Custom at that size (screens/CommonPicks.svelte, Bits UI's DropdownMenu, already in).
- [x] **DR-1** A plugin for a free, open-source, HTML-based drawing tool (the user, 2026-12-16), e.g. to sketch
  storyboard panes; through the plugin system (PL-1). Done 2026-12-18: the user picked Excalidraw 0.18 (MIT) over
  Klecks and miniPaint (tldraw out: watermark licence) and asked for full screen and stylus support. "Sketch" is built
  into one file and kept in the project's files, not this repo (docs/plugins.md); a row's picture fills a 16:9 pane,
  Save puts a PNG with the drawing inside back on the row, and it opens again editable; pen pressure works as it is.
  The app gained one thing: a full screen button on plugin windows (the site's, never the box's).

### Improvement ideas (overnight survey, 2026-12-12; the user: "check for any opportunities to better the UX/UI, functionality, speed"; unranked, nothing built)

- [x] **IM-6** Delete a branch on GitHub once its PR merges (a repository setting the user switches on, "Automatically
  delete head branches"): 366 merged branches were left on 2026-12-12, and threads can't delete them. Small, the
  user's click.
  Done: the setting is on (checked 2026-12-29).
- [x] **DR-2** Drawing on footage as review markup on a frame or clip (the user, 2026-12-16). Done 2026-12-18, the
  user's picks on https://claude.ai/artifact/K3nUB515paQJzynstKcEJ6: a pencil on the timeline preview's bar (Write and
  Review, once a plugin is added) hands the picture of the moment to Sketch; its Save is offered as "Add to a comment
  on row N", which opens Review's comment box with the drawing attached and the time typed; the comment has "Show
  0:12", which puts the playhead back there. The comment's file and the plugin's locked box did not change: the
  moment is in the attached picture's name (docs/plugins.md). Excalidraw through Sketch was kept over perfect-freehand,
  Konva and Fabric (each needs its own toolbar written) and marker.js (not a free licence). A still only: DR-3 is the
  moving kind.
- [x] **DR-3** Drawings on footage added to the video as keyframed animation (the user, 2026-12-16). The user,
  2026-12-21: two Sketch menus, "simple for review, complex for onionskin storyboard frame by frame animation". Go
  given 2026-12-22, queued for the week after (usage). Working try-out (real Excalidraw 0.18):
  https://claude.ai/artifact/B8bxgYSRqiiFkKJG9ZjJRm; its source is in the project's files, onion-skin/. Excalidraw (MIT)
  carries it with a thin layer in Sketch; Wick Editor and SAM2D are GPL, tldraw needs a paid key, Kineograph has no
  licence. The user's picks:
  - Sketch opens on the Review note menu from Review and on the Storyboard menu from Write, with no switch. The site
    tells the plugin which tab opened it (one word); nothing else about the locked box changes.
  - Review note: select, circle, a polygon of any number of sides, arrow, pen, text, eraser; colour and line width only.
  - Storyboard: every tool, a strip of frames (new, copy, Play, speed), a row of colours always showing with any other
    colour, and a slider for any line width.
  - Onion skin: how many frames deep is chosen, before (red) and after (green) apart, fainter with distance; never
    saved.
  - Saved as a see-through WebM clip for the row, plus a picture that opens in Sketch again with every frame.
  - [x] **DR-3a** Sketch: the two menus, the polygon, the frame strip, colours, widths and onion skin. Done
    2026-12-23 (docs/plugins.md): the site tells the box the tab (`data-studio-tab`); Polygon is dragged out, 3 to 24
    sides; New, Copy and Delete frame, Play at 4 to 24 a second, `,` and `.` step; onion skin 0 to 5 deep each way;
    Save puts every frame in one PNG that opens again. Left for later, unranked: dragging frames into a new order,
    holding one frame longer than the others.
  - [x] **DR-3b** Saving the frames as a see-through clip. Done 2026-12-23 (docs/plugins.md). The check first: it
    did not hold, a clip on top always had a black box and a white edge, in the preview and the export. So a
    see-through WebM on top now has neither (lib/seethrough.ts; told to the user, who was asleep, to change if they
    want the edge kept). Sketch's Save clip makes `<picture> sketch.webm`, 1920 × 1080, at the speed beside Play.
    Left for later, unranked: one press that saves the clip straight onto the row as a full-size clip on top (today:
    Save as a new file, then Use as › a clip on top, then Full); a see-through PNG on top without its box too; a
    see-through clip played backwards.
- [x] **IM-1** A faster start: load the script screen and its rare windows only when opened. The start file is 413 kB
  zipped (1.2 MB); App.svelte loads the Editor up front, and Editor.svelte loads History (with d3-zoom, 70 kB),
  Export, Print, Teleprompter, Tour, Wiki, Review and Planning before any is opened. The same way as AR-7e
  (440 → 405 kB). The list and Welcome would show sooner, most of all on the work PC. Medium. Opus.
  Built (Kiva's go 2026-12-16 23:15Z): App fetches the Editor when a script opens, and the Editor fetches History,
  Export, Print, Storyboard, Teleprompter, Credits, Review, Tour, Wiki and Plugins when shown; the list's wiki window
  too. Start download 497 → 214 kB brotlied; `.size-limit.json`'s ceiling 510 → 260 kB. No library (Vite's `import()`).
- [x] **IM-4** Windows and the keyboard: opening Settings, People and the like leaves Tab able to reach the page
  behind, and closing one drops focus to the top. Window.svelte opens without `showModal()` on purpose (Feedback must
  stay usable over a window), so: make the page behind inert except Feedback, focus the first field, and give focus
  back to the button that opened it. Small.
  Built (Kiva's go 2026-12-16 23:15Z): lib/behind.ts makes the page behind inert (Feedback and the ⋯ button stay
  live), focuses the window (its box, not its first field, which took Edit clip's keys), and gives the focus back to
  the opener or the menu's button. No library: the browser's own `inert`.
- [x] **IM-5** Row tools too faint: the idle mic (#c4c4c4, 1.7:1 on white), the speaker dot (#b8b8b8, 2.0:1) and
  Find's and Export's greyed parts (#9a9a9a, 2.8:1) are under the 3:1 asked for controls. A floor in the token
  layer (UI-1) for anything clickable, with a rules test; can land before or inside UI-2. Small.
  Colours done in UI-2 (2026-12-12): all three are `--faint` #8a8a8a, 3.5:1. Left: the rules test for the floor.
  Built (Kiva's go 2026-12-16 23:15Z): tests/unit/contrast.test.ts holds text tokens to 4.5:1 on their grounds, marks
  (--faint, the flag, places) to 3:1, and fails any screen colouring a part under 3:1 on a light ground. Library:
  colord (already in the app through the colour picker) with its a11y plugin, now a dev dependency.
- [x] **KP-34** (found 2026-12-13 in UI-6's load run): history.spec's PF-11 test once didn't see "Showing the newest 50
  of 121 versions." within 5 s (1 run in 174, 8 workers on 2 cores; 12 of 12 alone under load passed). Not looked
  into; UI-6 doesn't touch the listing.
  Done 2026-12-18: an app bug. Typing while a slow folder opened saved beside the opening's own check, and one edit
  got two History entries (122 versions). The opening's check now runs in line with saves (lib/saving.svelte.ts);
  slowed 3×: 2 doubles in 37 before, 0 in 42 after; tests/unit/openline.test.ts fails without the fix.
- [x] **IM-3** "Copy link to this row" in a row's menu: the link opens the script at that row (by its id, which
  survives moves), for "look here" in Teams. lib/route.ts knows only the script and `?review` today. Small to medium. Done (Kiva's picks and Go 2026-12-18): in the row's right-click menu in Write and Review; the link (`?review&row=<id>`) opens Review with the row ringed until a click; a deleted row gives a notice.
- [x] **IM-2** Find across every script, and a filter box on the list: type a word on the list to see which scripts
  and rows say it, or narrow the list by name. RV-12 left "every script at once" out; the list's per-script cache
  (lib/scriptlist.svelte.ts) could feed it. Medium. Mock-up first. Done (Kiva's picks and Go 2026-12-18): a box on the list
  (All, For me, archived) finds words in names and rows (Dialogue, On screen, Images & files; not comments), one typo
  forgiven (uFuzzy, already in the app); matching rows under each script, a click opens Write at that row with Find
  holding the words (`?find=…&row=`). script.md is read once per tab, again only when it changed; loaded on first use.
- [x] **LM-4** (side idea from SM-3, 2026-12-18; mock-up https://claude.ai/artifact/Q6fJp1tRUkmWnAD9Ye3gRc; the user's
  Go 2026-12-23 with "use the library", after asking for the grid while editing and for adding, removing and
  reordering) Tables in the wiki page you edit are a grid you type into, always: codemirror-markdown-tables (MIT,
  1.0.1), lib/livetables.md. Tab/Enter move on and add rows; a row's or column's edge opens sort, align, add, move,
  duplicate, clear and delete; the file stays plain Markdown, its columns lined up. Fetched with the wiki's box only
  (about 47 kB gzipped), start-up unchanged. Cell words checked to reach the page escaped (untrusted.spec.ts).

### Stitches (the user, 2026-12-17: "the whole idea is to make retiming automatic"; mock-ups and picks in the project files, stitch/)

- [x] **SW-1** Step 1 (the user's go 2026-12-17 18:26Z): both ends of a clip on top stitched, keeping its speed or
  fitting between them (`fits`), written beside today's `from` / `for` (lib/stitch.ts, lib/stitched.ts).
  - [x] **SW-1a** The words read and written, the clips timed by them in the preview, the MP4 and the XML alike.
  - [x] **SW-1b** The timeline's end handles (click, then click what it holds on to; drop an end on a spot; a drag lets
    go; double-click unstitches; Ctrl+Z), the threads, and the panel's stitch list with lost and strained flags.
- [x] **SW-2** The panel's menus and the old switches as ready-made stitches (the user's go 2026-12-18 15:05Z; picks:
  today's names, Speed and Length folded into the end line, ready-mades only for a row's own clip; mock-up
  https://claude.ai/artifact/FPe3m7qF8nQ27iANwCNP7L). Built: a clip on top's Timing is one list, Its start (With its
  row, After the clip running on, a delay, Stitch to…) and Its end (Its own length, Stop at the row's end, Fit its
  turn, Exactly…, Stitch to…), with its speed, length or fit on a line under it (lib/readymade.ts, ClipTiming); a
  row's own clip's end line is Stop at the row's end, Run on under the next row, The row waits for it. Stop, Waits and
  Fit its turn are drawn on the timeline as stitch threads. No new words: each writes today's, so old scripts play the same.
- [x] **SW-4** A small gap on a stitch ("0.3 s before the word"), the user's side idea 2026-12-17; and "a share of the
  row" as a stitch spot for silent rows (the user's go "build both" 2026-12-18 14:46Z). Built: any stitched end takes
  a typed gap in the panel's stitch list (seconds, before or after: `from 0.3 s before "rises"`); a row with nothing
  said offers "Halfway through row N" as a spot while an end is picked or dragged (`from halfway through row a1`; the
  file also reads `30% through row`). Stitches without a gap read and write as before.

### Gaussian splats (the user, 2026-12-18: "rendering a gaussian splat"; picks and Go 2026-12-18 12:30Z: a camera move, Spark)

- [x] **GS-1** One kept view: the Edit window (drag to look around, − / +, Use this view, Reset the view), the view on
  the Files line (`view turn … tilt … away … at …`), the tile, the timeline's block and its playing preview; the
  exports draw the view as a picture (lib/splat.ts, screens/EditSplat.svelte).
- [x] **GS-2** A camera move: a start view and an end view, glided between over the row's time (with the mock-up's
  ready-made moves: turn around it, push in, rise over it), in the Edit window and the playing preview.
- [x] **GS-3** The MP4 export draws the move frame by frame.
- [x] **GS-4** Turn it over (Kiva 2026-12-18): a splat captured on its side or upside down can be turned a quarter
  turn about any of its three axes in the Edit window; the turn is kept in the edit with the view.

### The player bar (the user, 2026-12-19: "style the audio player bar in the exports… like in our own ui format")

Every player in the site gets the site's own bar instead of the browser's controls, picked player by player (mock-up
https://claude.ai/artifact/R59gep4XXmDkUHaQ7t4CBC, option D): the take's ▶ pill, a round handle to drag (a blue dot
in it while paused), the length and mute. Sounds show their waveform as the bar, videos a plain line under the picture.

- [x] **PX-1** Sounds: Export > Voice-over, a sound in Images and files, a sound shown big (screens/PlayerBar.svelte;
  Bits UI's Slider, wavesurfer.js).
- [x] **PX-2** Videos, a plain bar under the picture: Export > Video's preview, Export > Subtitles, a video in Images
  and files, a video shown big (MediaPlayer's `bare` replaces `controls`: no browser controls are left in the site).
- [x] **PX-3** Full screen back on the video bars (Kiva's pick 2026-12-19, mock-up
  https://claude.ai/artifact/DdFhZgwc8iLS26VJCbzGwU): a last button, F and a double-click; not on the small video in
  Images and files.

### Working while the drive is down (Kiva, 2026-12-28: the network drive was down, "but that shouldn't matter"; mock-up https://claude.ai/artifact/1Zorrdq4kNhZ88WqQuNCoE; picks: open and edit, only scripts opened here, edits sent by themselves; Go 2026-12-28 17:20Z)

This is LF-1's level C, and takes back AP-26's "working offline matters less". Library check: none keeps two folder
handles in step (yjs, Automerge and RxDB would replace the format), so it uses the app's own change files and merge.

- [x] **LF-2a** The scripts opened here are kept in the folder on this computer: text, comments, History, small files
  (lib/mirror.md).
- [x] **LF-2b** When the drive can't be reached, the list and the scripts open from there, and edits are saved there. One
  line on the list says so and as of when; scripts not kept are grey. Deleting and renaming files, joining branches and the wiki wait.
  Built with no single "as of" time: each script has its own (lib/awayfolder.md, lib/drive.svelte.md).
- [x] **LF-2c** When the drive is back, the edits go to it by themselves, row by row. Pitfalls: a change file over a minute
  older than script.md is taken to be in it already (`STALE_AFTER`, lib/saving.svelte.ts), so what is sent needs a new
  time; change files made here are never tidied away before they are sent; script.md from here never replaces the drive's. (lib/sendback.md; one PR with LF-2b, so no edit could be stuck here.)

Live 2026-12-28 (PRs 996 and 997), checked on the live site with a made-up outage.

## Last (the user's order: these wait until everything above is done)

- [x] **AS-1** A shared asset browser between scripts (asked by the user): browse and reuse the files of every
  script in the folder. Picked by the user for the round of 10 and agreed on board 29; built in two steps:
  - [x] **AS-1a** "From other scripts…" in a row's + Add: a window in the page lists the files in every other
    script's assets/ and the links its rows use, grouped by script (newest edited first), images as thumbnails, each
    with how many rows use it; Find narrows by name. A picked file is copied into this script's assets/ (a name
    already there gets " 2", as Choose a file does; nothing is overwritten); a link is added as the same link.
    "To find" notes are left out. "Copied from …" shows under the new chip.
  - [x] **AS-1b** A Files button on the script list: the same window, "Files in every script", browse only (a file
    or link opens in a new tab, a script's name opens that script).
- [x] **EX-5** SRT subtitles from the dialogue (DaVinci Resolve imports them). Shelved by the user: it needs more
  depth and will be built together with other features they have in mind. Moved to the very end by the user ("subtitle syncing").
- [x] **CC-1** Drop in the final video; Whisper (open source, in the browser) hears it; the script's own words are
  lined up with the audio; nudge timings; download SRT or VTT for YouTube. Takes the video file, not a YouTube link. Moved to the very end by the user, with EX-5.
  Design started (the user, 2026-12-02: "drag a video in, get the subtitles out", using both what the video really
  says and the script, to fix typos). Mock-up: https://claude.ai/artifact/VDfaUyxbwcoMPwTmT8fD21, agreed by the
  user (2026-12-02: A yes, B yes, D yes, C maybe). Drawn as a Subtitles (.srt) format in Export: drop the video, it is heard in the browser (the Whisper of
  SB-8, word timings, the script as a hint), heard words lined up with the dialogue in order; the video decides what
  was said, the script how it's spelled (sounds alike: the script's spelling; said differently, ad-libs: as said;
  not said: left out), each difference a chip with a swap button. Cues: 2 lines of 42, 1 to 7 s, 17 letters a
  second, split at punctuation, never across rows. Open choices: EX-5 in the same step ("Timed from the script's
  timeline"), the hearing kept in this browser or the folder, "update the script to match the video" later.
  Agreed: EX-5 is built in the same step (Timed from: the script's timeline); the hearing and edits are kept in this
  browser, matched to the video's name and size; it lives in Export beside Video. Built 2026-12-02 (lib/subtitles.ts,
  screens/Subtitles.svelte, `hearVideo` in lib/hear.ts): the video heard in pieces of about 30 s cut at a quiet
  moment; a cue list with chips, nudges and typing over; .srt or .vtt. Tested with a stand-in for the model.
- [x] **HI-10** Where you are, in History and the top bar (issue #780, the rest; Kiva's picks and Go 2026-12-16 23:43Z,
  mock-up https://claude.ai/artifact/RyL93UYxRgZY2QckqK9pNR). History: "You are here" with your dot on the newest
  save of your branch (replaces "committed"; beside the dot when above would sit on the line's name), the headline
  "Looking at r1 · you are in Working line", Return became Back to where I am; an official version's "from …" that
  ran into a branch's name shows on hover. Top bar: your branch first, the working line named once there are
  branches, your own state, and "r1 is in review in Shorter cut" as a link into that branch.
- [x] **KP-59** Done 2026-12-17 (issues #846, #849, the user's Feedback in Chrome on Windows at 1920 × 911: "the
  feedback photo being off"): with the timeline's drawer scrolled down, Feedback's picture left out what was scrolled
  away, so what was below moved up and the orange outline, placed from the page, sat about 160 px above the part.
  lib/feedbackshot.ts now copies what can't be seen as empty boxes of their own size and keeps each box's scroll
  (`restoreScrollPosition`), so the copy is laid out as the page is (`feedback.spec`).
- [x] **KP-78, KP-79** Done 2026-12-18 (site crawl, Kiva's "Fix next", picks and Go). KP-78 (pick A, words): the top
  bar's line reads "In review for 5 weeks · Saved · 0:23 of 0:28 recorded" ("0:28 read time" with no take; "Approved
  3 days ago"), not "In review · 5 weeks · Saved · 0:23/0:28" (review, readtime, voice, editor specs). KP-79 (pick B):
  Planning's list buttons are a toolbar strip joined to the box's top, with Lucide's list icons and ← → between them
  (Bits UI's Toolbar; planning.spec).
- [x] **KP-77** Done 2026-12-18 (site crawl, Kiva's "Fix next", pick A and Go; mock-up
  https://claude.ai/artifact/GZuVzymEDvwf4fxJrPrM6f). The first visit asked the same thing three times. Now the
  welcome shows on the folder page only: opening the example answers it, and the Write tour plays as before. The
  example's bar keeps only Take the tour, Start over and Open your scripts folder: Meet the helpers is at a tour's end
  and the helpers' switch is in Settings. Turn helpers off on the welcome also stops tours playing by themselves (Take
  the tour still plays them). welcome.spec, meet.spec, tour.spec, layers.spec.
- [x] **KP-80, KP-81** Done 2026-12-18 (site crawl, Kiva's "Fix next", picks and Go). KP-80: Write's tour card on the
  storyboard timeline (95 words, three times the others) is two cards, "The storyboard timeline" and "Watching it play"
  (Kiva's pick: split, as nothing else teaches the preview, View and Full); tour.test now refuses a card over 60 words.
  KP-81: the example's list shows when its newest History entry was made ("Sam · Nov 11"), not the moment the example
  was written into this browser (`saved` from lib/history.ts `lastSave`; example.spec). A real folder keeps its file's
  time. The template has no History, so it still says when it was written.
- [x] **KP-82, KP-83** Done 2026-12-18 (site crawl, Kiva's "Fix next" and Go). KP-82: the top bar's ⋯ is a
  `role="menu"` a screen reader announces, walked with ↑ ↓ (Tabster's Mover, already in the app for the asset grid;
  lib/tabgrid.ts `tabMenu`), its first item focused as it opens and Esc giving the focus back to ⋯; ? got the same keys.
  Export / Share holds a link box and Copy buttons, so it is a small window (`role="dialog"`), not a menu (menus.spec).
  KP-83: the seven boxes still using `autofocus` (a file chip's rename and add box, a collage layout's name, Who finds
  or films it, a subtitle line, a suggestion being edited) use `{@attach focusNow}`; a rules test refuses a new one
  (collage.spec, editor.spec, rules.test). Not checked with a real screen reader (docs/known-gaps.md).
- [x] **KP-72..76** Done 2026-12-18 (a site crawl in test Chromium at 1024, 1280 and 1920 wide, Kiva's ask "run a
  web crawler that just looks for unexpected behavior"; seen only there). KP-72: the top bar's menus (Export / Share,
  ⋯) sat under the Undo toast and helper cards, being inside the bar's layer; an open menu now lifts the bar
  (layers.spec). KP-73: at 1024 wide a named link's chip spilled its buttons past the column and the page scrolled
  sideways, and the squeezed site left a lone "·" (a flex shrink under 1 hands out only that share of the overflow;
  editor.spec). KP-74: a disabled outline button (History's Back to my newest save, Change name, Clear…) looked
  pressable; it is faded with a plain cursor now (history.spec). KP-75: leaving Write warned "WebGL: context already
  lost" (Pixi's destroy gives it back itself; history.spec). KP-76: after New script, a lesson's Save as a lesson, or
  Credits' + Add a person, typing went nowhere: Svelte's `autofocus` doesn't move the focus off the button that
  opened the box (lib/focusnow.ts; list, lessons, credits specs).
- [x] **KP-68** Done 2026-12-17 (code audit of PRs 861 to 878): with the History ring on an older save the lock was read
  from that save, so Restore could overwrite a published or archived script and drop its status (Editor.svelte now
  reads the line's own status; Delete checks it too); replies on archived scripts still showed and counted; For me's
  "Show all N" counted archived scripts; the stitch "runs past the end" note used a typed ⚠ (now the icon).
  Tests: historyring.spec.ts, list.spec.ts, archive.spec.ts.
- [x] **KP-67** Done 2026-12-17 (Kiva: "how am I supposed to import the zip export into davinci?", then "insets are
  badly sized"; Go on the plan card): Resolve fits each picture to the frame first and reads Basic Motion's Scale and
  Center against that fitted picture (Kiva's test zip: 1080p right, 4K half size, 720p 1.5 times, portrait shifted
  right). The XML now works both out from the fitted size (lib/editxml.ts), the Resolve hint says to bring the media
  folder in first and relink if needed, and the zip carries "How to open.txt" (`howToOpen`). Premiere still unseen.
- [x] **KP-66** Done 2026-12-17 (Kiva: "When playing the insets don't cut smoothly"; Go on the plan card): a clip on
  top got its player only at its cut, so its box stood black 80 to 370 ms (four times slower computer), then the clip
  ran late and jumped back. The clips on top due within 1.5 s are made ready hidden on their first frame
  (lib/onscreen.ts `insetsSoon`), the same player carrying on when it shows; one with no frame yet leaves the clip
  before it standing in its place (`heldOver`, at most 0.6 s). A paused player no longer asks again for the time it
  is already seeking to (the seek started over every frame and never ended). `inset.spec` "on its frame".
- [x] **KP-85** Done 2026-12-18 (Kiva: "the center resizing of an inset on the preview is super choppy"; Go on the
  plan card): a box dragged on the preview was rounded to whole percents at every move (~13 px steps), and sized from
  its middle dot each edge rounded on its own, so the edges moved in turn and the middle wobbled. Mid-drag the box now
  follows the pointer unrounded (`freeBox(..., true)`); it is rounded on letting go, from the middle dot by
  `roundAround` (lib/boxsnap.ts), which keeps the middle still. Files keep whole percents. `inset.spec` "middle dot".
- [x] **KP-86** Done 2026-12-18 (Kiva: "wikipages loading feels buggy I think it might be the window changing size?";
  pick A on the card, mock-up https://claude.ai/artifact/JfCaDg1rAS73pmHfGFJcSy): the wiki window from the script list
  grew with each step of a page being read and drawn (487, 307, 376, 846, 1142 px in a tenth of a second) and shrank
  on going back. It is now as tall as the screen allows, list and page alike, scrolling inside; the page's title is
  the list's from the first frame, not its file's name. `wiki.spec` "keeps one size".
- [x] **KP-87** Done 2026-12-19 (Kiva: "this scroll bar for the script and not the timeline is just distracting in
  the views that don't have the script visible"; Go on the plan card): in Full, Big preview and Storyboard the page's
  own bar (lib/glide.ts, z-index 15) was drawn over the timeline's right edge. While the timeline fills the window the
  page is held still (app.css, as behind a window) and the page's bar goes; back in the Drawer both return.
  `timelinelayout.spec` "the script behind has no scrollbar".
- [x] **KP-88** Done 2026-12-19 (Kiva: "when u change where you are on the timeline could the move controls disappear
  if you are no longer within the insets playtime?"; Go on the card, "hide everything"): a clip on top picked in the
  tracks kept its box, corner dots and dashed outline on the preview, still draggable, after the playhead left its
  time. Now both go while it is off show and come back when the playhead returns; it stays picked, its panel open.
  Pointing at a clip still outlines it, and an empty line's place is still dragged. `inset.spec` "outside its time".
- [x] **KP-89** Done 2026-12-19 (Kiva: "the gaussian splat is showing in the editor but not in the preview", "part
  of it is after you add an animation", "it takes a long time to read a splat"; Go on the plan card): a real capture
  carries colour by direction (`f_rest_*`), and every stage drawing it shared Spark's `extra`, whose textures the first
  stage let go threw away: the Edit window, then the tile and preview after a move, drew black. Each stage now has an
  `extra` of its own (lib/splat.ts). Until its first picture the tile and the preview say "Reading the splat…", as the
  Edit window did; Export › Video's blocks show a splat's view and its own name (not "-edited.png"). Reading Kiva's file
  took ~0.2 s: no speed-up made. `splat.spec` "colour by direction", "still being read".
- [x] **KP-90** Done 2026-12-20 (found building the old maps example; Kiva's Go "yeah go and fix those issues"): the
  same picture listed twice in one row's Files threw Svelte's each_key_duplicate and Write went blank (Review too). A
  path listed twice now shows once, at its first line (`pictureFiles` in lib/timeline.ts, FilePreviews); the Files
  text keeps both lines. `pictures.spec` "listed twice", `timeline.test` pictureFiles.
- [x] **KP-91** Done 2026-12-20 (same Go): a tightly cropped picture was blurry in the Storyboard's frames (old maps rows
  2 and 6): the crop was cut from the 640 px preview. A turned or cropped picture is now cut from the file itself
  (lib/storystills.ts); a TIFF, PDF or HEIC still from its preview. Print's pictures share it. `pictures.spec` "tight crop".
- [x] **KP-92** Done 2026-12-20 (same Go): Settings › Big example said "One long episode… About 145 MB"; it is twelve
  scripts, about 210 MB (release big-example-75d9917f's zip is 222,378,958 bytes).
- [x] **KP-94** Done 2026-12-22 (Kiva: "If you click on a comment it goes to the point in the script but if you start
  typing a reply to it, it starts scrolling down the screen"; "Fix it now" on the card): Reply opened its box without
  the cursor, so the typing went to the page and the first space started playing from the comment's row, the script
  following it down. Reply now puts the cursor in the box, as Edit does. `comments.spec` "KP-94".
- [x] **KP-95** Done 2026-12-22 (Kiva: "I don't like the wrapping of this"; picked dropping the words, Go "build
  it now"): a narrow comment card's header broke "Jordan commented · row" / "3". Now "Jordan · row 3", no
  "commented" or "suggested" (the card shows which), on one line, the end cut with … and shown whole on hover;
  History's comment line the same.
- [x] **HI-11** Comments carried on Split Off and a closing join (issue #780, the rest; Kiva's picks and Go
  2026-12-16 23:43Z): Split Off brings the open comments, suggestions and flags of the line it split from, marked
  "from …" (resolved ones stay behind); a join that closes a branch folds its other open comments under Open in the
  branch joined into ("From closed Shorter cut · 1"), not counted, still answerable and resolvable.
- [x] **BX-12** The small photosynthesis example inside the big Water Cycle example as a second script (Kiva's ask
  2026-12-15, go 2026-12-16 "Queue it, as read"), so Reuse a file, the script list and Find have two scripts to work
  across. `build.test.ts` copies docs/example's episode (files, takes), the two wiki sources it cites, its Guides page
  and template, and writes its History, comments and visits with `fillScripts` (lib/example.ts, shared with the small
  example). Opus.
- [x] **BX-13a** The small example shows today's features (Kiva's ask 2026-12-17 03:33Z, go 21:43Z "Go, both
  examples"): Sam's version makes row 3 a collage in the "big and small" layout, the row 1 photo and a new
  chloroplast drawing taking turns in one place (cut on "chlorophyll"); row 4's picture is cropped, with the leaf clip
  and the ingredients icons on top in two places, layered (`layers`); Sam saves the resolved zoom comment as a lesson.
  The new rows showed the storyboard letting a cut word and a switch line's file names through Cover: both now
  hidden. docs/example's script.md and the takes are unchanged. Opus.
- [x] **BX-13b** The big example shows today's features too (same go): rows 2 and 8 in the "big and two small"
  layout, row 2's big place turning from the sea to the river on "land"; row 3's lake clip sped to fit its line
  (`fit row`); a sunrise on top of row 4; two overlapping clips on top of row 9 (thunderheads, clouds forming), ordered
  by `layers`; row 14's second Helene photo cropped to the eye. The photosynthesis episode beside it carries BX-13a.
  `build.test.ts` checks they stay. Opus.
- [x] **BX-13c** The examples and docs catch up (Kiva 2026-12-18 01:33Z: "make sure the example and GitHub readme docs
  are updated to include the latest stuff"): after PRs 869 to 881, the small example's ingredients icons are stitched
  from "sugar" to "grow" (SW-1), and the big example's sunrise from "sun" to "ocean"; docs/features.md gains the
  Resolve zip's "How to open.txt" (KP-67) and History's formatted notes (KP-33). README unchanged (feature lines go in
  docs/features.md since PR 689). Opus.
- [x] **BX-14** An interview inside the big example (Kiva 2026-12-18 02:07Z: "an interview within the piece with an
  expert"; picks and go 02:12Z on mock-up https://claude.ai/artifact/Jh8wgMmPPMLvBG63E6cmKi; then "whenever we show
  one of something that can have multiple we should have more"): a new section, "Ask an expert" (rows 15 to 18), where
  the narrator hands over, Ana asks two made-up experts, Rhea Vance (hydrologist) and Owen Tate (soil scientist), and
  each answers in their own voice (Kokoro af_bella and am_michael), with their own credit and short name. Row 16
  shows both drawn cards as a collage; rows 17 and 18 each have two clips on top at once: the expert's name tag in one
  corner and a clip in the other. New NASA footage: the opening globe of "A Week in the Life of Rain", the forest
  from the OLYMPEX hill, and the Mississippi from the space station. The cards are drawn by `made.py` (Pillow).
  `build.test.ts` checks the three speakers and the two clips on top stay. No app change. Opus.
- [x] **BX-15a** The small example's History looks like real work (Kiva 2026-12-18 15:29Z: "make an example timelines
  actually look how they would during a real script building process. Like a lot of these dots don't actually
  differ"; picks and go 15:47Z on mock-up https://claude.ai/artifact/BjF73VGeTA3bFLaHKzUpsa: sends as pills, "a real
  week"): Kiva writes it over ten saves on three days (rows 1 and 2, row 3 in two saves, row 4 in three, row 5, a word
  in row 2, the pictures for rows 1 and 3, row 5's source), sends it as r1, Ana sends it back, Sam answers in four
  saves (row 3, row 4, row 1, then the timeline's lines as a tick) and sends r2. No save repeats the one before.
  Opus.
- [x] **BX-15b** The big example's History looks like real work too (same picks and go): Kiva writes rows 1 to 14 over
  two days and Sam the rest (whole sections a save, some rows over two saves, row 1 reworded), a tick for row 9's
  storm sped to 2×, row 5's figure, then r1; Ana sends it back; Maya's Kids' version saves row 4, then rows 2 and 6;
  Sam's Shorter cut takes out row 13, then row 21; the working line slows row 9 (a tick), fixes row 12, joins only
  Maya's row 4 and closes her branch, rewords row 23 and sends r2. `build.test.ts` fails if any save repeats the one
  before; the saves are made by `savesBefore` (lib/example.ts), shared with the small example. Opus.
- [x] **BX-16** Once the big example is all in this browser, See the example (? menu) and Try it with an example
  (first screen) open it in place of the small one (Kiva 2026-12-19 00:06Z: "once someone has the big example, it
  should autoload in the example tab"; picks and go 00:09Z on mock-up https://claude.ai/artifact/LV6CqFN848FASqS3iCwoLz).
  No way back to the small one but Remove in Settings › Big example (Kiva: "they can just use remove big example").
  Getting it still doesn't jump into it (BX-6); the tour and Meet the helpers keep the small example. Its folder gone
  (storage cleared), the small one opens. Opus.
- [x] **BX-17** Both examples have two archived scripts behind the list's archive icon (Kiva 2026-12-19 00:07Z: "also
  where archive in example"; go 00:09Z): Kiva's "How Seeds Sprout", archived as a draft, and Sam's "How Bees Make
  Honey", archived while in review (r1), each with History's Archived entry, so Unarchive puts back a draft in one and
  In review in the other. Made by `fillArchived` in lib/example.ts (docs/example/Episode 01, 02), which `fillScripts`
  runs, so the big example gets them too (a new release); `build.test.ts` fails if either isn't archived. Opus.
- [x] **BX-18a** The big example retold and sourced (Kiva 2026-12-19: "I don't see enough citations... a good video
  that uses every feature and more than once"; Go 00:58Z): "Where Does the Rain Go?", 31 rows (8 new), every figure
  cited to a real page (26 sources in the wiki, each quote copied from its page that day; 24 citations in the words,
  two of them wiki pages, and 14 picture credits), figures no page backs reworded, three silent rows (one with its
  length set, one cut at a time), six stitches (words, a row's end, halfway through a silent row, another clip with a
  gap), a clip that repeats, a collage set by hand, links in Images and files, every text mark and a chemistry
  equation; the History tells how the sources arrived. `build.test.ts` holds it (`sourced`).
- [x] **BX-18b** The graphics move and the clip features double up (Kiva 2026-12-19: "WE CAN USE MANIM?? ... OMG
  THATS AMAZING"): the title, the whole loop and the end card are drawn by Manim (MIT, a build tool only;
  `scenes.py`), two 3D captures are made in code (`splats.py`: a globe wrapped in NASA's Cloudy Earth map with a
  camera move from Africa to the Americas, and a water molecule lying on its side in its file and turned over in
  its row), two storm photos are saved on their sides and turned back, a second clip repeats, and two clips on top
  are sped to fit their turn. `build.test.ts` holds each by its line.
- [x] **HI-12** The History ring is you (Kiva's ask and picks 2026-12-17 18:49Z, mock-up
  https://claude.ai/artifact/2bg557ydwQABomdJaFmQLA): the yellow ring dragged onto an open line's newest save takes you
  into that line (on History; typing saved first), so Write, Review and Assets show it; onto an older save, they show
  it read-only under an amber bar with Split Off from here and Go to newest. Only the ring is carried, the dot stays
  (Kiva). "You are here" follows; Back to where I am became Back to my newest save. With dots lit for a join, the
  drag only moves the base, as before; a click in the list still only looks.
- [x] **BX-18c** Review and the folder (Kiva's pick "Add the upright Short", 2026-12-19): four suggestions (one
  accepted, one rejected that would put older words back, one open, one from a plugin), two comments with a drawing
  on a frame of the video, two with a link to another row, two kept as lessons, a colour and a drawn picture for each
  made-up person, `plugins/` with two small plugins made for the example (Plain words suggests, Shot list lists),
  the wiki page Guides/Try everything (a tick list of the tools a file can't show, each with the row to try it on),
  and a third script: "Where Does the Rain Go? (Short)", upright, published, locked, with its video page. Not in:
  Sketch (not in this repo), and the leftovers listed under BX-18d.
- [x] **BX-18d** Every feature has its place (Kiva 2026-12-19: "we need to actually use every feature"):
  `scripts/bigexample/features.ts` lists all 76 entries of docs/features.md as shown in the example's content (38,
  each with what must be found in the built folder and how often), a tool with a line on "Try everything" (20), or
  the website's own (18). The example's build throws when a feature loses its place, and
  `tests/unit/bigexample-features.test.ts` fails any pull request that adds a feature without giving it one. A
  second wiki calculator (rain to litres) and Phone photos' line came with it. The gaps it found are BX-19.

### From the GitHub issues of 2026-12-17 (unranked; mock-ups first)

- [x] **AS-34** The slim Inset line under the voice-over is gone (issue #845, the user: "Just remove it"): clips on
  top are added from the row's picture line (Clips on top) or the open stack's Add.
- [x] **AS-35** The timeline panel's Add offers Reuse a file… beside Choose a file… (issue #846, the user: "Doesn't
  have a reuse???"), in the add dropdown style the user likes (PictureAdd).
- [x] **PB-28** The preview's words step aside while the pointer is over its picture (issue #848; the user,
  2026-12-17: "What about just when hovering over the preview?"), playing or paused, and come back when it leaves.
  Their size follows the preview's width: 2.6 % of it, 10 to 28 px (was 4 %, 11 to 22 px). Mock-up
  https://claude.ai/artifact/1QxVmp4PuYh8wcpzsbtKCi.
- [x] **AS-36** A whole place (a sequence box too) carried by its name in a row's picture line moves between the
  others, the places between shifting along, with a line on the side it goes in at (issue #849; the user's pick "Move
  between others", 2026-12-17; mock-up https://claude.ai/artifact/Az3iLjWM1s8MByc5iBuZVZ).
- [x] **UX-19** Never the browser's right-click menu, only with Shift (issue #847; the user's pick "Never",
  2026-12-17): a text box gets the app's own Cut, Copy, Paste and Select all (our spell check already opens on a
  click), words picked on the page get Copy, and a place with no menu gets none. Paste asks for clipboard leave once.

### The tour and Meet the helpers fixed (the user, 2026-12-18/19: "the tour has issues too", the list in the thread; Go "thats it, go fix" 2026-12-19 22:38Z; mock-ups https://claude.ai/artifact/Kfj47HoWRGsdrPZ9bNfmNi and https://claude.ai/artifact/H8JH5CmRQUiDvhrkgAy5SG)

- [x] **TR-3** The tour's card and ring on small windows (2026-12-19). A part too tall to leave room beside it (a whole
  row at 1024 wide) is ringed at its top only and the card goes under that (the user's pick A; it sat on the part in
  the window's corner). A row is scrolled clear of the column heads (`data-tour-over`), not only the top bar. A part with
  no size yet (the side panel turning to the Wiki) keeps the ring still: it slid to the page's corner and back between
  Write's cards 5 and 6. A small part in a row keeps the card off the rest of its row where there is room. New words:
  Assets' cards for the asset browser (AS-37), its last card's "blue strip", Saved's line under the script's name.

- [x] **TR-4** The tours from anywhere (2026-12-19). The ? menu has Take the tour (it opens the example, as before) and
  Meet the helpers, which plays on the script that is open, the team's too (the user's pick; the example only when no
  script is); Settings › Helpers has a Meet the helpers button (the user's ask). Join's card shows History itself,
  its filled dot ringed, and the replies card shows a picture of the script list's replies (RepliesPeek: the tour
  can't open the list without leaving the script); the helpers end back on Write.
- [x] **TR-5** More cards act it out (2026-12-19, the user's asks). Watching it play plays the script from the top with
  the sound off and stops when the card goes (the sound as it was; not with reduced motion). Feedback mode's pointer is
  Feedback's orange and its sample box shows the row's real picture, words covered. Select text types a comment in the
  box, its line blinking. Fold a column presses the page's own ‹ (On screen) and opens it again when the card goes.
  The ⋯ card opens a drawing of the first row's own menu. Drop files brings a file in from the window's edge into the
  ringed cell. Only the fold and the play touch the page; the rest are copies.
- [x] **TR-6** History's tour shows the drawing (2026-12-19, the user: "the tour of history doesn't even include the
  graph"). It starts on the timeline of saves (dots, lines for branches, r and w pills), then the yellow ring (click a dot
  to look, drag the ring onto one to go there; "You are here"), and ends on Split Off. Six cards in all.

### More examples, each one kind of work in depth (Kiva 2026-12-19: "All four, cheapest first", "Inside the two we have", "Go, but make sure that it isn't complete ai slop wording"; concepts https://claude.ai/artifact/Th6tbf5KSiv6KdbsC8YHnR)

- [x] **BX-20** A script caught mid-review, as a second script in the example: "Why Is the Sea Salty?" (14 rows,
  words only), Maya's first script on its second round. Six suggestions (two accepted, one rejected with a reason,
  three open, one that would put accepted words back), six comments (three resolved, two kept as lessons, two
  linking to a row), three flags (two "Needs a source"), a History with two split-off lines (Leo's joined and
  closed, Kiva's one-minute cut open), a plan with tick boxes, and two real USGS sources summed up in the wiki
  (`lib/examplesalt.ts`, docs/example/Episode 04). The big example gets it with its next release.
- [x] **BX-21** A maths lesson drawn in code, in the big example: "Why Does π Turn Up in Every Circle?" (12 rows,
  about 1:13, 2.3 MB). Six Manim animations (two seamless loops), two pencil sketches, four equations, two speakers
  with a take on every spoken row, two rows where nobody speaks, three clips on top stitched to spoken words, two
  clips sped to fit their rows, and a wiki page "Pi by hand" with two calculators and one real source (JPL on how
  many digits of π it uses). `scripts/bigexample/pi.py`, `pi/`, `piLesson` in build.test.ts. The same release
  brings the sea salt script (BX-20) into the big example.
- [x] **BX-22** A series, in the big example: "One-Minute Sky", five upright Shorts started from one template, each
  at a different stage. Why Is the Sky Blue? is published (approved, a video page with chapters and a thumbnail);
  Why Does the Moon Change Shape? is in review with a suggestion and a comment the writer disagrees with; Why Are
  Sunsets Red? was sent back with a note, and the row rewritten since has an outdated take; Why Do Stars Twinkle? is
  half written (a note to self, a picture to find, two rows as the template left them); Does the Moon Get Bigger at
  the Horizon? is archived with the reason in a comment. All share an intro, an outro and a logo held in a corner of
  every spoken row; the first three have takes (about 28 s each) and one more clip on top stitched to a word. Every
  picture is drawn in code (18 Manim scenes), every fact cites one of six real NASA Science pages.
  `scripts/bigexample/sky.py`, `sky/`, `skySeries` in build.test.ts.
- [x] **BX-23** A film made of documents, in the big example: "Who Drew the First Map of the World?" (16 rows, about
  2:25, approved). Twelve world maps from al-Idrisi (1154, in a copy of about 1325) to a school atlas of 1840, as
  thirteen scans from the Library of Congress. Every picture is credited to its catalogue record and every date
  cited to it (twelve sources, quotes copied from the records). Seven crops (one close enough to read the word
  "America" on the 1507 map), two maps turned upside down with one edit copied to the other, a scan replaced by a
  sharper one (the History keeps the swap), three collages, two pictures in a corner stitched to a word, a PDF, a
  Word file, three links. Ana's fact check cut a claim the record doesn't make; the comment and the cut are in
  Review and History. `scripts/bigexample/maps.py`, `maps/`, `oldMaps` in build.test.ts.

### Calmer timeline layouts (Kiva, 2026-12-21: "make things less overwhelming and more discrete steps"; mock-up https://claude.ai/artifact/1RhDRnVkfkgNpnR4fFPhWA, picks and Go 2026-12-21 13:30Z)

- [x] **TL-2a** The Storyboard layout spans the window's whole width (Kiva: "Storyboard needs to take up the horizontal
  span", pick "Bigger frames"): the 1,240 px stop is gone, S/M/L stay 5/4/3 to a line, the frames grow.
- [x] **TL-2b** Full and Big preview: the lines for clips on top are always there (Kiva's pick "Lines always there"), so
  picking one moves nothing (the tiles dropped 86 px in Full and the preview rose 86 px in Big preview before). No
  Close there; a script with none yet shows the room's header with Add; Esc lets the picked clip go, then goes back to
  the drawer. The settings box under the tracks already kept its place (the tallest it has been). The big preview
  keeps its size.
- [x] **TL-2c** The drawer only follows along (Kiva's pick "In Full only"): it is as tall as its tracks and one line
  (`DrawerLine.svelte`: what is picked, Play from here, "Change it in Full"), so the script keeps most of the window
  (the drawer took half of it, and 86 px more with the clips on top open). The panel and the lines for clips on top
  are in Full and Big preview only; a clip on top picked from the drawer (strip by click, Enter or Space, a Now chip,
  its box on the preview) opens Full with it picked, and back in the drawer it is let go. Esc in Full lets the clip
  go first (`letGo`, lib/shownas.svelte.ts); Esc in a clip's bar or end menu closes only the menu (it left Full too).
  The open-on-click stack and `lib/keepat.ts` are gone.
- [x] **TL-2d** A clip on top clicked in the drawer no longer jumps to Full (Kiva 2026-12-21: "can it just have the
  change it in full button show up not immediately take you to the full view"): it is picked there, the drawer's line
  names it ("Clip on top · leaf.jpg") with "Change it in Full", and Esc or a click on a row's tile lets it go. In
  Review a strip still opens Full (there is no line there).
- [x] **TL-4** The timeline's own files in Write as small thumbnails in one line (Kiva 2026-12-21: "figure out what we
  want to do with folding the timelines files in the script view"; pick B "small thumbnails in one line, click opens
  Full", Go 17:27Z, built 2026-12-23): in place of the "+2 for the timeline" chip, a row's files only for the timeline
  are 30 × 22 thumbnails under "Timeline", always shown, as many as fit and then "+3"; a click opens Full on the row,
  or on the clip on top when it is one; × on hover removes one. The line is always one height, so rows don't move.
- [x] **TL-3** One Full layout whose preview grows (Kiva 2026-12-22, mock-up https://claude.ai/artifact/SqG19BVLMZauUKppRpBAX2,
  picks "Remember it" and "Three steps only", Go 17:02Z): the switch is Drawer · Full · Storyboard; in Full the
  preview's ⤢ grows it above the tracks (today's Big preview), ⤡ or Esc makes it small; grown is kept in this browser;
  the ` key steps through the three only.

- [x] **KP-93** Feedback's bar at the bottom of the window covers most of the short drawer's scroll strip while it is
  open (the drawer used to be tall enough for it not to matter). Mock-up (2026-12-23):
  https://claude.ai/artifact/PA97WcwKd96JkLF2eLEet7 (Claude's pick: a slim pill in the bottom-left corner).
  Done 2026-12-23 (Kiva's pick: the slim pill in the corner): "Feedback: click a part · U uses the page · Esc stops",
  bottom-left, over the open drawer's hint line or above the folded bar (`stripFoot`, lib/feedback.ts); an e2e check
  at 1280×800 and 1024×700 that it covers neither the bar nor the scroll strip.
### Speed and code structure (Kiva, 2026-12-23: "if there is more stuff we can do optimization wise either in the codebase organization/structure or in processing speed we need to track and plan for that too"; measured 2026-12-23)

- [x] **OR-3** The import rules (.dependency-cruiser.cjs) still let history.ts, chapters.ts and versioncache.ts import
  each other, though that loop is now types only. Done in the audit's PR: the exception is gone, so any new loop fails.

- [x] **PF-23** The start-up download is at 259.3 of its 260 kB ceiling (`npm run size`), and carries what only a
  window opened later needs: Settings (70 files, through List.svelte), the Files window (38 files: the table library,
  the fuzzy search), Feedback (with perfect-freehand), For IT, and the voice store (the list only needs a take's
  length). Plan: fetch each when first opened, as the Editor already does (lib/lazy.ts); move the list's two take
  helpers out of voice.svelte.ts; an import rule keeps them out of the start. Can't change: what any screen shows.
  Checked by: `npm run size` before and after, the locked pictures and a pixel-exact pass of each window, the e2e
  suite. Estimated 80 to 110 kB less. Done (2026-12-23): 259 → 149 kB; Settings, Files and For IT load when opened
  (Feedback stays: its tour steps register as it loads); the ceiling is 155 kB and an import rule holds it.

### Site crawl: clutter, glitches and roominess (Kiva, 2026-12-23: "find unintuitive user behavior and any graphical bugs", "how many steps in general", "keeping the app feeling small and simple even as it gets more functionality", "it really takes up a lot of space on a screen", "more uninterrupted and roomy"; report and numbers in the project files, site-crawl-1223/)

- [x] **KP-110** Export / Share ran off the bottom of a window 800 px tall or less, and its last exports (Subtitles,
  Published video) could not be reached. It now ends inside the window and scrolls (like #789). (PR 973; test tests/e2e/export.spec.ts.)

- [x] **KP-111** On a window 1024 to about 1100 px wide, one open side panel (Comments, Planning or Wiki) makes the
  whole page scroll sideways (the script keeps 860 px). Columns fold for room only with a panel on each side (DK-1);
  folding with one panel too would fix it. A change to a settled behaviour: Kiva's call. Done 2026-12-23 (Kiva's Go): Write folds columns beside one open panel too, by the page's real room.
- [x] **KP-112** Selecting words near the right end of a Dialogue or On screen box puts the "∑ Equation" chip on top of
  the formatting toolbar's Bold button. The toolbar has its own ∑; hiding the chip while words are selected is the
  simple way (a test clicks the chip with words selected, so it is Kiva's call). Done 2026-12-23: the chip hides while words are selected.
- [x] **KP-113** A helper card ("Rows can be moved") stays where it was when its sign goes, even after leaving the
  script for the Export page, where it covers the format list (by design so Got it can be reached; it reads as a
  stray window). Done 2026-12-23: the card leaves 1.5 s after its sign, never while the pointer is on it.
- [x] **KP-114** Opening the example the first time starts the tour by itself, though the welcome card beside it
  already asks "Take the tour / Meet the helpers"; then helper cards show while hovering and typing. Three
  interruptions in the first minute. Done 2026-12-23: tours play only after Take the tour; helper cards wait for a still pointer and no typing.
- [x] **KP-115** The Write, Review, History, Assets switch moves sideways between screens (about 85 px between Write
  and Review) because the buttons beside it change (Send back, Approve, Play). Done 2026-12-23: the buttons' side keeps the room of its widest (lib/keeproom), so the switch stays put.
- [x] **KP-116** An Undo toast ("Row 1 is now a section") reaches over the comments panel and the small preview. Done 2026-12-23: the toasts sit centred over the script, between the panels.
- [x] **KP-119** The Published video page is locked while the drive is down (Kiva, 2026-12-29: "Refuse changes"; mock-up
  https://claude.ai/artifact/VuoCiNN1BpKw2hvC74e71i; picks: the whole page, and keep what was typed as the drive went). Before,
  a field changed in an outage replaced a teammate's newer one, and `video.md` has no History. Now the page is greyed and
  says why; what was typed just before is saved after, unless a teammate changed that field: theirs stays and yours is
  shown to copy (lib/videokept.md). Library check: none needed.
- [x] **KP-123** Clicking an on-hold comment went to its row, but lit nothing there, in Write and in Review (Kiva, 2026-12-29:
  "lines aren't highlighted when navigating to them using on hold comments"; Go the same day). Only open comments were
  marked. Now the card picked lights its row and words while it is the one picked, on hold or set aside from a closed
  branch; other held comments stay unmarked, and putting one on hold still takes its mark away. `hold.spec` "KP-123".
- [x] **KP-124** A right-click while the spelling card was open put the Paste menu under it, and both stayed (Kiva,
  2026-12-30: "you can right click something while in the spell check and it looks weird"; mock-up
  https://claude.ai/artifact/8uxDWXsnAKiHGphJGw1enG; pick "Fixes and Paste together", Go the same day). Bits UI leaves a
  right-click outside an open menu alone. Now a right-click closes any small menu first (lib/menus.md), and on a misspelled
  word opens one menu: the fixes, Ignore, Add, then Paste and Select all. A left-click's card is as it was.

### Three examples (Kiva, 2026-12-29: "I want only 3 examples that each show different feature sets"; mock-up https://claude.ai/artifact/RbhqP66C3qRZ1VRzSzNuBz, Go 2026-12-29)

Three small examples that come with the app, each for its own part of the work and with its own part of the tour, and
the big example as one download with everything in one place (Kiva, 2026-12-29: "I like big example download that show
everything in one place but I like idea of different smaller examples for different things or parts of the tutorial";
Go 05:07Z). Small: How Photosynthesis Works (write and review), Follow One Raindrop (build the timeline), Why Is the
Sky Blue? (finish and publish).

- [x] **BX-24a** Lighter footage (Kiva: "can we make the footage more lightweight?"): 720p, no 4K, each clip only as
  long as its rows use. Built 2026-12-29: the whole folder 229 MB to about 100 MB.
- [x] **BX-24b** The three small examples, the sea salt script's review story moved into Photosynthesis, and the big
  example trimmed to the rain episode with the three beside it, its footage 960 px wide ("still feels like too much"):
  about 45 MB. The other scripts, the archived ones and the template went (Git keeps them). Built 2026-12-29.
- [x] **BX-24c** Each small example has its part of the tour, named under its title on the list, with three new cards on
  the published one: why a published script is locked, its video page, and the exports. Built 2026-12-29.
