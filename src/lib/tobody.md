# `src/lib/tobody.ts`

`{@attach toBody}`: moves a box to the page's top level (the end of `<body>`), so it covers everything in its layer
from tokens.css wherever it was opened (Kiva's pick 2026-12-14, mock-up https://claude.ai/artifact/GHh4JfBRtTTJZfckzim8HS).

- **Used by:** `screens/Window.svelte` (every window), `screens/LookBig.svelte` (a file shown big).
  **Tests:** `tests/unit/onewindow.test.ts`, `tests/e2e/layers.spec.ts`.

## Rules and pitfalls

- Opened inside the timeline's drawer (a sticky box with a z-index, so a layer of its own), Reuse a file sat under the
  big preview and the top bar. Moving it out is the fix; a bigger z-index can't leave the drawer's layer.
- Not bits-ui's `Portal`, tried first: it mounts the box as a separate app, and an `$effect` in the window's own
  component reading an element bound inside it (`bind:this`) ran once with nothing and never again: Settings lost
  focus on Done, and Edit clip's video and canvases are found the same way.
- Svelte hears its events (onclick, onkeydown…) on the document as well as on the app, for boxes moved like this,
  so the box's handlers work at the top level. An event no longer passes through the parents it was opened in.
- The moved box must not be the first or last node of its Svelte block: a block is removed by walking siblings from
  its first node to its last, which would run on through `<body>`. Give it a wrapper of its own
  (`<div class="at-top">`, `display: contents`); the attachment takes the box off the page when it goes.
- A test that looked for the big view inside its window looks for it on the page now (shared.spec.ts).
- Moving a box blurs what has the focus in it and sets its lists back to their tops, and the effects of what it holds
  have already run (Name the files focuses its box; Settings scrolls to a helper): `toBody` puts both back. Drawing
  the inside only once moved (`{#if placed}`) was tried and broke Settings, whose first effect reads its sections.
