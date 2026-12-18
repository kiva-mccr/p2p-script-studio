---
paths:
  - "src/**"
---
# Videos, sound, pictures and speech

Rules for anything that plays, times, shows or listens. Learnt from earlier steps: add a rule here when a step teaches one, and a test for it when a
look at the files can hold it (`tests/unit/rules.test.ts`).

- A screen that plays a video or a sound from a file uses `MediaPlayer` (CR-8, screens/MediaPlayer.md), never its own
  `<video>` or `<audio>`; lengths and speeds through lib/media.ts. `oneplayer.test.ts` holds it.
- A take's sound plays only through `Sound` (lib/takesound.md, AR-5), in the Editor's one `<audio>`, led by the
  script's player: never a decoded buffer of its own (`createBufferSource`; `oneplayer.test.ts` holds it).
- A video's edit (AS-5, lib/clipedit.md) is on its Files line: a new place that plays, times or exports a row's video
  asks `editIn(row.files, path)` (lengths: `editedClip`), never the file as it is.
  A picture's turn and crop (AS-6) too: draw it through `sourceCrop` (CSS, a mesh) or `picturePart` (a canvas).
- Media on demand (CR-5): videos are copied into memory only when the Timeline `want`s them (lib/videokeep.svelte.md);
  background work nobody waits for asks `await quiet(stop)` first (lib/quiet.md).
- A new place that shows a folder picture as a thumbnail passes `thumbKey(folder, path)` to `makePreview` (PF-21,
  lib/thumbs.md), never the file itself as an `<img>`: that reads the whole photo every time.
- No AudioWorklet or other script made in the page (blob:/data:): the policy refuses it, silently in some cases
  (lib/listen.md).
- The speech models come from the site (SE-5): pinned in `src/lib/models.lock.json`, fetched only by the deploy
  (`scripts/models.md`); a new model file the workers load must be pinned (`WANTED`) and stay under 100 MB.
- A still frame of a video (a still, a filmstrip, an exported picture) comes from `frameAt`/`framesAt`, or small and
  off the page from `stillsAt` (lib/frames.md, RL-1, AR-4, Mediabunny), never by seeking a `<video>` and waiting for `seeked`, except as their fallback
  where WebCodecs can't decode.
- A video played backwards takes its frames from `backwards` (lib/backwards.md, PB-12), never by seeking the element
  a frame at a time: every seek decodes from the last keyframe, which was chunky sped up (Kiva, 2026-12-10). The one
  exception (PB-26, Kiva's go, 2026-12-11): until its first frame is decoded, a step back every quarter second, so a
  long stretch on a busy computer never stands still (the snowplough stood still its whole row).
- Only the preview may be made smaller (PB-23; Kiva, 2026-12-10: "We need the system willing to take its time to do
  it right in the render"): lib/shotstage.ts hands a video to the graphics card at the size shown, and the video
  export never takes a picture from it, keeping the real size and every frame (`rules.test.ts` holds it).
- What kind a file is (picture, video, sound, opens in a tab, a clip) comes from lib/filekinds.ts (FT-1), never a
  regex of extensions of its own; a new extension is one line there (`filekinds.test.ts` holds it).

## Docs to read first (for Claude)
- PixiJS (the app is on 8.23.0): https://pixijs.com/llms.txt, and the `pixijs-skills` plugin.
- Mediabunny: https://mediabunny.dev/llms-full.txt
- MDN: WebCodecs https://developer.mozilla.org/en-US/docs/Web/API/WebCodecs_API, media guides
  https://developer.mozilla.org/en-US/docs/Web/Media, HTMLMediaElement
  https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement, Web Audio
  https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API
- Svelte 5: https://svelte.dev/docs/ai, and the `svelte` plugin (its MCP server and skills).
- Both plugins are listed in `.claude/settings.json` (marketplaces pixijs/pixijs-skills and sveltejs/ai-tools; the
  Svelte docs' older name sveltejs/mcp points to the same repo).
