# Script Studio: what shipped, and the numbers

Written by the Speed workflow on every merge to main (newest: PR 629, 2026-12-11). The numbers are in [tally.csv](tally.csv) (the app's size) and [index.csv](index.csv) (the speed session); each merge is measured on whatever machine GitHub gives it, so read the speed charts over several merges.

## Merged

- 2026-12-11 · [PR 629](https://github.com/kiva-mccr/p2p-script-studio/pull/629): AR-4: Edit clip measured; the 4K filmstrip's stills made in a worker
- 2026-12-11 · [PR 628](https://github.com/kiva-mccr/p2p-script-studio/pull/628): PB-15 follow-up: the timeline's videos play with Play again, not after the first take
- 2026-12-11 · [PR 627](https://github.com/kiva-mccr/p2p-script-studio/pull/627): BX-10: the big example's clips named for what they show; snowfall trimmed to one shot
- 2026-12-11 · [PR 625](https://github.com/kiva-mccr/p2p-script-studio/pull/625): HI-4i: flags stay in their branch and follow a joined row
- 2026-12-11 · [PR 624](https://github.com/kiva-mccr/p2p-script-studio/pull/624): AR-7a: Settings › Helpers, double-click edits a name, the pencils a helper
- 2026-12-11 · [PR 623](https://github.com/kiva-mccr/p2p-script-studio/pull/623): RM-2: what shipped, with charts, on the speed-readings branch's README
- 2026-12-11 · [PR 621](https://github.com/kiva-mccr/p2p-script-studio/pull/621): Opening ends when script.md already holds the newer of two unfolded change files (AR-9a)
- 2026-12-11 · [PR 619](https://github.com/kiva-mccr/p2p-script-studio/pull/619): PB-15 follow-up: a take made ready ahead doesn't wait for its time to move
- 2026-12-11 · [PR 617](https://github.com/kiva-mccr/p2p-script-studio/pull/617): RL-1: one video frame reader (Mediabunny) for stills, filmstrip and export pictures
- 2026-12-11 · [PR 616](https://github.com/kiva-mccr/p2p-script-studio/pull/616): PB-16: hearing waits while playing or recording; the big example ships with word times
- 2026-12-11 · [PR 615](https://github.com/kiva-mccr/p2p-script-studio/pull/615): PB-15: the first take after Play no longer runs behind the clock
- 2026-12-11 · [PR 612](https://github.com/kiva-mccr/p2p-script-studio/pull/612): AR-9: shared test helpers
- 2026-12-11 · [PR 613](https://github.com/kiva-mccr/p2p-script-studio/pull/613): Copy a paused preview video 7 times after a click, not 30 (AR-1c)
- 2026-12-11 · [PR 610](https://github.com/kiva-mccr/p2p-script-studio/pull/610): PB-21: a cut clip's shot shows once it has its first frame, no black after the last row
- 2026-12-11 · [PR 609](https://github.com/kiva-mccr/p2p-script-studio/pull/609): Start a take again when it stands still after a device change (PB-19)
- 2026-12-11 · [PR 608](https://github.com/kiva-mccr/p2p-script-studio/pull/608): PB-25: reversed clips decoded before Play and their cut
- 2026-12-11 · [PR 607](https://github.com/kiva-mccr/p2p-script-studio/pull/607): Turn on the PixiJS skills and Svelte plugin for Claude
- 2026-12-11 · [PR 606](https://github.com/kiva-mccr/p2p-script-studio/pull/606): PB-18 with PB-14: no stand after cuts to videos
- 2026-12-11 · [PR 604](https://github.com/kiva-mccr/p2p-script-studio/pull/604): Fix two tests that failed at random under load
- 2026-12-11 · [PR 605](https://github.com/kiva-mccr/p2p-script-studio/pull/605): RM-1: record each merge's size in tally.csv for the roadmap's charts

## The app's size

### Lines of code: 30,382

+316 since PR 605 (20 merges).

```mermaid
xychart-beta
  x-axis ["605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "Lines of code" 30030 --> 30410
  line [30066, 30076, 30099, 30099, 30104, 30126, 30138, 30141, 30141, 30177, 30188, 30236, 30237, 30240, 30240, 30355, 30366, 30366, 30357, 30382]
```

### Functions: 5,283

+66 since PR 605 (20 merges).

```mermaid
xychart-beta
  x-axis ["605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "Functions" 5210 --> 5290
  line [5217, 5218, 5219, 5219, 5221, 5230, 5233, 5233, 5233, 5236, 5241, 5251, 5251, 5251, 5251, 5272, 5275, 5275, 5275, 5283]
```

### Code files: 323

+6 since PR 605 (20 merges).

```mermaid
xychart-beta
  x-axis ["605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "Code files" 316.4 --> 323.6
  line [317, 317, 317, 317, 317, 317, 317, 317, 317, 317, 318, 319, 319, 319, 319, 322, 322, 322, 322, 323]
```

### Tokens to read code and notes: 669k

+11k since PR 605 (20 merges).

```mermaid
xychart-beta
  x-axis ["605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "k" 656.9 --> 670.1
  line [658, 659, 660, 660, 660, 661, 661, 661, 661, 662, 663, 664, 664, 665, 665, 668, 668, 668, 668, 669]
```

### Speed sensors: 88

+1 since PR 605 (20 merges).

```mermaid
xychart-beta
  x-axis ["605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "Speed sensors" 86.9 --> 88.1
  line [87, 87, 87, 87, 87, 87, 87, 87, 87, 87, 88, 88, 88, 88, 88, 88, 88, 88, 88, 88]
```

## Speed, 4× slowed (median ms)

### Key press to screen: 24.6 ms

−4.7 ms since PR 579 (40 merges).

```mermaid
xychart-beta
  x-axis ["579", "581", "582", "584", "586", "585", "587", "589", "591", "592", "594", "596", "595", "593", "599", "598", "597", "600", "601", "602", "605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "ms" 13.1 --> 37.1
  line [29.3, 22.5, 20.8, 21.7, 25.4, 20.6, 25.9, 23.7, 19.2, 23.5, 21.1, 18.6, 23.8, 28.6, 30.6, 28.9, 32, 18.5, 22.9, 23.9, 20.7, 24.6, 22.7, 22.1, 29.7, 25.7, 30.3, 26, 15.1, 25.5, 27.1, 26.3, 20.1, 27.5, 35.1, 28.4, 18.5, 19.8, 18, 24.6]
```

### Startup: 303.2 ms

−34.9 ms since PR 579 (40 merges).

```mermaid
xychart-beta
  x-axis ["579", "581", "582", "584", "586", "585", "587", "589", "591", "592", "594", "596", "595", "593", "599", "598", "597", "600", "601", "602", "605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "ms" 218 --> 409.7
  line [338.1, 285.6, 284.2, 284.9, 302.3, 273.9, 286.3, 291.3, 272.7, 363.6, 298.1, 269.3, 297.5, 264.9, 330.6, 368.9, 393.7, 276.7, 283.9, 294.7, 284.8, 286.5, 296.2, 295.1, 379.6, 308.9, 382.4, 360.8, 234, 310.5, 312.9, 364.1, 315.3, 384.6, 387, 384.9, 278.4, 268.3, 250.7, 303.2]
```

### Save: 136.6 ms

−45.5 ms since PR 579 (40 merges).

```mermaid
xychart-beta
  x-axis ["579", "581", "582", "584", "586", "585", "587", "589", "591", "592", "594", "596", "595", "593", "599", "598", "597", "600", "601", "602", "605", "604", "606", "607", "608", "609", "610", "613", "612", "615", "616", "617", "619", "621", "623", "624", "625", "627", "628", "629"]
  y-axis "ms" 103.3 --> 218.5
  line [182.1, 134.2, 126.1, 135.3, 154.3, 127.3, 141.8, 138.3, 120.1, 175.3, 132.3, 125.4, 138.4, 157.9, 166.2, 186.2, 193.8, 118.8, 133.4, 143.8, 130.2, 138.8, 136.6, 132.3, 193.7, 138.3, 195.1, 177.1, 112.9, 151.6, 160.3, 179.7, 139.9, 178.7, 208.9, 202.3, 125.6, 135.9, 114.8, 136.6]
```
