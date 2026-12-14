# `src/screens/PlayIcon.svelte`

▶ or ❚❚ (AU-13): every play and pause button draws its icon with this, so they all look alike: Lucide's play
and pause, filled (UI-7, screens/Icon.md). `pause` shows ❚❚
(what a click will do: pause), else ▶. It takes the text's colour and is hidden from screen readers: the button's
`aria-label` says Play or Pause.

- **Used by:** `Header.svelte`, `WriteRow.svelte`, `Review.svelte`, `Take.svelte`, `TimelinePreview.svelte`,
  `Teleprompter.svelte`.
- **Tour:** none.

## Rules and pitfalls

- Tests find play buttons by their `aria-label`, never by the icon's text (there is none).
