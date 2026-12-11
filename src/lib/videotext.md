# `src/lib/videotext.ts`

Text on the exported video (EX-30, mock-up agreed by the user, 2026-12-08): `videoText` lays out what the video shows
over its picture, from the video's own timeline (its blocks, so rows left out move the text with them): subtitles cut
from the dialogue by lib/subtitles.ts and the on-screen text as titles. `textAt` gives what shows at a moment, each
subtitle word with its tone (said, lit, later), for lib/video.ts to draw.

- **Used by:** `screens/ExportVideo.svelte` (made), `lib/video.ts` (drawn). **Tests:** `tests/unit/videotext.test.ts`,
  `tests/e2e/video.spec.ts`.

## Rules and pitfalls

- The subtitles are the ones Export › Subtitles makes with no video (`fromTimeline`, `cut`, `toLines`, its settings),
  so a burned-in video and its .srt agree. Words are timed as Subtitles times them (heard, else estimated): fine for
  when a subtitle shows, never for lighting.
- A word is lit only from `spokenTimes` (the take's heard words), as on the timeline's preview (SB-23): a subtitle with
  no heard word is all white, the user's rule never to light by estimate. Lit is off unless ticked.
- Each line's words are matched to the pieces in order (one piece is one word, split on spaces as `toLines` joins
  them); a cue typed over doesn't exist here (only Subtitles' own screen edits cues).
- The on-screen title shows only while its row's pictures do (`picks`), as on the preview; a placeholder or card row
  gets none. Marks and citations are left out (`onScreenShown`, parts: words and equations, EQ-2); the text is drawn on the canvas, never HTML.
- Whether each shows starts as the script's `preview text:` (lib/caption.ts) and is Export's own state after: not kept.
