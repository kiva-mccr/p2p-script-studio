# `src/screens/Header.svelte`

The bar at the top of a script: a folder icon (back to the list, AP-27), the title, and the save status and length beside it, the Write · Review · History · Assets
switch with what's new for you on Write and Review (RV-21, `writeCount`/`reviewCount`, 0 on the tab you're on) and the number of missing files, "… is editing", the review buttons (Send for review, Send back to writer,
Approve), Play (AU-2: ▶ Play, then the time; no ■ since SB-25, the playhead stays where it is paused; shown in Write once a row has a take; "Row n only" while a take plays alone, AU-13), and two menus (asked by the user, to keep the bar short): Export / Share, with Share (Copy link,
Copy for Teams, EX-10) above Export (Print…, Fountain, Final Draft, Voice-over and later exports, each opening the export screen, EX-9), and ⋯ with Find and replace (Write only, AP-32), Teleprompter, Credits (AP-31, `Credits.svelte`, mounted by the Editor) and Settings (AU-3, `Settings.svelte`).

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/editor.spec.ts`, `review.spec.ts`, `print.spec.ts`,
  `conflict.spec.ts`, `settings.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- The Write · Review · History · Assets switch keeps its place between tabs (KP-115): `.right` keeps the room of
  the widest its buttons have been on any tab (`keepRoom`, an empty `.room` first, lib/keeproom.md), so Send back, Approve or Play coming and going
  no longer pushes the switch about 85-112 px sideways. Its right edge stays put; a count's badge still changes its width.

- #789: the Send back, Still open and Send for review menus (`.approve-menu`) are at most the window's height under the
  bar (`--bar-h`, less 32 px: the menu starts a little below the bar's measured height) and scroll, so a long note never
  runs off the bottom with the buttons under it.
- KP-110: Export / Share (`.share-menu`) is held the same way: on a window 800 px tall or less (the example's bar takes
  52 px more) its last exports ran off the bottom where no scroll reached them. Its blocks don't shrink
  (`flex-shrink: 0`): the menu scrolls instead of squashing the Teams preview. Its contents have `scroll-margin: 0`: the bar's own
  scroll-margin (below) made Shift+Tab leave the focused link box hidden above the menu's top.

- Write and Review take turns (RF-1, lib/turns.md): `closed` is the tab the step closes, drawn greyed with a lock
  and `aria-disabled` (tests click it with `force`). A click opens the cue under the tabs (`menu = 'turn'`, a region
  named "Write is closed" / "Review is closed"), and the button that opens it pulses; the cue's own button opens that
  step's panel, on the tab it lives on. The cue sits inside `.modes`, whose button style it undoes for its own.

- "Getting N new files…" after the length is `CopiesLine.svelte` (LF-1d): copies to the folder on this computer.

- "Couldn't save" has the copy icon (AP-41), keyed by `SAVE_FAILED` from `lib/saving.svelte.ts`, which records
  the error with `problem()`.
- One menu is open at a time (`menu`). It closes on Esc, on a click outside both menus, after choosing, and a
  moment after a copy (the item says "Link copied" or "Copied, paste it in Teams"; a failed copy says so in the menu).
  Tests open ⋯ with the "More" button, and an export with "Export" (it matches "Export / Share") then its item.
- ⋯ is a `role="menu"` (KP-82): its items are `menuitem`s (tests click them by that role), ↑ ↓ walk them through
  `tabMenu` (lib/tabgrid.ts, Tabster), the first takes the focus as it opens, and Esc gives it back to ⋯. Export / Share
  is `role="dialog"` ("Export and share"), not a menu: it holds a link box and Copy buttons, which a menu can't.
- Copy link copies `shareLink(location.href)`, which opens on Review (RV-10).
- Share shows the link itself (a read-only field, its Copy named "Copy link" for screen readers and tests) and the
  Teams message as it will look (#234, EX-28, board 87): opening the menu asks `onShare` for it (which saves what is
  waiting) and shows its HTML, already escaped by `lib/share.ts`, in an `inert` box so its links are a picture only.
  Copy for Teams asks again, so the copy is never older than the click. Its buttons sit in `.share` blocks, not
  straight under `.menu`: tests that list `.menu > button` see only the exports. The menu sets `white-space: normal`:
  the bar's `.right > *` nowrap ran the preview's credits line out of its box (seen on the live site).
- Copy for Teams hands the clipboard promises (`ClipboardItem`) and asks `onShare` for the text, so the click still
  counts while the Editor saves and reads History. The text itself is `lib/share.ts`.
- A new export goes in the Export menu and in `Export.svelte`'s formats (`Format`), with its own `Export<Name>.svelte` (Export.md).

- Approve with something still open (`loose`: comments, suggestions, missing files) opens a panel under it, like the
  menus (mock-up 20, RV-5): each line goes to that item (`onLoose`), Keep reviewing or Esc closes, Approve anyway
  approves with the History note "Approved, N still open". It warns and never blocks; nothing open approves at once.
- Send for review opens a panel under it with a note for the reviewers (RV-8, mock-up 26), like Approve's: optional,
  focused on opening; Cancel or Esc closes it and keeps the note (`sendNote`) until sent or the page is left. Its
  region and its button are both named "Send for review": tests pick the button inside the region. Opening it asks
  `nextVersion('r')` and then says "It becomes r3 in History." or "Still w2: …" (RV-9, #240); the Editor makes the
  version. Approve asks `nextVersion('ap')` on hover or focus (and with the still-open panel) for its title and the
  panel's "It becomes ap1 in History."; an approval always makes one. Names are coloured by `.version-tag` (app.css)
  with the name's letters (`seriesOf`) as a second class.
- Send back to writer opens the same kind of panel; its content is the Editor's `backMenu` snippet (`SendBack.svelte`,
  #248), given a way to close the menu. It tops Write's Comments tab.
  Its region and button are both named "Send back to writer": tests pick the button inside the region.
- Send for review shows only in Write (asked by the user); Review has Send back to writer and Approve, and History
  and Assets show neither. Tests that send for review go to Write first.
- It only shows and asks: switching tabs, the status and exports are done by `Editor.svelte` (`onMode`,
  `onStatus`, `onPrompt`, `onExport`, `onPlay`), which saves what is waiting first.
- The button names contain "Write" (Send back to writer), so tests pick the Write tab with `exact: true`.
- The bar is always `position: sticky` (UX-4, board 75; it used to stick only while playing). Its height, border
  included (`offsetHeight`), is `--bar-h` on the page's root while a script is open: Write's and Review's column
  headings, Find, the Planning panel and the Review comments stick under it, and `html`'s `scroll-padding-top` keeps
  scrolled-to things out from under it. Something new that sticks to the top must use it too.
  In the example the "Example ▾" tag sits beside the name (RM-1, screens/ExampleTag.md); the blue strip the bar
  used to stick under (issue #203) went.
  That padding counts the bar's own place as hidden, so focusing a button in it scrolled the page up (UX-3's test found
  it); everything in the bar has a scroll margin one bar lower, which keeps it "in view".
  It covers the top of `main`, so a test must not click there to leave a text field (`play.spec.ts` blurs instead).
  Its z-index (7) is over the timeline drawer (4) and its preview: in a short window the preview reached the bar and
  took the click meant for Pause.
- UI-3 (2026-12-12, board C of the top bar mock-up, Kiva's pick): under the name, one grey line (`.sub`) holds what is
  true of the script: its state with a coloured dot (`.state`, once a green pill on the right), Saved and the length.
  Each fact after the first gets its " · " from CSS. Everything else in the bar stayed where it was.
- "In review" (outside Review) and "Approved" say where the script stands, and for how long ("· 2 days", #230,
  `stateAge` from `lib/statusage.ts`; who and when on hover). The label is its own span, so tests' exact "In review"
  still finds it; `.age`'s "· " is CSS. The age hides under 1180 px (a media query: a container query on the bar
  would make it the containing block for the fixed windows inside it). The Editor reads History again after a status
  change's entry (`onEntry` also runs `readCounts`), so a fresh "just now" shows at once.
- In words since KP-78 (site crawl, Kiva's pick A, mock-up https://claude.ai/artifact/ErLc8TQkjK2G2BPtpUgPsP): "In
  review for 5 weeks" (nothing after "In review" in its first minute), "Approved 3 days ago" / "Approved just now";
  the age's span is `.age.words`, with a space for its CSS. Published and Archived keep "· Dec 10". The length reads
  "0:23 of 0:28 recorded", or "0:28 read time" with no take (`voiceText` from the Editor stays "0:23/0:28"). UX-13 added links beside them ("Approve in
  Review", "Send for review in Write"); the user had them taken out (2026-11-15): the state beside them says enough.
  Ctrl+F in Review goes to Write and opens Find (`findKey` in `Editor.svelte`).
- While the browser's OK to edit the folder is lost (`status` 'locked', mock-up 18 option A), the status reads "Not
  saved: the browser needs your OK to edit the folder" with an Allow editing button (`onAllow`). That is too long
  for one line beside the tabs, so the breadcrumb stops shrinking (`.crumbs.locked`) and the bar wraps (a click on
  the button was being caught by the tabs when it overlapped them).
- The save status sits beside the title (AP-16, the user's pick from mock-up 17), not among the buttons. At 1280 px
  the bar stays on one line with Send for review, Play, the total and Export / Share: the title shortens with "…"
  (`.crumbs` shrinks, down to its 280 px basis, and then the bar wraps rather than squash the name to a stub). With
  "… is editing" too it wraps. `editor.spec.ts` measures this; CI installs Inter so it measures the app's own font.
- The length (AP-12: "0:25", or with takes "0:14/0:35") follows the save status in the breadcrumb, "Saved · 0:25"
  (AP-27, mock-up 30 option A; the user dropped "1 of 5"). The "· " is drawn by CSS so `.voice`'s text is just the
  time, which the tests read. It is hidden while the status is red (`bad`), so the warning is never pushed off.
- The folder is only an icon: its name is in `aria-label` and `title` ("Back to Video Scripts"); tests click the link
  by that name (a part match on "Video Scripts" still finds it).
- A failed save shows the browser's error name in the bar and all of it on hover (`problem`, FX-1), so the user can
  report what a real shared folder said.
- "… is editing", or "Sam · 12 min ago" when nobody is, and the list of who has been here are
  `Presence.svelte` (AP-37), given `editors`, `folding` and `seen`.
- `heldCount` (RV-19): with comments on hold, the Send for review box says they come back into the open list.
- One line at 1280 in Write and Review, Presence shown (the user, 2026-11-15): tabs 12 px each side, the right group's
  gap 6 px, crumbs wrap below 260 px, Review's opener reads "Send back" (its name stays "Send back to writer"), and
  Presence is short. Anything new in the bar must keep Review at 1280 on one line (`review.spec`'s one-line test).
- The tabs sit in the middle of the window (#188): `.crumbs` and `.right` have the same flex (1 1 260px), so they
  share the room either side. Change one and change the other, or the tabs drift off centre.
- Play's speed badge (AU-15) shows `playback.shown`, which waits while the timeline's slider is held.
- Spinners (AP-75): on Assets until `filesChecked`, on Review or History while `going` (saving first). They carry no
  label, so the tabs keep their names; the title says why.
- The branch worked in (HI-4c) shows as a small pill after the title; script.md's is "Working line" (#780, Kiva's
  pick A: your branch first), shown only once the script has open named branches (`branched`, read by the Editor),
  so a script with none looks as it did; the Editor passes it only on script.md (`!file.branch`), or a named branch
  flashed "Working line" while its name was still being read. A named branch's name is in `data-hide`, the working line's is not.
- HI-4d, #780: when another branch is the one in review (`elsewhere`), the grey line says this branch's own state first
  ("Draft", `OWN`), then a link "r1 is in review in Shorter cut", before Saved and the length so a narrow window clips those first (`onElsewhere`: the
  Editor's `reviewThere`, into that branch on Review). Send for review is disabled with a title saying why (one branch
  is reviewed at a time). In the branch that is in review the state is as it always was.
- The link is a `button.link` (inline-flex): its words are one inner span, or the space before the name collapsed,
  and the underline is on that span, so the " · " the grey line puts before it is not underlined.
- YT-1: a published script's pill reads "Published · Dec 10" in blue (`.state.published`), the date from History's
  entry (lib/statusage.md); Export / Share's menu ends with Published video.
- `locked` (YT-1c): no Send for review and no Credits. `outThere`: another branch is the published one, so a
  pill names it ("Published · Dec 10 · Working line"); a named branch's name is the person's words (`data-hide`).
- ⋯ › Plugins (PL-1a, `onPlugins`) opens the Plugins window, which the Editor mounts; in every tab, published or not.
- ⋯ ends with Archive script, or Unarchive on an archived script (AP-80, `archive`), under a line; none while an older
  save is looked at. The pill reads "Archived" with a square grey dot and the date (`statusAge`).
- An open menu lifts the whole bar to `--z-pop` (`header:has(.menu)`): the menus are inside the bar's layer, so
  at `--z-bar` the Undo toast and helper cards covered them (site crawl 2026-12-18; layers.spec.ts).
- Approve's Still open shows a comment's row links (RL-1) as their words (`linkWords`; review.spec.ts RV-5).
- Export / Share ends with Pre-screen › Screen with an assistant… (WL-2f, `onAssist`): the Editor mounts the window.
