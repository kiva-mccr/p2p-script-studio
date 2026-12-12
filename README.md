# Script Studio: steps, what shipped, and the numbers

Written on every merge to main (newest: PR 712, 2026-12-12). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session).

## Steps

**Working on now**

- RL-5: the gesture table

**Next**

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

- 2026-12-12 · [PR 712](https://github.com/kiva-mccr/p2p-script-studio/pull/712): ME-1b: your picture in Settings › You, centred by itself, placed with the whole photo and thirds lines
- 2026-12-12 · [PR 711](https://github.com/kiva-mccr/p2p-script-studio/pull/711): ME-1a: your name and colour in Settings › You; older work follows a new name
- 2026-12-12 · [PR 710](https://github.com/kiva-mccr/p2p-script-studio/pull/710): PL-1c: a plugin's adapter and Penpal messages (read the words, suggest changes)
- 2026-12-12 · [PR 709](https://github.com/kiva-mccr/p2p-script-studio/pull/709): PL-1b: a row's file opens in a plugin; its download comes back as Save as a new file
- 2026-12-12 · [PR 708](https://github.com/kiva-mccr/p2p-script-studio/pull/708): KP-14: a collage's places are counted over the shown pictures, so + links over a left-out one
- 2026-12-12 · [PR 702](https://github.com/kiva-mccr/p2p-script-studio/pull/702): UI-2: land the standard (tokens become roles, Inter from the site)
- 2026-12-12 · [PR 707](https://github.com/kiva-mccr/p2p-script-studio/pull/707): KP-13: Reuse a file stays open when one of several ticked files can't be copied, the rest still ticked
- 2026-12-12 · [PR 706](https://github.com/kiva-mccr/p2p-script-studio/pull/706): KP-15: History's timeline glides to a dot reached with the keyboard, the zoom kept
- 2026-12-12 · [PR 704](https://github.com/kiva-mccr/p2p-script-studio/pull/704): PL-1a: HTML plugins from plugins/ run in the locked box
- 2026-12-12 · [PR 705](https://github.com/kiva-mccr/p2p-script-studio/pull/705): KP-21: a suggestion's Why draws its equations; one math action in lib/format.ts instead of four copies
- 2026-12-12 · [PR 703](https://github.com/kiva-mccr/p2p-script-studio/pull/703): KP-23: History's Join panel works on versions holding a row id twice
- 2026-12-12 · [PR 701](https://github.com/kiva-mccr/p2p-script-studio/pull/701): TR-2: tour cards act their gesture out with a ghost pointer on a copy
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
