# `src/screens/LookBig.svelte`

A file looked at big in the asset browser (AS-16b, Kiva's picks 2026-12-13, mock-up
https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S): Space on a tile or its Look button lays it over the Reuse a file
window: the whole picture, a video or sound that plays with sound (the one player, screens/MediaPlayer.md), a PDF's
page 1, or the first lines of a text or Word file; anything else shows its kind. ← and → go to the file before or
after, Enter ticks (when adding), Space or Esc closes, and Open in a new tab opens it as a click does when browsing.

- **Used by:** `screens/SharedFiles.svelte`. **Tests:** `tests/e2e/shared.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Our own previews made big (Kiva picked them over GLightbox, which shows only pictures and video): `makePreview`
  with no kept-copy key, so a picture is the photo itself, not its small copy. Made again for each file; revoked
  when another is shown or the look closes.
- The look takes the focus itself, not a button, so Enter ticks and Space closes; on the player's own controls,
  Space and the arrows are the player's.
- Esc goes through the window (`escape` returns false while a look is open), so it closes only the look, and the
  focus goes back to the tile looked at last.
- It covers the whole page (`position: fixed`), not only the window, which can be short when it holds few files.
- The name and the file's words are the person's: `data-hide`.
