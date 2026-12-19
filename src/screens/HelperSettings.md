# `src/screens/HelperSettings.svelte`

Settings › Help and helpers (the section is still `settings-helpers`; named Helpers until ST-1). First Help text:
Hide help text (AP-43, board 64, `lib/helptext.ts`; in General until ST-1). Then Helpers (AR-7, mock-up https://claude.ai/artifact/6Y2RReU2NkQMrcwL9pF9i5): each helper (lib/helpers.svelte.md)
has a tick box and two pictures, Off and On, side by side (the user's pick A), the one in use outlined and tagged
"in use". The pencils beside names you can edit are here, and so is the grip on files with its lit rows (AR-7c, its
picture is `GripPicture.svelte`), the ⋯ on things that have a menu (HP-1, `DotsPicture.svelte`) and the keys under the row being typed in (HP-2,
`KeysPicture.svelte`, its two pictures one over the other) , "Hold to move" with the faint row grip (HP-4, `HoldPicture.svelte`) and "Drop here" on every row while a file is dragged (HP-3,
`DropPicture.svelte`), the ▾ on the speaker (HP-5, `SpeakerPicture.svelte`: it starts off, so its Off picture is tagged
"how it starts") and the wheel words by the timeline's − + (HP-5, `WheelPicture.svelte`, one over the other); the join signs
in History (AR-7d) are `JoinPicture.svelte`; the pencil on the timeline's voice-over boxes (SB-30) is `RowLengthPicture.svelte`; the row's Add menu (AS-19) is `RowAddPicture.svelte`; the wiki page's Add menu and ⋯ (WK-2) are `WikiToolsPicture.svelte`; the two equation helpers are `HelperEquations.svelte` (EQ-1).

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`, `tests/e2e/helptext.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The line under Hide help text is never marked `help`, so it can be found again; the other hints are.
- Opened from an intro's "Turn this helper off…" (HP-8, `settingsAsk.helper`, read once as Settings opens): that
  helper's switch is lit and scrolled into view, with a line on Learning mode under it, and Learning mode's own
  switch is lit too, saying what it does to the helpers left on. Switched off, the lit helper offers Undo in place.
- "Helpers on / off" is the first line (HP-7): off, every switch under it is disabled and grey and keeps its tick;
  the pictures still work.
- Learning mode (HP-6) is the first switch, with `LearningPicture.svelte`. Tick boxes and "in use" follow
  `helpers.switched`, and a helper Learning mode has faded says so under its switch (`known`), which stays ticked.
- The pictures work (the user, 2026-12-10): what the helper points at is done in them for real, with and without
  the sign, on made-up names kept nowhere. A picture never touches a script or a setting other than its helper.
- A double-click on a picture switches the helper to it, except on a name, a box or a button inside, where it does
  what the picture is there to show (it edits the name).
- Esc in a name's box ends the edit and stops there, so Settings stays open.
- A picture that can be emptied (a file taken off every row) puts a fresh one back after a moment: the user's rule
  for the helpers to come.
- A name is the person's once edited: `data-hide` then, for Feedback's Cover. The made-up ones are the app's own
  words and stay uncovered (cover.spec.ts fails either way round).
- A new helper is tried by the user first (the user's rule, 2026-12-10): a mock-up of its switch and its two
  working pictures, handled and agreed, before any of it is built here.
- Opened with `settingsAsk.helper = 'all'` (the end of Meet the helpers, HP-9) it shows the section's top with
  nothing lit; a helper's id lights that helper and Learning mode (HP-8).
- Meet the helpers (TR-4, the user: "the helpers setting card needs a meet the helpers button"), under the section's
  first line while helpers are on: Settings closes (`onClose`, passed by Settings.svelte) and `tours.helpers` goes up.
