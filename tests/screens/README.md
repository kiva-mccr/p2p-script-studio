# Screen pictures (CR-9, LK-4)

`tests/e2e/screens.spec.ts` compares every screen of the example with the pictures here. They are made on GitHub's
runner (its fonts and drawing differ from other computers'), so the comparison runs only there (`CI`).

- **A change meant to show** (or a new screen): the Tests run fails, and its browser-test job prints the new pictures
  as one base64 line between `SCREENS-BEGIN` and `SCREENS-END`. Save that line, then
  `base64 -d line.txt | tar xzf -` in the repo and move the `*-actual.png` files over the old pictures here (named
  without `-actual`), or keep the new ones Playwright wrote in tests/screens/. Look at each before committing.
- **A change not meant to show:** the failure is the guard working. Compare the picture with the old one and fix the
  code.
- Today's clock is fixed in the test (2026-12-09 noon), so "3 h ago" and the like don't change the pictures.
- `tests/e2e/lockedlooks.spec.ts` (LK-4) adds the `locked-*.png` pictures the same way: the timeline, windows on top of
  each other and the Edit window, on a made-up script of flat-coloured pictures. A picture with a real video in it
  can't be held (its frames differ run to run).
