# `src/screens/Settings.svelte`

The Settings window (AU-3), opened from ⋯ in a script's top bar or the gear on the script list (UX-18), in sections (AP-76, mock-up
https://claude.ai/artifact/JFA8WLMmJfWnbL3DpMeRV3). Drawn in the page (no browser dialog). This file is only the
window and the list: the sections are one long page, each in its own file, with their names down the left. The list
lights the section in view; a click glides to it. The list is in groups by where a person looks (ST-1, mock-up
https://claude.ai/artifact/AwW67WTkt4Udq91RwpvZyM, the user's pick H after a blind test): first, with no name, You
(`YouSettings.svelte`) and This computer (`ComputerSettings.svelte`); The tabs (Script list, Side panels, Review,
Assets: `ScreenChoices.svelte`, AR-8b); Play and record (Voice-over, `VoiceSettings.svelte`; Speaking speed,
`SpeedSettings.svelte`; Teleprompter; Timeline, `TimelineSettings.svelte`); Print and sources (Print; Citations,
`CiteSettings.svelte`, the team's, marked "team"); Help and debugging (Help and helpers, `HelperSettings.svelte`,
AR-7; Keyboard shortcuts, `Shortcuts.svelte`; Speed sensors, `SensorSettings.svelte`, moved from This computer in
ST-2, the user's ask and name; Big example, `BigSettings.svelte`, BX-2). A group's name stands over its sections in
the list and in the page. A search box at the top of the page, Find a setting, shows only the sections, and inside one the parts under each small heading, that hold the words. A choice takes effect at once and is kept in this
browser only, or also in the folder on this computer when one is picked; the foot says which, and says "For the
whole team" while Citations is the section in view.

- **Used by:** `screens/Header.svelte` (⋯ in a script) and `screens/List.svelte` (the gear, UX-18). **Tests:** `tests/e2e/settings.spec.ts`, `tests/e2e/settingslist.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Find a setting reads the page itself (each part's own words), so a new setting is found with no list to keep. It
  hides what doesn't match with the class `unsought`; every section stays drawn, so a choice half made is not lost.
  A part is what lies under one `<h4>`: give a setting its own `<h4>` when it should be found alone.
- The list of sections scrolls when the window is short (sixteen names).
- The order and the groups are `GROUPS` (ST-1), the user's pick from a blind test: fresh readers shown only the group
  names found 50 of 57 errands' group first. Nobody looked for Citations beside You, so it sits with Print; Helpers and
  Keyboard shortcuts stay together and Big example stays last (the user's words). Moving a section or naming a group
  is the user's call. A group's name shows over the first of its sections that shows, and not at all while Find a
  setting holds words; in a narrow window the list has no group names.
- A section's id (`settings-helpers`…) and every setting's saved key stayed as they were when the names and order
  changed: other files and saved settings hold them.
- Drawn by `Window` (CR-8, screens/Window.md): the backdrop, title bar, × and closing are there.
- A new setting goes in its section's file, under a small heading (`<h4>`, styled here for every section). The grey
  line under a setting is `class="hint"` (with `help` to hide it), also styled here once for every section. A new
  section is the user's call: it is one entry in `NAMES`, one branch in the page and its own file.
- Find a setting stays at the top of the page, so a click glides a section's heading to just under it (`UNDER`, and
  `scroll-margin-top` for `scrollIntoView`), never to the very top: until ST-1 the heading and its first label slid
  behind the box. The box covers the gap above itself (its shadow), so nothing shows past it.
- The section in view is the last whose heading has reached the top of the box (just under Find a setting); at the very end it is the last one,
  which is too short to reach the top. While a click's glide is on its way the list shows the clicked one
  (`gliding`), and `scrollend` reads the place again (a scroll that cut the glide short left the list wrong: bug
  fixed while building).
- The window keeps one height and its page scrolls inside (`.body`, with `glide`); the backdrop scrolls only on a
  very short screen. Under 640 px wide the list sits above the page, in a row.
- Opens at the top with Done focused: the focus uses `preventScroll`, or the backdrop scrolls down to Done (bug fixed
  2026-11-16).
- Closes with ×, Done, Esc or a click on the dimmed page around it. Esc in the Microphone list closes only the list
  (it marks the key handled, and the window's Esc skips handled keys).
- The Write screen has a file chip called "leaf-closeup.jpg": tests pick ×'s "Close" with `exact: true`.
- Citations show only when given `root` (the Header and the List both pass the team's folder): they are the team's,
  kept in the wiki, not this browser's.
- You (ME-1, screens/YouSettings.md) is the first section, shown only with a folder open (`root`): it is the one
  section kept in the team's folder besides Citations, and the foot says so.
