# `src/screens/Credits.svelte`

The Credits window (AP-31, board 50), opened from ⋯ in a script: who worked on it, each with a blurb on what they
did on this script; + Add a person picks from the folder's people (the script's writers first; Find matches a name or
a usual role) or adds someone new; Contact details opens `Contact.svelte`.

- **Used by:** `screens/Editor.svelte` (mounted at its top level, like Print). **Tests:** `tests/e2e/credits.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Drawn by `Window` (CR-8, screens/Window.md): the backdrop, title bar, × and closing are there.
- The credits live in the script's front matter: a change sets `script.front` and calls `onChange`, so it saves,
  merges and gets History like any edit.
- A blurb typed for someone with no usual role becomes it on leaving the box (a new people file); failing that is
  quiet, since the blurb itself is saved with the script.
- Someone new with a name already in the folder (case-blind) is that person, not a second one.
- Closing (Done, ×, Esc, a click outside) saves open contact details first; if that fails the window stays open
  with the message.
- Two Done buttons can show (the contact details' and the window's): tests pick them inside `.contact` or `.foot`.
- "Speaks as" (#221) is saved on leaving the box (Enter too), not on each key, since the rows that name the old short
  name are renamed with it. A name another credit has, or "Narrator", is refused with a message and the box put back;
  emptied, that person's rows go back to the narrator.
