# `scripts/readmedemo.ts`

Records the README's moving picture, `docs/readme/demo.webp`: on the live website's big example, someone adds a line,
accepts a suggestion, comments in Review, zooms into History, splits off "Pass 2" and edits there, goes back to the
working line, plays the timeline, then presses the example bar's Start over, which lands on the first frame, so the
picture loops. Run by hand when the website has changed enough to show: `node --experimental-strip-types
scripts/readmedemo.ts` (Playwright's Chromium and ffmpeg with libwebp; about 3 minutes, most of it fetching the big
example).

## Rules and pitfalls

- An animated WebP, not a GIF: the same 71 s is about 2 MB as WebP and 5 MB as the smallest GIF (ffmpeg's palette,
  then gifsicle -O3 --lossy), and GitHub shows WebP in a README.
- It drives the live site, so it never runs in CI; a renamed button or label breaks it. Fix the locator, not the site.
- The loop's first and last frames are both "just after Start over" (its Undo note still showing): keep anything new
  between them undone by Start over, and fold or close what you opened.
- A headless browser draws no pointer: the script adds one that follows the mouse.
- Stepping into the big example's "Shorter cut" branch blanked Write until KP-22 (PR 682); the picture splits off a new
  pass instead.
