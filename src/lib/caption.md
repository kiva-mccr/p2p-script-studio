# `src/lib/caption.ts`

Text on the timeline's preview (SB-23, mock-up agreed by the user, 2026-12-07; both at once since SB-26): the setting (`captionOf`,
`withCaption`, the front matter's `preview text:` line) and what the caption shows (`dialogueShown`, `onScreenShown`).

- **Used by:** `screens/Timeline.svelte`, `lib/previewhost.svelte.ts`, `screens/PreviewText.svelte`, `screens/Write.svelte`, `screens/Editor.svelte`,
  `screens/ExportVideo.svelte`, `lib/videotext.ts` and `lib/video.ts` (`partsText`) (the video's text starts as this setting, EX-30).
  **Tests:** `tests/unit/caption.test.ts`, `tests/e2e/timeline.spec.ts`, `tests/e2e/spoken.spec.ts`,
  `tests/e2e/untrusted.spec.ts`.

## Rules and pitfalls

- One setting for everyone in the script (the user's ask), so it is in script.md's front matter, never this browser's
  storage. `Caption` is two switches (`dialogue`, `onScreen`), written as a comma list (`dialogue, on screen`);
  neither is no line at all, as `shape:`; an unknown word is ignored. An app from before SB-26 reads the both line as
  Off (it knew only a single value).
- Dialogue: with the take's heard times (`spokenTimes`, AU-14), the sentence of the word being said, that word lit;
  between words the last said sentence stays. With no heard times, the whole dialogue (at most three lines shown),
  nothing lit and no sentence picked: the user's rule is never to light by estimate.
- Words come from `dialogueWords`, the same as `spokenTimes`, so a heard word's place is the caption's; marks and
  citations are left out (`clearMarks`), as in everything read aloud.
- Shown as text (Svelte escapes it), never `{@html}`: script files are untrusted (SE-3).
- On screen: `onScreenShown` gives parts, words and equations (EQ-2, Kiva 2026-12-11), so the preview and the video
  draw equations as Review does; found with format.ts's `equationSpans`, so a `$` the page doesn't read as an equation
  isn't one here either; a blank equation (`$ $`) is left out. Never its LaTeX code: where KaTeX can't draw one,
  `plainTex` (Kiva, 2026-12-08); `partsText` is the whole as plain text.
