# `src/screens/HistoryTree.svelte`

The timeline at the top of History (HI-4a): the newest 40 dots drawn as lines, by `lib/tree.ts`. Saves that changed
the same rows are one dot (HI-4b's first part). A click on a
dot or pill picks that version, exactly as a click in the list does; the picked one has the yellow ring, and the
newest save of this person's branch carries "You are here" (#780) with their dot, always. Read-only: joining and splitting are HI-4b and HI-4c.

A click lights a dot or turns it off (HI-4b); the first lit is the base, the version shown: a dot twice the size in its
line's colour, with a white centre, inside a wider yellow ring (agreed 2026-12-09, "the current one isn't clear enough"). A pill keeps its
own colours, a size up, with a thick border in its line's colour (option C, the same day).
The base's ring can be dragged onto another dot: a ring follows the pointer. The join helper (AR-7d, `join` in
Settings › Help and helpers, on until switched off) adds the signs: a hand on the base, which grows under the pointer with the
note "Drag the ring to go to a save" beside it, and while carried a dashed line from it and the other dots glowing. With more than one dot lit and the base
on the newest save, the join is previewed in dashes. What is said and offered above the timeline is History's (`bar`).

- **Used by:** `screens/History.svelte`. **Tests:** `tests/e2e/history.spec.ts` (the two HI-4a tests),
  `cover.spec.ts` and `glide.spec.ts` (their History steps).
- **Tour:** History's first two cards (the drawing and the ring, TR-6) and one card of Meet the helpers (Join, TR-4),
  declared at the top of the file; Tour.svelte loads this file when the helpers start.

## Rules and pitfalls

- #791: a name's pencil and bin come after its person (" · Sam") and "in review": hidden at opacity 0 they still take
  their room, which sat between the name and its person when they came first.
- HI-9: a bin (`.pen.bin`) after the pencil on a branch in `removable` (only its split, nothing built on it): shown on
  hover or focus like the pencil, but not hidden with the pencils helper (it has no `.pencil`). `onRemove` deletes it.

- Moved and zoomed like a map (Kiva, 2026-12-11, lib/panzoom.svelte.md): `.view` is looked through, `.box` is moved
  and scaled by the zoom, and every child of the box but the svgs is scaled back by `--s` round its own anchor
  (`transform-origin`: a dot's middle, a label's dot, a name's bottom-left), so a new item drawn in the box needs its
  anchor too: the anchor is on the dot or the line it labels, never the element's own edge, or the gap between them
  grows with the zoom (a tick's note 880 px away at 8×). The svgs' strokes are times `s`. The box is at least `TALL`
  high, the drawing in its middle at Fit. − + Fit sit under the box, beside the help line: inside it they covered a
  name or "You are here" at the top right. The box is `overflow: clip`, never `hidden`, which the browser still scrolls
  (to a focused dot, for Find) behind d3-zoom's back. So a dot or name reached with the keyboard (`:focus-visible`) out of the box is
  glided into it by `pan.show` (KP-15); the browser's own Find in page can't be followed (it sends no event).

- HI-5 (option A of the mock-up, agreed 2026-12-10): a plain edit that only changed how the video looks
  (`touched`'s `style`, lib/styled.md) is a tick across the line (`.mark.tick`), with no label. Its note (what it
  did, who, when) is the `.note` right after its button, shown by CSS while the pointer or the keyboard is on the
  button: keep the two next to each other.
- HI-5a (option C of the mock-up, agreed 2026-12-10): picked, a tick stays a bar (6 px wide, 20 px lit, 28 px as the
  base or a drop target) with a 2 px ground gap and a yellow ring 4 px wide, never the 22 px base dot: a tick is
  18 px after the dot before it (`TICK` in lib/tree.ts), whose edge is 9 px out, so the bar's half-width, gap and
  ring must stay within 9 px. `.base .mark` comes later with the same weight as `.mark.tick`: the bar's rules name
  `.mark.tick` under `.lit`, `.base` and `.over` so they win.

- `versions` come newest first, as History holds them; the tree wants oldest first. `at(k)` turns a dot's place into
  History's index: use it for anything passed back.
- Three steps, each on the one before: the newest 120 versions (`recent`: each one's rows are read, about 0.15 s for
  200 versions of a 100-row script, so not all of a long History), folded into dots (`folded`), the newest 40 of
  those drawn (`cut`). `saves[k]` is the versions dot k stands for: a click picks the newest, and the dot is lit
  when any of them is picked. Only plain edits (`kind: 'edit'`) fold; a send, a restore or an outside change is
  its own dot.
- HI-8 (option B of the mock-up, agreed 2026-12-14): only the labels with room show (`roomFor`, lib/tree.ts): widths are
  measured on a canvas in the tokens' font and times `s`, so they are in the drawing's units; the base, the preview's
  dot, lit dots, this person's newest and pills claim room first. A label without room shows while its dot has the pointer or
  focus (`peek`, `.label.peek`). An official version's "from …" counts in its dot's width. A label under a lit dot
  sits below the yellow ring (`below`: 24 px under the base, 18 under a lit dot, more for a pill), and its
  `transform-origin` is the same distance up, so it stays on its dot at every zoom.
- A dot's label is the rows its first save changed against the save it was made from (`touched`, lib/history.ts),
  which reads only the rows the two texts differ in (AR-2, lib/rowspan.md).
- Dots carry `data-dot` (their place): tests find dots by it, since the bar's buttons are in the same region, and a
  drag finds the dot under the pointer by it (`elementFromPoint`, so it works whatever the pointer is over).
- A dot is `aria-pressed` when lit and `aria-current` when it is the base.
- "You are here" (#780, Kiva's pick A; it replaced "committed", shown only while another dot was picked): a dark pill
  with the person's dot (`me`) and a pointer, above where this person is (`current`: their line's newest dot, or the
  older save the ring was dropped on, HI-12), clear of the base's ring (`HERE` px from its top to the dot, also its
  `transform-origin`). It never moves on a click: only a drop of the ring moves you (History's `drop`).
- HI-12 (Kiva, 2026-12-17: "only the golden ring, no dragging the center dot too"): while carried, the base loses
  its ring (`.dragging .base`) and only `.carried` moves; the dot stays on its line. Above, it can sit on its own line's name (a line of few dots): measured once drawn
  (an `$effect` a frame later, against every `.name`'s box), it goes beside the dot, pointing left (`aside`), where
  the line has ended, unless that runs out of the box. The same measure hides an official version's "from …" that
  sits on a branch's name (`crowded`, seen on the example: "from Shorter cut" ran into "Shorter cut · Leo · in
  review"); it shows while its dot is pointed at. Drawn only on this person's own dot (`mineDrawn`): when their newest
  save is older than the drawn dots, `current` stands in with the newest of all, which is not where they are.
- A dot's `aria-label` starts "Version: " so no test looking for the History or Write button by name finds a dot.
- The person on a line saved apart is in `data-hide` (Cover); "reviewed" and "closed" are the app's own words.
- The base's dot is 22 px against 12: the ring carried in a drag (`.carried`) and a drop target (`.over`) are drawn
  at that size too, so they match it.
- The dot's colour is `--dot`, not `--line`: that is the app's border colour.
- The width is measured on the box looked through, inside its border; measured outside, the drawing was 2 px too
  wide.
- HI-4c: a line that can be worked in and isn't this person's has its name as a button ("Work in …", `onGo`); a
  named branch's name is in `data-hide`.
- The join animation (HI-4f, agreed 2026-12-10): with `landing` (Join Lines pressed) the preview plays the join:
  each line taken from (`glides`, lib/tree.ts) is drawn again in its own svg and glides by `--dy` into the new
  dot's line, then the dashed new dot pops in solid as "joined". It plays on the preview, not the real join,
  because the join switches to Write; History waits for it (`land`, `join-glide`). Svelte names the keyframes
  apart (`svelte-…-rise`): a test matches the name, never equals it.
- HI-4g (agreed 2026-12-10): an open named branch's name has a pencil, shown on hover or keyboard focus; a click
  turns the name into a field (`renaming`). So does a double-click on the name (AR-7): the pencil is a helper
  (`class="pencil"`, lib/helpers.svelte.md), and a click on another branch's name works in it only after the wait
  for a second click (lib/clicks.md). Enter or leaving the field keeps (`onRename`, History offers Undo), Esc
  puts it back; `keep` ignores the blur that follows an Enter or an Esc. Not for the working line or a closed branch.
  The drawing's svgs are `.box > svg`: a bare `svg` rule also took the pencil's icon out of its place.
- HI-4d: once the script has named branches, each pill says "from …" under it (the branch its version names,
  "Working line" for none) and the line out for review (`reviewing`) says "in review" after its name. A script
  with no named branches shows neither, so it looks as it did.
- The join helper only adds signs (lib/helpers.svelte.md): with it off the drag works the same, the ring follows and
  the dot under it is marked. Its note sits beside the base, on the side with room: under the base the box ends and
  clipped it, and above sit the lines' names. It follows the base's button (and a base tick's own note, which keeps `+`): CSS shows it with `~` on hover.
