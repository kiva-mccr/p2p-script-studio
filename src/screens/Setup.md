# `src/screens/Setup.svelte`

The first-time screen (mock-up 1): your name, Choose folder, and the "Before you start" steps (a network drive, or a synced
folder such as OneDrive: the team is on a network drive). Also the
"Welcome back" screen when the browser wants permission for the remembered folder again, and the Chrome-or-Edge
note for other browsers. Under the folder steps, the offer of the example to try (AP-33, board 46), which the – folds
to one line, remembered by the browser (`lib/example.ts`).

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/setup.spec.ts`, `tests/e2e/example.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Welcome back's click also asks for the folder on this computer (LF-1, `allowLocal`), and starts both asks before
  either is answered: asked one after the other, the second came after the click stopped counting, and Settings
  showed Allow on every visit (seen by the user in Chrome, 2026-12-09; localfolder.spec.ts holds it). When its
  settings differ the page loads once more with them (`loadAgain`). Refused, the team's folder still opens.
- The sealed app (SE-10) has no example: Chrome gives a file opened from the computer no private storage.

- The folder picker and the permission prompt only open from a click, so both are called straight from the
  button's handler, before anything else is awaited.
- A missing name is said in the page (`novalidate`), not by the browser's bubble.
- Closing the picker is not an error (no message).
- The first line doesn't name OneDrive (AP-20): a team may sync another way. Only "Before you start" is about OneDrive.
- The example is not offered on "Welcome back" (a real folder is already picked) nor in other browsers.
- Welcome back's "Open <folder>" keeps its words in one inner `<span>`: `.primary` is a flex box, and in a flex box
  the space between "Open" and the folder name's tag was dropped ("OpenVideo Scripts"). setup.spec.ts checks the
  drawn text (`innerText`), since the name read aloud kept the space.
