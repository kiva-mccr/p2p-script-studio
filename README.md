# Script Studio: steps, what shipped, and the numbers

Written on every merge to main (newest: PR 699, 2026-12-12). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session).

## Steps

**Working on now**

- RL-5: the gesture table

**Next**

- TR-2: animations in the tour
- KP-23: History's Join panel with a row id twice
- KP-13: Reuse a file keeps the window open on a partial add
- KP-14: a left-out picture breaks a collage's same place
- KP-15: History pans to a dot reached by Tab or Find
- KP-21: equations in a suggestion's Why
- KP-1: a check list for the work PC
- HI-7: miniplayer in History
- KP-1: Windows and Edge never seen
- KP-2: trackpad, touch and pen
- KP-3: the real network drive
- KP-4: two computers at once
- KP-5: Resolve and Premiere never opened
- KP-6: real camera files
- KP-7: a real voice and mic
- KP-9: headphones unplugged while playing
- KP-10: older unfixed bugs
- KP-11: things that take weeks or a deploy
- KP-12: speed on the work PC
- RL-4: transformers.js 4
- Asset browser, re-measured
- Speech: Follow my voice, word times
- Shared systems never built: settings list, one way to tell the user things
- A helpers pass
- Helpers, later pass

A step drops off once a merged PR names its ID.

## Merged

- 2026-12-12 · [PR 699](https://github.com/kiva-mccr/p2p-script-studio/pull/699): PB-24a: a clip in a collage without turns that waited for its file catches up
- 2026-12-12 · [PR 692](https://github.com/kiva-mccr/p2p-script-studio/pull/692): AS-6b: the exported video and Resolve / Premiere follow a picture's turn and crop
- 2026-12-12 · [PR 695](https://github.com/kiva-mccr/p2p-script-studio/pull/695): KP-26: steady four flaky CI tests (one was a real recording bug)
- 2026-12-12 · [PR 677](https://github.com/kiva-mccr/p2p-script-studio/pull/677): AR-7e: fetch the carrying library after the start
- 2026-12-12 · [PR 697](https://github.com/kiva-mccr/p2p-script-studio/pull/697): PB-23 test: read the top layer's size, and go back to row 1 before the big preview (failed at random under load)
- 2026-12-12 · [PR 693](https://github.com/kiva-mccr/p2p-script-studio/pull/693): AR-8b: Settings lists every remembered choice, with Find a setting
- 2026-12-12 · [PR 696](https://github.com/kiva-mccr/p2p-script-studio/pull/696): AS-14b: a skim shows the moment under the pointer first, and keeps its stills
- 2026-12-12 · [PR 690](https://github.com/kiva-mccr/p2p-script-studio/pull/690): PB-23: a video bigger than the preview shows it goes to the graphics card at the size shown
- 2026-12-12 · [PR 689](https://github.com/kiva-mccr/p2p-script-studio/pull/689): README: short pitch with a looping picture of the big example
- 2026-12-12 · [PR 681](https://github.com/kiva-mccr/p2p-script-studio/pull/681): AS-6a: turn and crop a picture in Images and Files
- 2026-12-12 · [PR 687](https://github.com/kiva-mccr/p2p-script-studio/pull/687): PB-24: a clip that waited for its file catches up with its row; "video: waiting" sensor
- 2026-12-12 · [PR 688](https://github.com/kiva-mccr/p2p-script-studio/pull/688): AR-8a: one look for messages, where they happen (Notice)
- 2026-12-12 · [PR 685](https://github.com/kiva-mccr/p2p-script-studio/pull/685): TR-1: the tour is made of the cards each screen declares
- 2026-12-12 · [PR 686](https://github.com/kiva-mccr/p2p-script-studio/pull/686): DK-3: a reply being typed in Comments survives moving the tab to the other side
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
