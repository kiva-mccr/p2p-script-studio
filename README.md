# Script Studio: steps, what shipped, and the numbers

Written on every merge to main (newest: PR 815, 2026-12-16). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session).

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

- 2026-12-16 · [PR 815](https://github.com/kiva-mccr/p2p-script-studio/pull/815): Clips on top: the tiles hold still until the stack's room stops growing, not a fixed 0.4 s
- 2026-12-16 · [PR 814](https://github.com/kiva-mccr/p2p-script-studio/pull/814): Clips on top: lines as layers, top line in front; + Line placed by hand (AS-29b)
- 2026-12-16 · [PR 813](https://github.com/kiva-mccr/p2p-script-studio/pull/813): Quick fix during review: Write opens from the cue for a typo; History names the save, Review tags the row (RF-1b, \#782)
- 2026-12-16 · [PR 812](https://github.com/kiva-mccr/p2p-script-studio/pull/812): Write and Review take turns: in review Write is locked, a draft has Review locked, a click shows why and the step (RF-1a, \#782)
- 2026-12-16 · [PR 811](https://github.com/kiva-mccr/p2p-script-studio/pull/811): Review: a suggestion that puts back words an accepted one changed says so, with See it and Pick from before (CM-8, \#787)
- 2026-12-16 · [PR 810](https://github.com/kiva-mccr/p2p-script-studio/pull/810): Replies: words pasted from the script become a quote of their row; one Ctrl+Z leaves them plain (CM-7, \#786)
- 2026-12-16 · [PR 808](https://github.com/kiva-mccr/p2p-script-studio/pull/808): Lessons: one saved while its comment was open fills in how it ended by itself (CM-6, \#783)
- 2026-12-16 · [PR 805](https://github.com/kiva-mccr/p2p-script-studio/pull/805): Comments: a quote stays marked, faint, while its cell is typed in (CM-4)
- 2026-12-16 · [PR 802](https://github.com/kiva-mccr/p2p-script-studio/pull/802): A row's Add in Write is the Add dropdown (AS-19)
- 2026-12-16 · [PR 801](https://github.com/kiva-mccr/p2p-script-studio/pull/801): AS-28: cut a sequence at a time, beside cutting on a word (unification step 2)
- 2026-12-16 · [PR 799](https://github.com/kiva-mccr/p2p-script-studio/pull/799): AS-27: a clip on top runs on or stops, like a row's clip (unification step 1)
- 2026-12-16 · [PR 794](https://github.com/kiva-mccr/p2p-script-studio/pull/794): AS-26 way A: inset clips stacked on the main clip, opening upward
- 2026-12-16 · [PR 792](https://github.com/kiva-mccr/p2p-script-studio/pull/792): Fix three small bugs: branch name spacing, branch from a pill, long Send back note (\#789-\#791)
- 2026-12-15 · [PR 774](https://github.com/kiva-mccr/p2p-script-studio/pull/774): Offer a new take's Undo the moment it shows (KP-43)
- 2026-12-15 · [PR 771](https://github.com/kiva-mccr/p2p-script-studio/pull/771): LK-1: import rules held by dependency-cruiser in Tests
- 2026-12-14 · [PR 770](https://github.com/kiva-mccr/p2p-script-studio/pull/770): KP-44: "Loading videos" shows only after half a second, so View no longer jumps at cuts
- 2026-12-14 · [PR 767](https://github.com/kiva-mccr/p2p-script-studio/pull/767): PW-1: the page stays still behind an open window
- 2026-12-14 · [PR 766](https://github.com/kiva-mccr/p2p-script-studio/pull/766): AS-22c: inset quick fixes: snapping, delay, wait for a run-on, Edit…
- 2026-12-14 · [PR 765](https://github.com/kiva-mccr/p2p-script-studio/pull/765): SP-1b: our spell check in Planning, comments and the wiki
- 2026-12-14 · [PR 760](https://github.com/kiva-mccr/p2p-script-studio/pull/760): SP-1a: our own clickable spell check in Write (Harper)
- 2026-12-14 · [PR 761](https://github.com/kiva-mccr/p2p-script-studio/pull/761): ST-2: Speed sensors move to Help, renamed Help and debugging
- 2026-12-14 · [PR 758](https://github.com/kiva-mccr/p2p-script-studio/pull/758): AS-22: an inset track of clips (picture-in-picture)
- 2026-12-14 · [PR 754](https://github.com/kiva-mccr/p2p-script-studio/pull/754): SB-30: set a row's length by hand; a script default for silent rows
- 2026-12-14 · [PR 753](https://github.com/kiva-mccr/p2p-script-studio/pull/753): KP-36: timeline waveforms all look alike (evenly spaced bars)
- 2026-12-14 · [PR 752](https://github.com/kiva-mccr/p2p-script-studio/pull/752): Icons a little bolder: line weight 2.5, help ? in the ⋯'s ink (UI-7b)
- 2026-12-14 · [PR 751](https://github.com/kiva-mccr/p2p-script-studio/pull/751): AS-20: speed a clip to a length, or fit it to its row
- 2026-12-14 · [PR 748](https://github.com/kiva-mccr/p2p-script-studio/pull/748): SB-29: run-on joined to its clip; long clips stop by default
- 2026-12-14 · [PR 747](https://github.com/kiva-mccr/p2p-script-studio/pull/747): AS-18: quick-add missing assets from the Assets tab
- 2026-12-14 · [PR 744](https://github.com/kiva-mccr/p2p-script-studio/pull/744): RV-34: Review's pictures carry their names on hover, as in Write
- 2026-12-14 · [PR 746](https://github.com/kiva-mccr/p2p-script-studio/pull/746): The collage line's join button is one quiet chain, held square (AS-12b)
- 2026-12-14 · [PR 745](https://github.com/kiva-mccr/p2p-script-studio/pull/745): Fix EQ-3: MathLive's ☰ menu closes on Esc, ☰ again and a click in the equation; its keyboard no longer covers the row; ∑ Equation adds an empty one (samples gone)
- 2026-12-14 · [PR 743](https://github.com/kiva-mccr/p2p-script-studio/pull/743): HI-8: History's timeline labels only the dots with room, the rest on hover; lit labels clear the ring
- 2026-12-14 · [PR 742](https://github.com/kiva-mccr/p2p-script-studio/pull/742): Fix KP-32: stop showing you as editing a script left while it opened
- 2026-12-14 · [PR 741](https://github.com/kiva-mccr/p2p-script-studio/pull/741): Keep the space in Welcome back's Open \<folder\> button
- 2026-12-13 · [PR 740](https://github.com/kiva-mccr/p2p-script-studio/pull/740): History's version detail puts the wording first (UI-6)
- 2026-12-13 · [PR 738](https://github.com/kiva-mccr/p2p-script-studio/pull/738): Settings in groups by where a person looks (ST-1)
- 2026-12-13 · [PR 737](https://github.com/kiva-mccr/p2p-script-studio/pull/737): AS-17: clearer asset browser controls (double-click shows big, icons with tooltips)
- 2026-12-13 · [PR 736](https://github.com/kiva-mccr/p2p-script-studio/pull/736): Tests for the shared folder's clean-up, an export's missing file and saving sources; a new source no longer writes over a teammate's (KP-16)
- 2026-12-13 · [PR 734](https://github.com/kiva-mccr/p2p-script-studio/pull/734): AS-16d: sound tiles show their waveform; resting the pointer plays from there
- 2026-12-13 · [PR 735](https://github.com/kiva-mccr/p2p-script-studio/pull/735): Reuse a file asks for a video's skim each time, so the first ones draw again after 24 newer (KP-28)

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
