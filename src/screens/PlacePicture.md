# `src/screens/PlacePicture.svelte`

Placing your picture in Settings › You (ME-1b; the user, 2026-12-12: "default centered but let people place it if
they want by zooming in", "zoom using the scroll wheel", "show the rest of it and composition lines"). The whole
photo shows, dimmed outside the circle that is kept, with thirds lines; drag to move, the wheel or the slider to
zoom, Centre again, then Keep it like this.

- **Used by:** `screens/YouSettings.svelte` and `screens/Credits.svelte` (dynamic imports only). **Tests:** `tests/e2e/you.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- svelte-easy-crop 5 (MIT, made for Svelte 5, 30 KB, no dependencies) does the dragging, the wheel, two fingers, the
  dimming and the lines: library first, and it is what the mock-up drew by hand. It is imported only here, and this
  file only through `import()`, so it stays out of the site's first file.
- `oncropcomplete` gives the circle's square in the photo's own pixels; `portrait` (lib/portrait.ts) cuts that.
  Nothing is kept until Keep it like this: every move would otherwise write a file in the team's folder.
- Two things the library leaves to us (found in review): a zoom from outside (the slider) is fitted in `zoomTo`, or
  zooming out after a drag left the circle empty while the kept area was another part; and it measures its place on
  the screen only on load and window resize, so a scroll of Settings sends it a `resize`.
- The library fills its parent: `.stage` must be `position: relative` with a height.
- The dimming and the lines are the library's own look (a half-dark veil, half-white lines): left as they are.
