# `src/screens/LookBig.svelte`

A file shown big in the asset browser (AS-16b, AS-17; Kiva's picks 2026-12-13, mock-ups
https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S and https://claude.ai/artifact/UeyNW1pL1jxPbmq8Pax9go): a
double-click on a file in Reuse a file, Space on it or its See it big icon, or a click on a file in the Assets tab or
in Files, lays it over the page: the whole picture, a video or sound that plays with sound (the one player,
screens/MediaPlayer.md), a PDF's page 1, a Word file's pages (page 1 at once, the rest as they scroll near: screens/WordPages.md, EX-32),
or the first lines of a text file; anything else shows its kind.
← and → (or the arrows at the sides) go to the file before or after; ×, Space, Esc or a press beside the file closes
it; the ↗ icon opens the file itself in a new tab.

- **Used by:** `screens/SharedFiles.svelte`, `Assets.svelte`. **Tests:** `tests/e2e/shared.spec.ts`, `assets.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `aria-modal="true"`: the page behind stands still while it is open (PW-1, lib/held.md), also over the Assets tab.
- It only views (Kiva, 2026-12-13: "view should just view, not add to row or anything"): no Tick, no Add, and Enter
  does nothing here. Ticking and adding stay on the tiles and the window's own button.
- Its buttons are icons with tooltips (screens/IconButton.md); an arrow is not drawn when there is no file that way
  (`canStep`).
- Our own previews made big (Kiva picked them over GLightbox, which shows only pictures and video): `makePreview`
  with no kept-copy key, so a picture is the photo itself, not its small copy. Made again for each file; revoked
  when another is shown or the view closes.
- The view takes the focus itself, not a button, so Space closes and the arrows flip; on the player's own controls,
  Space and the arrows are the player's, and on one of its buttons Space presses that button.
- Esc is its own layer of lib/keys.ts, the newest, so it closes only the view: never the window under it (Reuse a
  file) or anything on the screen under it (the Assets tab). The caller puts the focus back (the tile, the name).
- It covers the whole page (`position: fixed`, over the header), not only the window, which can be short when it
  holds few files. It is drawn at the page's top level (`{@attach toBody}`, lib/tobody.md, LY-1) in `--z-look`, one
  over the windows, so it is not inside its window in the page: tests find it on the page.
- The name and the file's words are the person's: `data-hide`.
- A splat (GS-1) shows its first view, 16:9 (`SplatStill`, `fill`): its file is no picture.
- A sound plays with the player bar (`PlayerBar`, with its waveform) on a white box, and starts by itself (`autoplay`),
  as the browser's controls did (Kiva's pick 2026-12-19). A video plays by itself with a plain bar under the picture, in the same white box (PX-2); the picture's height
  leaves room for it (`calc(100vh - 180px)`). The bar's full-screen button takes the picture and the bar (`.film`,
  PX-3); in full screen Esc is the browser's, to leave it, and doesn't close the view.
