# `src/lib/framegrab.ts`

The preview's picture of the moment as a PNG (DR-2, Kiva's picks 2026-12-18): `grabFrame` copies what the timeline's
preview shows, `frameName` names the file by its row and the seconds into it (`frame 2.4 s into row 3.png`), and
`frameMoment` reads those seconds back from a comment's file, for "Show 0:12".

- **Used by:** `lib/framedraw.svelte.ts` (the pencil), `screens/Attached.svelte` (`frameMoment`). **Tests:**
  `tests/unit/framegrab.test.ts` (the name), `tests/e2e/framedraw.spec.ts` (the picture a plugin gets).

## Rules and pitfalls

- From the fresh-eyes review (PR 923): anything inside `data-frame-skip` is left out (the words over the picture: an
  equation in them is an `<img>` and was drawn alone over the frame; and a shot made ready ahead, which shows through
  the side bars when there is no stage). The ground is the nearest one that isn't see-through (`.screen`'s own is
  its preview's), or the PNG came out transparent with no WebGL. A canvas's `object-fit` is read too: a reversed
  clip's is `contain`, and it was stretched.
- The preview is several parts in the page, so the copy draws each again where it shows, in the page's order: every
  `canvas`, `video` and `img` that can be seen (`checkVisibility` with opacity: the stage's unseen place-holders and a
  clip made ready ahead are left out), fitted as its `object-fit` says and cut by any parent that clips, then a card
  of words (`data-frame-words`). The words laid over the picture (dialogue, on-screen text, the tag, outlines and
  handles) are not pictures and are left out, as is a clip on top's white edge.
- The stage's canvas keeps no picture once shown (`preserveDrawingBuffer` is off): it is asked to draw (`redraw`,
  lib/shotstage.ts) and copied in the same go, never after an `await`.
- It is first drawn sharp at the copy's width (lib/sharpens.ts): a docked preview is 220 px wide, and its copy
  stretched to 1280 was a blur (seen with the real Sketch plugin). A clip on top is its own element, at its own size.
- A cropped or flattened clip on top is cut to its box, but a flattened one (a perspective transform) is drawn by its
  outer box, not flattened. A row's own pictures go through the stage, which does all of it.
- The name holds the moment, so the comment's own file gains nothing (docs/studio-folder.md). The seconds are into
  the row, not on the script's clock: the link still lands on the same spot when rows before it change length. A
  file renamed by hand loses the link, and nothing else.
