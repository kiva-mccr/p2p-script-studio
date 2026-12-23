# `src/screens/Feedback.svelte`

Feedback mode (AP-48, board 71): started by Feedback… in the ? menu of the top bar (`HelpMenu.svelte`, through
`lib/help.svelte.ts`; mounted once by `App.svelte`),
the strip and orange outline while picking, and the panel by the picked part: a note, the picture (ticks: add it,
blur the script's words, say which script), Open on GitHub, Copy instead, Cancel.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/feedback.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls
- The tour's Feedback row is picked with room for the whole card (`roomyRow`): its floor is the pill's own top worked out on the spot (`stripFoot`), not `STRIP_ROOM`, since the pill is placed a frame later. A row 2 px short made the tour cut the orange outline's foot off (RM-1, 2026-12-23).

- TR-5: the tour's sample box takes the row's covered picture with `makePictures` once the box opens (grey bars until
  it is made), and frees its address when the step goes. The sample pointer is the outline's orange (`--flag-mark`).

- The sealed app (SE-10) opens no website: only Copy, and no GitHub line.

- While picking, clicks, presses and keys are caught on `window` in the capture phase, before the page's own
  handlers, so the click only picks (no recording starts, no box gets the cursor). Anything inside
  `data-feedback-ui` works as normal. Esc stops.
- Use the page (or U) pauses picking (issue #354, board 94): nothing is caught but Esc and U, the strip is grey
  (`paused`) and there's no crosshair. It replaced holding Shift (AP-49), which took Shift+click (a new tab) from links.
  U is only taken outside a text box, so a "u" can be typed. Menus opened while paused stay open for picking: U is a
  key (menus close on a press away or Esc), and a press on the strip stops there (`stopPropagation`), else Pick's press
  reached the menus' close-on-press listener on `window`. Once picking, the capture listeners stop that listener.
- A scroll bar (the timeline's, issue #252) is dragged by the browser whatever `preventDefault` says, and no click
  follows a press on it: so a press on one (`onScrollbar` in lib/feedback.ts) picks at once, and the box is scrolled
  back to where it was until the button is let go (`keepScroll`). The page's own scroll bar still scrolls. Paused, a
  bar drags as usual. Since UX-17 every bar is the app's own (lib/glide.ts), an element: a press on one is held like
  any other part and picked as "Scroll bar"; the page's (`.glide-page`) is let through (`left`). `onScrollbar` stays
  for any box still showing the browser's bar.
- Open on GitHub copies the picture first, then opens the issue page: Chrome lets a page open a tab a few seconds
  after a click, so the await is fine, but the other way round the clipboard fails once the new tab has the focus.
- The panel is placed by its measured size (`placePanel` in lib/feedback.ts): below the part, else above, else
  shifted to fit. Placed by a guessed height, it opened above a part and was cut off at the top (a bug the user hit).
- The strip is a slim pill in the bottom-left corner (KP-93, Kiva's pick 2026-12-23, mock-up
  https://claude.ai/artifact/PA97WcwKd96JkLF2eLEet7), not under the top bar: its `bottom` comes from `stripFoot`
  (lib/feedback.ts), 16 px, lifted above any timeline control it would lie over (folded bar, the drawer's scroll strip
  and arrows, the drawer line's buttons: Review's drawer has its scroll strip at the foot). It is placed again, once a
  frame at most, on any change to the page (a MutationObserver on the body) or the window: a timeline that mounts
  later (a tab, a script opened while paused) was missed when only the first one was watched (the fix's own review).
  The wide centred strip used to cover the shorter drawer's
  scroll strip. The tour's pointer starts on it and the tour's room above it follows `foot`.
- Both pictures (covered and not) are taken once per pick, from the same moment; the ticks only choose which one
  shows (issue #244). A slow picture from an earlier pick never lands (`made` counts picks); old URLs are revoked.
- In the big example (BX-4, `big.open` from lib/help.svelte.ts) the ticks start uncovered and naming the script, as
  it is public; elsewhere covered and unnamed. They're set in `start()`, so a tick changed stays for Pick again and
  goes back to the default once Feedback is closed.
- Nothing is sent by the app: GitHub's page shows everything before the person presses Submit.
- The note starts empty for each piece of feedback: Cancel or Close clears it, and so does picking again after it was
  sent or copied. It used to be one value for the whole visit, so the last note came back (a bug the user hit).
- The picked part's outline goes with its tab (AP-79, Kiva, 2026-12-10): Write is moved out of the page while another
  tab shows (TS-1, lib/aside.ts), with no scroll to say so, so the outline stayed where the row had been. While the box
  is open a MutationObserver on the page places it again (once a frame at most): gone while the part is out of the
  page, back when its tab is. The box itself stays open. Leaving the window (`blur`) clears the hover outline.
- The picture can be marked to point at the spot (AP-78, MarkPicture.svelte): a click rings, a drag draws. `marks` is
  one list for both pictures (covered and plain are the same size), cleared with them by `clearPictures`. Open on GitHub
  hands the clipboard `withMarks(...)` as a promise, so the click still counts while the marks are drawn on. The line
  under the picture keeps the height of Undo and Clear before they show: else the box grew and moved 10 px at the first
  mark, so a drag right after it started in the wrong place (seen on the live site).
- The orange ring is kept inside the window (`ringBox` in lib/feedback.ts): a part as big as the window (the Settings
  or Assets backdrop) put its ring 3 px past every edge, so none of it showed (issue #216).
- The tour's Feedback step (AP-53, issue #202) shows the strip and an outline on a row on screen while
  `feedback.tour` is 'feedback' and the mode is off: inert, nothing is caught, so the tour's own keys and buttons work.
- In that step the outline is the tour's part (`data-tour="feedback"`, issue #328): drawn under the tour (z-index 29)
  so the tour's card covers it, never the other way round, and lit by the tour's hole. The strip is `data-tour-clear`:
  the card keeps above it.
- The tour's Feedback step plays through (Kiva's pick, 2026-12-07): a drawn pointer moves from the strip to the row
  (0.9 s), the outline comes on, it clicks, and a sample box (`.panel.demo`, inert, marked `data-tour-avoid` so the
  tour's card sits clear of it) fades in at the row's right, above the strip. Reduced motion shows the end at once.
  The outline is in the page from the start (faint), since the tour measures it to light the row. The effect's `place`
  is untracked: reading `demoPart` in it made the effect restart itself, and the pointer never moved.
