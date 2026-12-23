# `src/screens/CommonPicks.svelte`

A small round info button that opens a list of the usual choices, each with a line on what it is for and its size;
clicking one picks it (EX-37, Kiva 2026-12-23, mock-up https://claude.ai/artifact/TWw1LKL7pebkH2NNDUYugz).

- **Used by:** `screens/FrameChoices.svelte` (the common frame shapes beside Frame size). **Tests:** `tests/e2e/video.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Bits UI's `DropdownMenu`, styled by src/menu.css (`act-menu`, `act-head`, `act`, `act-foot`) as the right-click menu.
- A pick's `on` marks the one in use (an `accent-tint` fill) when the list opens again.
- Esc closes only the list, through a `keys` layer while it is open (lib/keys.md), never the export behind it.
- The button sits inside a `<legend>`: the fieldset takes its name from the legend's words only (`aria-labelledby`),
  or the group would be called "Frame size Common frame shapes".
