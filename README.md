# Script Studio: steps, what shipped, and the numbers

Written on every merge to main (newest: PR 860, 2026-12-17). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session).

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

- 2026-12-17 · [PR 860](https://github.com/kiva-mccr/p2p-script-studio/pull/860): A screen whose file can't be fetched closes and says so; code audit 2026-12-17 (KP-60 to KP-65)
- 2026-12-17 · [PR 859](https://github.com/kiva-mccr/p2p-script-studio/pull/859): Right-click: the app's own menu everywhere, with Cut, Copy, Paste in text boxes (UX-19, \#847)
- 2026-12-17 · [PR 858](https://github.com/kiva-mccr/p2p-script-studio/pull/858): Drag a whole place by its name to move it between the others (AS-36, \#849)
- 2026-12-17 · [PR 857](https://github.com/kiva-mccr/p2p-script-studio/pull/857): Preview words step aside on hover and follow the preview's width (PB-28, \#848)
- 2026-12-17 · [PR 855](https://github.com/kiva-mccr/p2p-script-studio/pull/855): Timeline: the Inset line goes; the picture line's Add can reuse a file (\#845, \#846)
- 2026-12-17 · [PR 854](https://github.com/kiva-mccr/p2p-script-studio/pull/854): The timeline fills the window: Drawer · Full · Big preview (TL-1)
- 2026-12-17 · [PR 856](https://github.com/kiva-mccr/p2p-script-studio/pull/856): Big example: the photosynthesis episode as a second script (BX-12)
- 2026-12-17 · [PR 853](https://github.com/kiva-mccr/p2p-script-studio/pull/853): Feedback's outline is round the part in a scrolled box again (KP-59, \#846, \#849)
- 2026-12-17 · [PR 852](https://github.com/kiva-mccr/p2p-script-studio/pull/852): A test holds the contrast floor: words 4.5:1, icons and marks 3:1 (IM-5)
- 2026-12-17 · [PR 851](https://github.com/kiva-mccr/p2p-script-studio/pull/851): A window keeps the keyboard: the page behind is inert, focus goes in and comes back (IM-4)
- 2026-12-17 · [PR 850](https://github.com/kiva-mccr/p2p-script-studio/pull/850): Open comments come along on Split Off; a closing join folds the rest under Open (HI-11, \#780)
- 2026-12-17 · [PR 844](https://github.com/kiva-mccr/p2p-script-studio/pull/844): Video Left out keeps silent rows; timeline arrows fixed (KP-38, KP-40)
- 2026-12-17 · [PR 838](https://github.com/kiva-mccr/p2p-script-studio/pull/838): History says where you are; your branch first in the top bar (HI-10, \#780)
- 2026-12-17 · [PR 840](https://github.com/kiva-mccr/p2p-script-studio/pull/840): Same comment written twice shows as one card that resolves together (CM-9, \#778)
- 2026-12-17 · [PR 842](https://github.com/kiva-mccr/p2p-script-studio/pull/842): Stop stops the mic first; Undo of quick takes keeps each one (KP-45, KP-46)
- 2026-12-17 · [PR 837](https://github.com/kiva-mccr/p2p-script-studio/pull/837): Mute button on the timeline preview's bar (AU-16)
- 2026-12-17 · [PR 841](https://github.com/kiva-mccr/p2p-script-studio/pull/841): screens.spec: wait for the storyboard's frames before waiting for its pictures (BD-1)
- 2026-12-17 · [PR 839](https://github.com/kiva-mccr/p2p-script-studio/pull/839): A comment that may undo an earlier change warns, with the earlier wordings (\#787)
- 2026-12-17 · [PR 836](https://github.com/kiva-mccr/p2p-script-studio/pull/836): Storyboard: one frame per cut, printed from Export / Share (BD-1)
- 2026-12-17 · [PR 835](https://github.com/kiva-mccr/p2p-script-studio/pull/835): A hand Resolve keeps how the comment's line changed (CM-3)
- 2026-12-17 · [PR 833](https://github.com/kiva-mccr/p2p-script-studio/pull/833): Clips on top as a box at the end of the row's picture line, ↳ on wrapped lines (AS-31c)
- 2026-12-17 · [PR 831](https://github.com/kiva-mccr/p2p-script-studio/pull/831): Find's jump keeps its row in place while rows above are drawn (KP-54)
- 2026-12-16 · [PR 829](https://github.com/kiva-mccr/p2p-script-studio/pull/829): One picture line in the row panel, Use as for the picked picture (AS-31b)
- 2026-12-16 · [PR 830](https://github.com/kiva-mccr/p2p-script-studio/pull/830): Print / PDF's scroll bar at the page's edge, not mid-page (KP-56, \#826)
- 2026-12-16 · [PR 828](https://github.com/kiva-mccr/p2p-script-studio/pull/828): Speed check scrolls back to the top before leaving Write (KP-53)
- 2026-12-16 · [PR 827](https://github.com/kiva-mccr/p2p-script-studio/pull/827): Now badge on the ruler beside the playhead's red dot (AS-29c)
- 2026-12-16 · [PR 824](https://github.com/kiva-mccr/p2p-script-studio/pull/824): Pick several files: they join what the row is; Add as; clips on top take several (AS-32)
- 2026-12-16 · [PR 823](https://github.com/kiva-mccr/p2p-script-studio/pull/823): Timeline holds still: a steady drawer, and the clips on top close only when asked (KP-55)
- 2026-12-16 · [PR 822](https://github.com/kiva-mccr/p2p-script-studio/pull/822): Use as: swap a clip between the row's pictures and the clips on top (AS-31a)
- 2026-12-16 · [PR 821](https://github.com/kiva-mccr/p2p-script-studio/pull/821): Copy edits between pictures: turn and crop from another picture (AS-7b)
- 2026-12-16 · [PR 819](https://github.com/kiva-mccr/p2p-script-studio/pull/819): Clips on top and collage places dragged and sized on the big preview; panel in columns (AS-30d)
- 2026-12-16 · [PR 818](https://github.com/kiva-mccr/p2p-script-studio/pull/818): Clips on top: Speed, Length or Fit its turn (AS-30c, unification step 4)
- 2026-12-16 · [PR 815](https://github.com/kiva-mccr/p2p-script-studio/pull/815): Clips on top: the tiles hold still until the stack's room stops growing, not a fixed 0.4 s
- 2026-12-16 · [PR 814](https://github.com/kiva-mccr/p2p-script-studio/pull/814): Clips on top: lines as layers, top line in front; + Line placed by hand (AS-29b)
- 2026-12-16 · [PR 813](https://github.com/kiva-mccr/p2p-script-studio/pull/813): Quick fix during review: Write opens from the cue for a typo; History names the save, Review tags the row (RF-1b, \#782)
- 2026-12-16 · [PR 812](https://github.com/kiva-mccr/p2p-script-studio/pull/812): Write and Review take turns: in review Write is locked, a draft has Review locked, a click shows why and the step (RF-1a, \#782)
- 2026-12-16 · [PR 811](https://github.com/kiva-mccr/p2p-script-studio/pull/811): Review: a suggestion that puts back words an accepted one changed says so, with See it and Pick from before (CM-8, \#787)
- 2026-12-16 · [PR 810](https://github.com/kiva-mccr/p2p-script-studio/pull/810): Replies: words pasted from the script become a quote of their row; one Ctrl+Z leaves them plain (CM-7, \#786)
- 2026-12-16 · [PR 808](https://github.com/kiva-mccr/p2p-script-studio/pull/808): Lessons: one saved while its comment was open fills in how it ended by itself (CM-6, \#783)
- 2026-12-16 · [PR 805](https://github.com/kiva-mccr/p2p-script-studio/pull/805): Comments: a quote stays marked, faint, while its cell is typed in (CM-4)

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
