# `src/screens/Welcome.svelte`

The first-open welcome (HP-7, the user's pick: a small card, bottom right, never blocking): Take the tour, Meet
the helpers, Turn helpers off, ×. Shown the very first time the app opens in this browser and, with Learning mode on, again as
"Welcome back" after a long break (`helpers.welcome`, lib/helpers.svelte.md, lib/learning.md). Also the Undo bar
after Turn helpers off (`helpers.undo`).

It asks once (KP-77, Kiva's pick A, mock-up https://claude.ai/artifact/GZuVzymEDvwf4fxJrPrM6f): opening the example
answers it (App.svelte's `tryExample`), so it is not on the example's list too, and the example's tag (its menu) keeps only Take
the tour (Meet the helpers is at the tour's end, the helpers' switch in Settings). Turn helpers off also stops the
tours playing by themselves (screens/Tour.md).

- **Used by:** `App.svelte` (one for the whole app; not on the download and For IT pages). **Tests:** `tests/e2e/welcome.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It never blocks: no backdrop, no focus taken, the page under it works. It sits above the timeline's drawer (`--drawer`).
- Any answer (a button, ×, or a tour that starts by itself: screens/Tour.svelte) ends it for good: `welcome-seen`,
  this browser's own. The e2e tests start with it answered (playwright.config.ts); a spec with its own storage adds it.
- Take the tour is the app's job (`onTour`, App.svelte's `takeTour`): from anywhere it opens the example at its script
  with the tours as on a first visit (`tourAfresh`); a tour's own screen mounts late, so a count bumped before it is
  there is never heard.
- Meet the helpers (HP-9) is the app's job too (`onMeet`, App.svelte's `meetHelpers`): it sets `meet.asked`, which
  the tour's screen takes once it is there (screens/Tour.md), so it is heard however late that screen mounts.
- The Undo bar is for the links only: in Settings the switch is its own way back.
