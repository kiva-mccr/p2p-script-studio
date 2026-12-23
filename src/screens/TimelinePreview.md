# `src/screens/TimelinePreview.svelte`

The storyboard timeline's preview while playing (#226, board 85): the picture of the moment (`PreviewShot.svelte`),
its label, the time, ⤢ and ✕, and the text over it (SB-23 / SB-26: `said`, the dialogue's words with one lit, at the
foot; `title`, the on-screen text, at the top; either or both). Its own file so Timeline.svelte doesn't grow. AS-29:
`pointed`, the clip on top pointed at in the tracks (InsetStack.svelte), has its box outlined over the picture, solid
when it is on show now and dashed when not (`data-outline` "on" / "away"; tests/e2e/inset.spec.ts). Step 7 (AS-30d): the boxes
that can be grabbed are `PreviewBoxes.svelte` (`grabs`, `grabbed`, `onGrab`, `onPlace`, `onHover`); the box being dragged
(`dragged`) moves the picture in it (an inset, or a collage place through PreviewShot's `boxes`) before it is written.

- **Used by:** `screens/Timeline.svelte` (the `preview` snippet). **Tests:** `tests/e2e/timeline.spec.ts`; the box's
  maths `tests/unit/floatbox.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- DR-2 (Kiva's pick: the pencil on the bar): `draws` are the plugins added, `onDraw` the pencil's doing, given the
  picture's element (`.screen`, without the bar) to copy. One plugin: a plain button; several: AddMenu's list
  ("Draw in Sketch"). The bar's look is put on AddMenu's button from here (`.pbar :global(button)`). With the pencil
  the docked bar shows the time without the total (not drawn, rather than hidden: tests read `.pbar span`), and the upright docked bar's buttons are 22 px: five
  buttons at 26 px ran 18 px past its 140 px. The card of words is marked `data-frame-words` for the copy.
- The speaker before ▶ (AU-16, the user's pick: here only) mutes the script (`setMuted`, lib/speed.svelte.md); red
  while muted (`aria-pressed`). Big and upright bars use narrower buttons and gaps so the big preview's ✕ fits at its 200 px least
  (a 202 px wide one had no room for the time and cut ✕ off); the
  140 px upright docked bar has no room for the time and doesn't draw it (the top bar's Play shows it).

- The videos play with ▶ (`on`), not once the first take is heard: holding them for the take (PB-15) made the first
  cut's row gap about 100 ms on the big example (20 without), every run; a video off the clock is put right by
  MediaPlayer's follow (PB-1).

- The clock (time / total) is the app's, so Feedback's Cover leaves it readable (issue #334); the card's words are
  `data-hide` (lib/feedback.md).
- Three places: `.docked` in the open drawer, right of the tracks (220 px, upright 140 px); folded, `position:
  absolute` above the drawer's right end, capped by `--room` (the screen's height less the top bar, `--drawer` and its
  gap and bar) so upright never runs off the top of a short window; `.big`, `position: fixed` at the kept box.
- Big or small is remembered in this browser for every script (SB-25, `timeline-preview-big`, kept by Timeline.svelte,
  which owns `big`).
- Big: the bar is on top (the handle; a press on its other buttons doesn't drag), the resize corner is `.corner`.
  Both use pointer capture; the box shown is always `fitBox` of what was asked (`lib/floatbox.ts`), and only that is
  kept (`timeline-preview-wide` / `timeline-preview-upright`), on letting go or each arrow key.
- The corner follows whichever way the pointer went further (across, or down in the picture's shape):
  `Math.max(dx, dy / ratio)` only ever grew it.
- The room is the window less 12 px at each side, the top bar (`--bar-h`) and the drawer (`drawer`): never over
  the timeline, never under the top bar. It leaves out the side docks too (LY-1, Kiva's pick 2026-12-14: open, wide
  or folded to tabs, lib/docked.svelte.md), so a panel opening moves the preview beside it. Big, its layer is
  `--z-preview`, inside the drawer's: every window covers it.
- The time never wraps (it ellipsizes): a wrapped bar made the small upright preview taller and ran it under the top
  bar in a short window.
- ▶ / ❚❚ (`.pp`, AU-13) sits after the time, not at the bar's left: the big preview's bar is grabbed there to move it.
- Both lines (SB-23) are `data-hide` (the script's words) and `pointer-events: none`; the title (on-screen text, SB-26)
  is dark on light at the top, under the tag, its equations as KaTeX's pictures (`texImage`, lib/texpicture.md, EQ-2; plain until made; its foot is a border, not padding, so a tall equation on a third line can't show in it; lib/previewhost.svelte.ts makes `title` again only when the words change, else KaTeX drew again every frame), at most two lines (one in a preview under 400 px wide), so it never meets
  the dialogue at the foot. The dialogue: at most three lines, its size
  from the picture's width (`cqw`, the screen is a size container), never under 11 px.
- AS-22: the inset is a `MediaPlayer` (or an `<img>`) in a box over `PreviewShot`, outside the Pixi stage, keyed by its clip so each clip gets its own player; it follows the script's clock as a plain clip does (`follow`, `at`), muted. It sits before the tag and words in the page, so they stay on top.
- AS-22 review: the inset comes after `.pcard` in the page, so a placeholder's or a row's words card never covers it (the video draws the inset over cards too).
- AS-25: one box for each inset on show (`insets`, bottom to top), keyed by its clip; a box set by hand is placed by `insetBox`'s third argument.
- The outline's class is `ring`: app.css has a global `.outline` (a button's look, white, 44 px high) that filled it white over the clip (found in step 7).
- The tag is `pointer-events: none`: it sat over a box in the top left corner, so a press there missed the box.
- PB-28 (issue #848, Kiva 2026-12-17): the words over the picture (`.cap`, the On screen title and the dialogue) fade
  out while the pointer is over `.screen` (CSS `:hover`, playing or paused) and back when it leaves; their size is
  `clamp(10px, 2.6cqw, 28px)` of the preview's width (was 4 %, 11 to 22 px: too big in the big preview).
- TL-1: `filling` (the timeline fills the window) hides ⤢ and ✕: there the preview is always there at its size
- TL-3 (Kiva's Go 2026-12-22): in Full the Timeline passes `grown` and `onGrow`, and ⤢ shows again (✕ never): it grows
  the docked preview above the tracks (lib/shownas.svelte.ts `grow`, remembered); it is not the drawer's floating
  `big`, which stays hidden while filling. In Storyboard `grown` is undefined, so no ⤢.
  (lib/shownas.svelte.md).
- KP-66: the clips on top are one keyed list of players (`players`): held, on show, coming. A coming one is
  `opacity: 0` (never `visibility: hidden` or `display: none`) and paused at its start, and keeps its player when it
  comes on show, so a cut needs no new player (made at the cut, its box stood black up to 370 ms, then ran late). A
  clip on show with no frame yet is unseen and the clip before it in that place stands (`data-held`) on its last
  frame, at most `HOLD` ms. Only boxes on show (and held) carry `data-inset`; coming ones carry `data-coming`.
- KP-66 review: which clips stand is worked out before the page is drawn (`standing`, from the clips on show the frame
  before), so the standing clip never leaves `players` (gone for one frame, its player was made again: black). One
  player per key across the three lists; `ready` is per key and URL (a copy into memory loads it again); a standing
  clip gets no `at` (put at its stale time, it sought and lost its frame).
- A splat on top (GS-1) is a `SplatStill` (`fill`) from its edit's view, or with a camera move (GS-2) a `SplatShot`
  gliding over its turn (`slot`) by the script's clock; ready once drawn (or not). Asked at 320 × 180
  (drawn twice that): at 640 × 360, reading it back took ~30 s in CI and held up every splat picture behind it.
- A collage in its first layout has no `boxes`: one of its places dragged starts from `collageBoxes`, so the picture
  follows the drag there too (handed to PreviewShot as `moving`, never as `boxes`) (it stood still until letting go; found 2026-12-18 with the collage drag fix).
- DR-3b: a clip on top that is a see-through video (`clear`, asked of lib/seethrough.ts by its address as it comes
  up, usually while it is still made ready hidden) has class `clear`: no border, no black ground, so the picture
  shows through and the drawing reaches the frame's edge. Tests: `tests/e2e/seethrough.spec.ts`.
