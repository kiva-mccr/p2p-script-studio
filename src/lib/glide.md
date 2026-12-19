# `src/lib/glide.ts`

Scroll bars that glide when dragged (UX-17, mock-up agreed by the user, 2026-12-07,
https://claude.ai/artifact/21rrmhoUXPK7VtasCpDg2z). Chrome eases a wheel turn but moves a box straight to the mouse
while its own bar is dragged (about 10 px of a long comment list for each pixel the mouse moves), and nothing a page
says changes that (`preventDefault` on the press doesn't stop it). So every scroll bar is the app's own: a thin grey
thumb that glides a third of the way to where it's dragged each frame, as the wheel does. The wheel, keys and touch
are still the browser's.

- **Used by:** `main.ts` (`glidePage`, the page's bar), `{@attach glide}` on every box that scrolls (Review's comments,
  every `Window` (screens/Window.svelte) and Settings' page of sections, the
  timeline's body, Planning, Export's previews, the list's table, menus and pickers, subtitles, Feedback's panel,
  the teleprompter with `data-glide="dark"`, and every text box that can scroll), `glideInside('pre')` on a wiki
  page's code blocks. **Tests:** `tests/unit/glide.test.ts` (the sums), `tests/e2e/glide.spec.ts` (a drag glides, the
  page's bar, and a sweep that no box on any tab or the timeline shows the browser's own bar).

## Rules and pitfalls

- A new box that scrolls gets `{@attach glide}` (else it keeps the browser's bar, and `glide.spec`'s sweep fails).
  A box with `scrollbar-width: none` (the timeline's tracks, whose bar is the strip, SB-18) is left alone.
- A box's own bar is made see-through (`scrollbar-color: transparent transparent`), so it keeps its room and nothing
  moves; the track is placed over it, beside the box in the page (`el.after`, absolute, or fixed for a fixed box,
  with the box's z-index), so it moves with the box and a window opened over it covers it.
- The page's own bar can't be drawn over: Chrome keeps it above everything. So it goes (`scrollbar-width: none` on
  `html`), and `html` gets its room back as `padding-right` (measured on a box made to have a bar), so nothing moves
  sideways (main.md). Its track is fixed at the window's edge, z-index 15: under the windows' backdrops (20). Under a
  window whose own bar sits in the same place (Settings, scrolled) it hides.
- The page's bar goes while `html`'s overflow is `hidden` (app.css: a window open, the timeline filling the window,
  KP-87), so no bar that can't scroll sits over a layer. A change no size or list shows (the timeline's layout) calls
  `redrawBars()`.
- Fixed boxes with `inset: 0` (the backdrops) now reach the window's edge: they cover the page's bar's room too.
- Feedback (lib/feedback.ts): a press on a box's bar picks it ("Scroll bar"); the page's bar (`.glide-page`) still
  scrolls while picking; Feedback's own panel's bar carries `data-feedback-ui`.
- Play's following stops on a press on the page's bar (`lib/followrow.ts` looks for `.glide-track`).
- A glide stops when the wheel, a touch or a key takes over; with reduced motion the drag jumps, as Chrome's did.
- A box under a CSS `zoom` (Export > Print / PDF's shrunk page): the screen's pixels (`getBoundingClientRect`, the
  mouse) are divided by the track's `currentCSSZoom` before they're used as its own; else its bar sat at the zoom's
  share of the way across, mid-page (#826, `glide.spec`).
- Thirds would never reach a whole-pixel target: the last 3 px are one step (`ease`).
- A fast drag (Kiva, 2026-12-07: "speed up to match your cursor"): the thumb is drawn where the list is going
  (`target`), so it stays under the cursor, and `ease` takes a bigger share of the way the further behind the list is
  (up to 85% a frame once it's a box's height away). Never ease the thumb's place in CSS (`transition` on `top`/`left`,
  or `inset`): that alone made it trail the cursor by 0.15 s.
