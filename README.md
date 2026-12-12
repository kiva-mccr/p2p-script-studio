# Script Studio: steps, what shipped, and the numbers

Written on every merge to main (newest: PR 682, 2026-12-12). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session).

## Steps

**Working on now**

- RL-5: the gesture table

**Next**

- RL-4: transformers.js 4
- PB-23: heavy shots slow the page to 10 to 12 frames a second
- PB-24: the 4K clip stood still at the end of row 1, seen once: reproduce first
- Asset browser, re-measured
- Speech: Follow my voice, word times
- Shared systems never built: settings list, one way to tell the user things
- A helpers pass
- Helpers, later pass

A step drops off once a merged PR names its ID.

## Merged

- 2026-12-12 · [PR 682](https://github.com/kiva-mccr/p2p-script-studio/pull/682): KP-22: a row id twice no longer blanks Write; the big example's branch copies are written whole
- 2026-12-12 · [PR 678](https://github.com/kiva-mccr/p2p-script-studio/pull/678): PB-27: pause with a notice when the headphones disconnect
- 2026-12-12 · [PR 679](https://github.com/kiva-mccr/p2p-script-studio/pull/679): KP-11a: a tab left open across a deploy offers a reload to the new version
- 2026-12-12 · [PR 676](https://github.com/kiva-mccr/p2p-script-studio/pull/676): BX-11: the big example's clips have a key frame every second
- 2026-12-11 · [PR 672](https://github.com/kiva-mccr/p2p-script-studio/pull/672): CR-12: a stalled take's restart that never settles is given up on after 2 s
- 2026-12-11 · [PR 675](https://github.com/kiva-mccr/p2p-script-studio/pull/675): RL-3a test: press the ruler once it stands still in view (raced the drawer's slide on the live site)
- 2026-12-11 · [PR 674](https://github.com/kiva-mccr/p2p-script-studio/pull/674): KP-17, KP-18: licence is MIT; Guardrails match today's site
- 2026-12-11 · [PR 673](https://github.com/kiva-mccr/p2p-script-studio/pull/673): RL-3a: the drawer folding mid-drag no longer leaves the playhead held
- 2026-12-11 · [PR 671](https://github.com/kiva-mccr/p2p-script-studio/pull/671): One token layer for colours, type sizes, corners and shadows, nothing visible changed (UI-1)
- 2026-12-11 · [PR 670](https://github.com/kiva-mccr/p2p-script-studio/pull/670): PB-26: the big example's reversed snowplough plays in its row
- 2026-12-11 · [PR 667](https://github.com/kiva-mccr/p2p-script-studio/pull/667): KP-8: every deploy starts the files site's Publish, and waits for a new pin
- 2026-12-11 · [PR 663](https://github.com/kiva-mccr/p2p-script-studio/pull/663): AS-13: video previews in Reuse a file (still, length, hover to skim)
- 2026-12-11 · [PR 664](https://github.com/kiva-mccr/p2p-script-studio/pull/664): AS-13: a placeholder's words in Images & files can be edited (pencil, double-click, F2)
- 2026-12-11 · [PR 662](https://github.com/kiva-mccr/p2p-script-studio/pull/662): AS-12 parts 2 and 3: a collage's turns in the exported video and Resolve / Premiere
- 2026-12-11 · [PR 660](https://github.com/kiva-mccr/p2p-script-studio/pull/660): AS-12: a sequence inside a collage (part 1: panel, timeline, preview)
- 2026-12-11 · [PR 661](https://github.com/kiva-mccr/p2p-script-studio/pull/661): Split Off from the newest save starts a new named pass (HI-4k)
- 2026-12-11 · [PR 657](https://github.com/kiva-mccr/p2p-script-studio/pull/657): LM-2, LM-3: the plan and comment boxes are live Markdown
- 2026-12-11 · [PR 656](https://github.com/kiva-mccr/p2p-script-studio/pull/656): HI-6: History's timeline moves like a map (drag, smooth zoom, − + Fit)
- 2026-12-11 · [PR 658](https://github.com/kiva-mccr/p2p-script-studio/pull/658): WL-1: a lesson page's front matter stays hidden in the live box
- 2026-12-11 · [PR 655](https://github.com/kiva-mccr/p2p-script-studio/pull/655): AS-11: tick several files in Reuse a file, and drag a file up or down in its row
- 2026-12-11 · [PR 654](https://github.com/kiva-mccr/p2p-script-studio/pull/654): WL-1: save a comment as a lesson in the wiki
- 2026-12-11 · [PR 653](https://github.com/kiva-mccr/p2p-script-studio/pull/653): LM-1: a wiki page is one box of live Markdown
- 2026-12-11 · [PR 652](https://github.com/kiva-mccr/p2p-script-studio/pull/652): HI-4j: Split Off starts from the one dot clicked on the timeline
- 2026-12-11 · [PR 651](https://github.com/kiva-mccr/p2p-script-studio/pull/651): DK-2: a moved tab takes on the state of the side it lands on
- 2026-12-11 · [PR 650](https://github.com/kiva-mccr/p2p-script-studio/pull/650): DK-1: Planning, Comments and Wiki are tabs that dock on the left or the right
- 2026-12-11 · [PR 649](https://github.com/kiva-mccr/p2p-script-studio/pull/649): HP-9: Meet the helpers, the tour's optional last part
- 2026-12-11 · [PR 647](https://github.com/kiva-mccr/p2p-script-studio/pull/647): HP-8: a helper introduces itself the first time its sign shows
- 2026-12-11 · [PR 646](https://github.com/kiva-mccr/p2p-script-studio/pull/646): HP-7: the first-open welcome, its return with Learning mode, and one switch for every helper
- 2026-12-11 · [PR 645](https://github.com/kiva-mccr/p2p-script-studio/pull/645): HP-6: Learning mode fades a helper's sign once its gesture has been used three times
- 2026-12-11 · [PR 644](https://github.com/kiva-mccr/p2p-script-studio/pull/644): HP-5: a ▾ on the speaker with "Type a letter to pick" (a helper that starts off), and the wheel words by the timeline's − +
- 2026-12-11 · [PR 643](https://github.com/kiva-mccr/p2p-script-studio/pull/643): HP-4: "Hold to move" beside the ring and a faint grip on every row, a helper with its two working pictures
- 2026-12-11 · [PR 642](https://github.com/kiva-mccr/p2p-script-studio/pull/642): HP-3: "Drop here" on every row while a file is dragged, a helper with its two working pictures
- 2026-12-11 · [PR 641](https://github.com/kiva-mccr/p2p-script-studio/pull/641): HP-2: keys under the row you type in (a helper)
- 2026-12-11 · [PR 640](https://github.com/kiva-mccr/p2p-script-studio/pull/640): HP-1: a ⋯ on things that have a menu, a helper with its two working pictures
- 2026-12-11 · [PR 639](https://github.com/kiva-mccr/p2p-script-studio/pull/639): AR-7d: speaker list with first-letter pick, braked wheel zoom, join signs as a helper
- 2026-12-11 · [PR 638](https://github.com/kiva-mccr/p2p-script-studio/pull/638): AR-7c: a grip or a held press carries a row or a file; the grip helper
- 2026-12-11 · [PR 637](https://github.com/kiva-mccr/p2p-script-studio/pull/637): EQ-2 follow-up: preview equations as pictures; KaTeX fonts read after its stylesheet
- 2026-12-11 · [PR 636](https://github.com/kiva-mccr/p2p-script-studio/pull/636): EQ-2: real equations over the timeline preview and in the exported video
- 2026-12-11 · [PR 635](https://github.com/kiva-mccr/p2p-script-studio/pull/635): RL-3: split Timeline.svelte (nothing on screen changes)
- 2026-12-11 · [PR 633](https://github.com/kiva-mccr/p2p-script-studio/pull/633): EQ-1: equation helpers (type visually or with a live preview, start from a sample), chemistry and units

## The app's size

<img src="charts/lines.svg" width="49%" alt="">
<img src="charts/functions.svg" width="49%" alt="">
<img src="charts/files.svg" width="49%" alt="">
<img src="charts/tokens_k.svg" width="49%" alt="">
<img src="charts/sensors.svg" width="49%" alt="">

## Speed

<img src="charts/input-to-frame-4x.svg" width="49%" alt="">
<img src="charts/startup-4x.svg" width="49%" alt="">
<img src="charts/save-4x.svg" width="49%" alt="">

Each merge runs on whatever machine GitHub gives it, so one merge's dot says little; read the line.
