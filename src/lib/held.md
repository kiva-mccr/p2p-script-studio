# `src/lib/held.ts`

`pageHeld()`: whether a window is open over the page (PW-1, Kiva's pick 2026-12-14: "Page stays still"). While one
is, app.css holds the page still (`html:has(dialog[open], [role="dialog"][aria-modal="true"]) { overflow: hidden }`):
only the window's own lists scroll. `WINDOWS` is that selector.

- **Used by:** `lib/drawerpush.ts` (a wheel in a window is no push past the bottom, so the timeline's drawer stays
  folded), `lib/followrow.ts` (scrolling in a window doesn't stop Play following the rows). **Tests:**
  `tests/e2e/popupscroll.spec.ts`, `tests/unit/rules.test.ts` (app.css and this file name the same windows).

## Rules and pitfalls

- A window is `screens/Window.svelte`'s `<dialog open>`, or a box with `role="dialog"` and `aria-modal="true"` (See
  it big, `LookBig.svelte`; the teleprompter). A new pop-up that covers the page gets `aria-modal="true"`, and so the
  page behind it stands still; one that leaves the page usable (Feedback, menus) does not.
- `overflow: hidden` on `html` keeps the page where it was, and the app's own scrolls (`scrollTo`, `reveal`) still
  move it; only the wheel, touch and keys can't. The page's room for its bar is padding (main.md), so nothing moves
  sideways.
- Before PW-1 a list scrolled to its end passed the rest of the wheel to the page behind, and the dimmed page, the
  title and the footer scrolled it directly; that page scroll then unfolded the timeline's drawer.
