# `src/screens/WikiFile.svelte`

A file a wiki page shows (AP-69): a picture, a calculator or simulation (`.html`) in the locked box
(`public/sandbox.html`, lib/sandbox.md), or any other file as its name, which opens as Write opens files.

- **Used by:** `WikiPage.svelte`, `WikiSource.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The frame is `sandbox="allow-scripts"` only; never add `allow-same-origin` (it would reach the folder).
- Only messages from its own frame are read; the HTML is posted when the frame says it's ready.
- The sealed app has no sandbox.html: a note instead (`__SEALED__`).
- A missing file says so in the page; a picture's object URL is revoked when it goes.
- "wiki: calculator" (AR-10): from the page showing a calculator until its frame has run it and said its height.
- WK-1: a calculator's Download (`download`) and the picture Take a picture asks the box for (`snapped`, read only
  while `taking`, named after the calculator: "calc.html" gives "calc.png") become an offer through `madeFile`
  (lib/madefile.md), shown by `WikiMade`; the newest offer alone, and none while one is being saved (`saving`). A box that doesn't answer in 10 s (a calculator
  stuck in its own work) gets "The picture couldn't be taken".
- Take a picture waits for the calculator to have run (`sized`); the sealed app has no frame, so no button.
