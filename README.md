# Script Studio: steps, what shipped, and the numbers

Written on every merge to main (newest: PR 746, 2026-12-14). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session).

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
- 2026-12-13 · [PR 732](https://github.com/kiva-mccr/p2p-script-studio/pull/732): A fold keeps the rows it didn't change, so a click while opening keeps its cursor (KP-24)
- 2026-12-13 · [PR 733](https://github.com/kiva-mccr/p2p-script-studio/pull/733): AS-16c: List view with sortable details, right-click menu, Rename in Assets
- 2026-12-13 · [PR 731](https://github.com/kiva-mccr/p2p-script-studio/pull/731): AS-16b: Space looks at a file big, and the arrow keys move across the tiles
- 2026-12-13 · [PR 729](https://github.com/kiva-mccr/p2p-script-studio/pull/729): AS-16a: kind chips and a Find that forgives typos in the asset browser
- 2026-12-13 · [PR 730](https://github.com/kiva-mccr/p2p-script-studio/pull/730): Recording: a double Stop no longer sticks on saving; a deleted take stays deleted (KP-27)
- 2026-12-13 · [PR 726](https://github.com/kiva-mccr/p2p-script-studio/pull/726): History reads old versions with repeated row ids mended (KP-30)
- 2026-12-13 · [PR 728](https://github.com/kiva-mccr/p2p-script-studio/pull/728): WK-1: a wiki calculator's picture into the files
- 2026-12-13 · [PR 727](https://github.com/kiva-mccr/p2p-script-studio/pull/727): Keep typing safe before the new-version Reload (NV-1)
- 2026-12-13 · [PR 725](https://github.com/kiva-mccr/p2p-script-studio/pull/725): KP-19, KP-20, KP-29: notes match the code, status.md short, the second PB-7 is PB-7b (text only)
- 2026-12-13 · [PR 723](https://github.com/kiva-mccr/p2p-script-studio/pull/723): UI-5: ⋯ is round like ? beside it
- 2026-12-13 · [PR 721](https://github.com/kiva-mccr/p2p-script-studio/pull/721): UI-4: the speaker joins the dialogue
- 2026-12-13 · [PR 722](https://github.com/kiva-mccr/p2p-script-studio/pull/722): SM-4: one way to write a size, in lib/time.ts, on every screen
- 2026-12-13 · [PR 720](https://github.com/kiva-mccr/p2p-script-studio/pull/720): SM-2: word lining-up by jsdiff (History's Join and the heard words)
- 2026-12-13 · [PR 719](https://github.com/kiva-mccr/p2p-script-studio/pull/719): SM-1: the voice-over's .mp3 by Mediabunny's own MP3 encoder (wasm-media-encoders had no release since 2024)
- 2026-12-13 · [PR 718](https://github.com/kiva-mccr/p2p-script-studio/pull/718): FT-1: pictures that sort themselves out in every upload
- 2026-12-13 · [PR 715](https://github.com/kiva-mccr/p2p-script-studio/pull/715): LI-1: ? › Licences lists every open-source piece the app ships
- 2026-12-13 · [PR 714](https://github.com/kiva-mccr/p2p-script-studio/pull/714): ME-1c: a phone's photo sorts itself out
- 2026-12-13 · [PR 713](https://github.com/kiva-mccr/p2p-script-studio/pull/713): UI-3: the top bar's state joins the title in one grey line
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
