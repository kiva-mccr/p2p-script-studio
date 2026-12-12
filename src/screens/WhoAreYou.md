# `src/screens/WhoAreYou.svelte`

"Is that you?" (ME-1): shown once a folder's people are read, when the name this browser has is the earlier name of
someone there. "I'm …" takes their new name (the same person on another computer); "I'm someone else" asks for a
different name (a second Sam, after the first became Sam K). Either way the App keeps the name and loads the page
again; nothing is written to the folder.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/you.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Never taken without asking: two people can share a first name, and the browser can't tell which one it is.
- Closed without an answer, it comes back with the next load: until then this browser's writes show as the renamed
  person's (lib/renamed.md).
- Not shown in the example: its name is this tab's own.
