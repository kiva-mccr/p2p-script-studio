# `src/screens/Settings.svelte`

The Settings window (AU-3, mock-up 19), opened from ⋯ in the top bar. Drawn in the page (no browser dialog). Each
kind of setting has its own small heading; the first is Screen, with Hide help text (AP-43, board 64, `lib/helptext.ts`); then Voice-over, with the Microphone drop-down (`lib/mic.ts`; our own list since AU-5, board 33, so "(default)" sits on the right of the computer's default mic) and the three clean-up switches (AU-4, board 31, `lib/cleanup.svelte.ts`); then Read time (AP-12, board 21), the speaking
speed with − and + (10 at a time) and "Use N", the takes' speed, when the script has takes and N isn't the speed already. Then Timeline: Videos kept in memory, in MB (PF-22, `lib/videokeep.svelte.ts`).
Then This computer (LF-1, `LocalSettings.svelte`): the folder on this computer. Then Speed sensors (CR-7, `SensorSettings.svelte`): the switch that turns the code's sensors on, and Download.
A choice takes effect at once and is kept in this browser only, or also in the folder on this computer when one is picked (the foot says which).

- **Used by:** `screens/Header.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.

## Rules and pitfalls

- A new setting goes under its own heading here. If the window grows long, the headings become a list down the
  left (the agreed way to grow it; planned as AP-76 in ROADMAP.md, with its mock-up).
- Opens at the top with Done focused: the focus uses `preventScroll`, or the backdrop scrolls down to Done (bug fixed
  2026-11-16).
- Closes with ×, Done, Esc or a click on the dimmed page around it.
- The picked mic stays in the drop-down while it is unplugged, marked "(unplugged)", so it still shows as picked.
- The Microphone list is a button (role combobox) and a listbox: its keys are on the button, like a browser's
  drop-down. Esc there closes only the list (it marks the key handled, and the window's Esc skips handled keys).
- The Write screen has a file chip called "leaf-closeup.jpg": tests pick ×'s "Close" with `exact: true`.
- Keyboard shortcuts (AP-44) is the last part, `Shortcuts.svelte`, with its own rules.
- The speed box sets the speed on change (leaving the box or Enter), then shows the speed as kept (60 to 400).
- The line under Hide help text is never marked `help`, so it can be found again; the other hints here are.
- Citations (AP-8, `CiteSettings.svelte`) show only inside a script (`root`, passed from the Header): they are the
  team's, kept in the wiki, not this browser's.
