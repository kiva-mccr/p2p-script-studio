# `src/lib/session.svelte.ts`

An open script's life, out of `Editor.svelte` (CR-8's script session): a `Session` makes the saver (`file`,
lib/saving.svelte.ts), opens the script (`open`), runs the one clock behind every background look (`start`, `check`),
knows when this person is away (lib/away.ts), and closes (`close`, `unload`). What a look inside the script brings
up to date is handed over by the Editor as `parts` (takes, comments, missing files, the tab counts).

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/unit/session.test.ts` (the clock, a hidden tab, closing; the
  Editor has no timer of its own), `tests/e2e/editor.spec.ts`, `conflict.spec.ts`, `handoff.spec.ts`,
  `history.spec.ts`, `away.spec.ts`, `news.spec.ts`, `pace.spec.ts`.

## Rules and pitfalls

- One clock (`#tick`, every 5 s): how often each thing happens is the `EVERY` table, counted against a noted time,
  with half a tick of slack. A new background look for an open script goes in `check` or on this clock, never on a
  timer of its own. (The saver's own waits, before a save and before a retry, are not looks: they stay its own.)
- The first tick checks at once (`#roundAt` starts at 0); `open` looks at the news folder before the script is read,
  so a note written meanwhile is caught by that first check.
- The 5 s check (`check`): access first (`file.checkAccess`), who else is editing (`file.readEditors`), then the
  news folder (PF-15, `lib/news.ts`): only with a note about this script from someone else (and the round after), or
  at the full look every 2 minutes, missing files, takes, comments, others' change files (`file.sync`), the tab
  counts and the plan (`looks`, for `Planning.svelte`). So a keeper's History entry can come up to 2 minutes after
  its 5 minutes when no one saves meanwhile. Ctrl+S saves at once (FX-2).
- PF-8: such a round lists History once (the keeper's sync lists it for its entry; `file.listed()` hands that to
  `readCounts`), and takes only every 30 s (`EVERY.takes`; `takes-every` in this browser's storage shortens it for
  tests) after a round that looked inside, even if no note comes after it. Your own take is in `voice.takes` at once.
  So someone else's new take can show up to 30 s late. Tests that write another person's take set `takes-every`.
- The check reads only what is new (PF-1): comment files by new names, take notes by a changed date or size, the
  Files column by one listing per folder. A round never starts while the last is still going (a slow drive made them
  pile up), and `notes` is only replaced when a note came or went, so Review isn't redrawn every 5 s.
- Pace (PF-16): the timer ticks every 5 s, but a round starts only while someone else's "… is editing" file is fresh
  (`file.editors`, read at the start of each round) or `EVERY.alone` (30 s) has passed since the last one (`roundAt`).
  So alone, someone who just opened the script is noticed up to 30 s later, and the next round is 5 s after that.
  Coming back to the tab or rejoining checks at once. Tests run at 5 s (`alone-every` in playwright.config.ts); a
  test that times the alone pace sets its own.
- Away (PF-14, `lib/away.ts`): after 2 minutes with no mouse, key or scroll (and nothing playing), the check and the
  heartbeat do nothing; the first touch, or coming back to the tab, rejoins (`file.back()`) and checks at once.
- "… is editing": `file` writes yours on opening and every 60 s (the clock, PF-18); leaving, `close` writes a last
  one marked `left` (`file.here(true, who, dir)`, AP-37), with the name read as the Editor closes (leaving
  the example takes its props away first, which threw); the folder is the saver's own `file.work`. Closing the tab tries the same from `unload`, best
  effort: if the tab is gone first, the others see "last seen" instead of "was here". The closing `leave()` and that
  file go through `closing()` (`lib/leaving.ts`), so the example's Start over and Undo wait for them.
- `open(path, parts, branch)` opens the script in a branch (HI-4c); `close` writes the last "… is editing" file in
  the folder worked in (`file.work`), not the script's.
- Reload to a new version (KP-11) saves through `saver()` (lib/leaving.ts), registered at the start of `open`, not in
  `start`: the script shows and takes typing before comments, takes and counts are read, and under load Reload saved
  nothing in that gap (NV-1). It first waits for `file.open` to finish: mid-open, the editors aren't read yet, so
  every computer would think itself the keeper and write script.md.
- Left while still opening (KP-32): the Editor's reads go on after its screen is gone and then call `start`, which
  does nothing once `close` ran (the left script kept writing "… is editing" every 60 s). `close` also waits for
  the opening before its `left` file: the opening writes one of its own, which, coming after, said "editing". Till
  that saving is done it stays a `saver()`, so a Reload to a new version still waits for it. Start over and Undo
  (`closed()`) wait for the opening too, rather than saving beside it. The Editor itself stops its `onMount` reads
  once gone (`gone`), so nothing (a waiting join, a closed branch) runs for a screen already left.
