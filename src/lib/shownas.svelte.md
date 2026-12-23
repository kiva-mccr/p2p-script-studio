# `src/lib/shownas.svelte.ts`

How the timeline is shown (TL-1, Kiva's picks 2026-12-17, clickable mock-up
https://claude.ai/artifact/LaafX1oyu6isKRwTodusBd): `is` is the drawer, `full` (the whole window, a bigger preview
beside the tracks; `grown`, a big preview above them: TL-3, mock-up https://claude.ai/artifact/SqG19BVLMZauUKppRpBAX2,
Kiva's Go 2026-12-22 made Big preview Full's ⤢; `look` is `big` then, the arrangement the parts follow) or `board` (BD-2, Kiva's pick 2026-12-18: the
storyboard filling the window, screens/TimelineBoard.md). A class made in `Timeline.svelte`, given
its values as getters (screens.md: a job is a class in its own file).

- **Used by:** `screens/Timeline.svelte` (the switch is `screens/TimelineLayout.svelte`). **Tests:**
  `tests/e2e/timelinelayout.spec.ts`.

## Rules and pitfalls

- One timeline shown three ways: `set` only changes `is`, and the Timeline places the same parts again, so the zoom,
  the scroll, the picked block, the playhead and playing carry over ("having all the views synced", Kiva). Never a
  second timeline or a remount of the tracks for a layout.
- Leaving the drawer unfolds it; back in the drawer, the script shows the playhead's row (a hold's or placeholder's
  `after`), a frame later, once the drawer is back at the foot of the page.
- Not remembered: a script opens in the drawer.
- Filling, the page behind is held still and its bar goes (KP-87, Kiva: "just distracting"): app.css's
  `html:has(.timeline.full)`, and `set` calls glide's `redrawBars()`, since nothing else tells the page's bar.
- Keys (lib/keys.md): ` (`Backquote`, read by its place, under Esc; Premiere's "fill the screen" key) steps Drawer →
  Full → Storyboard (TL-3, Kiva's pick "Three steps only": never through grown, which Full keeps), never while typing in a box or with Ctrl, ⌘ or Alt. Esc is a layer only while filling, so a menu
  or window opened since (a newer layer) hears it first. Both are heard only while the Timeline's section is on
  screen (`within`), so Write kept alive behind Review doesn't hear them.
- Filling the window, not the browser's full screen (Kiva's pick): Esc stays the app's, and Chrome's "Press Esc to
  exit" never shows. F11 still hides the browser's bars on top.
- Filling, the preview is always there, docked at its size (Kiva, 2026-12-17: "doesn't have the preview open as
  intended"): a preview closed (✕) or made big (⤢) in the drawer, kept in this browser, left Full and Big preview
  with none. The Timeline renders the docked one whenever filling, passes `big` false to it, and hides the floating
  one and Show preview; TimelinePreview's `filling` hides ⤢ and ✕. Back in the drawer it is as it was left.
- Esc while filling lets a picked clip on top or line go first (`letGo`, TL-2c), then goes back to the drawer. The
  stack's own Esc layer (screens/InsetStack.md) does the same when it is the newer one; picked from the drawer, the
  two layers are made in one turn and this one is on top, so it must not leave with the clip still picked.
- Grown (TL-3) is remembered in this browser for every script (`timeline-full-grown`, Kiva's pick "Remember it"), apart
  from the drawer's floating ⤢ (`timeline-preview-big`). Esc while grown makes it small before going back to the
  drawer (after `letGo`); the bar's arrow goes straight back to the drawer, keeping grown for next time.
