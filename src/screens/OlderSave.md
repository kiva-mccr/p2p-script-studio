# `src/screens/OlderSave.svelte`

The amber bar over Write, Review and Assets while an older save is looked at: the History ring dropped on a save that
isn't an open line's newest (the ring is you, Kiva's pick A, 2026-12-17; mock-up
https://claude.ai/artifact/2bg557ydwQABomdJaFmQLA). "An older save of Working line. Read-only, so nothing newer is
lost." with who saved it and when, Split Off from here and Go to newest.

- In the top bar (Header's `under`), so it stays in view as Write scrolls and counts in `--bar-h`: Write keeps its
  place, which hid a bar at the top of the page.
- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/historyring.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Go to newest goes into the save's own line when it is open (`onGo`, through the Editor's `goInto`, which saves
  what is waiting first); a closed line's, or the line worked in, only drops the older save (`onBack`).
- A branch's name is the team's own words, so it is in `data-hide`; "Working line" (script.md) is ours and is not.
- `onBack` ends the bar (the Editor drops it), and a destroyed component's props are gone: `newest` reads what it
  needs first (seen as Go to newest doing nothing).
