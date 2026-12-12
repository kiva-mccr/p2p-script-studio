# `src/screens/People.svelte`

People (AP-31, board 50), from the script list's People button: everyone in the folder with their usual role, how
many scripts credit them, their email (a mailto link) and LinkedIn. A name opens their contact details
(`Contact.svelte`) and the scripts that credit them, as links; someone no script credits can be removed.

- **Used by:** `screens/List.svelte`. **Tests:** `tests/e2e/credits.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Drawn by `Window` (CR-8, screens/Window.md): the backdrop, title bar, × and closing are there.
- Remove from the folder offers Undo in the window (UX-13, through the one `undo`, shown in the window with `UndoMessage`): Undo saves the person again, a new file
  as any change is, so the newest says they're in.
- People are only added from a script's Credits (board 50); this window shows, edits and removes.
- Which scripts credit someone is read from every script.md's front matter (`creditedOn`); a script mid-sync is
  skipped. The people show first, never waiting on it (AR-10g): until it is in, the count is blank, their details
  say "Finding the scripts that credit …", and Remove from the folder is not offered (it needs to know nobody is
  credited).
- Closing or opening another name saves open contact details first.
- Each name has the person's dot (ME-1, `PersonDot`). Someone who picked a colour or a picture, or changed their name, in
  Settings › You is listed here even when no script credits them.
