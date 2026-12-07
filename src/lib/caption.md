# `src/lib/caption.ts`

Text on the timeline's preview (SB-23, mock-up agreed by the user, 2026-12-07): the setting (`captionOf`,
`withCaption`, the front matter's `preview text:` line) and what the caption shows (`dialogueShown`, `onScreenShown`).

- **Used by:** `screens/Timeline.svelte`, `screens/PreviewText.svelte`, `screens/Write.svelte`, `screens/Editor.svelte`.
  **Tests:** `tests/unit/caption.test.ts`, `tests/e2e/timeline.spec.ts`, `tests/e2e/spoken.spec.ts`,
  `tests/e2e/untrusted.spec.ts`.

## Rules and pitfalls

- One setting for everyone in the script (the user's ask), so it is in script.md's front matter, never this browser's
  storage. Off is no line at all, as `shape:`; an unknown value reads as Off.
- Dialogue: with the take's heard times (`spokenTimes`, AU-14), the sentence of the word being said, that word lit;
  between words the last said sentence stays. With no heard times, the whole dialogue (at most three lines shown),
  nothing lit and no sentence picked: the user's rule is never to light by estimate.
- Words come from `dialogueWords`, the same as `spokenTimes`, so a heard word's place is the caption's; marks and
  citations are left out (`clearMarks`), as in everything read aloud.
- Shown as text (Svelte escapes it), never `{@html}`: script files are untrusted (SE-3).
