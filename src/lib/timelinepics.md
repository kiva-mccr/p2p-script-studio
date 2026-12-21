# `src/lib/timelinepics.ts`

`readPictures`: the timeline's pictures, read from the script's folder while the timeline is open. First the files as
blob URLs (`urls`, for the playing preview), then each block's small picture (`small`): a photo's small copy and a
video's still, both from `makePreview` with a `thumbKey` (PF-19, PF-21). Split out of `Timeline.svelte` in CU-2.

- **Used by:** `screens/Timeline.svelte`. **Tests:** `tests/e2e/timeline.spec.ts`, `tests/e2e/video.spec.ts`.

## Rules and pitfalls

- Call it from an `$effect` and return what it returns: the clean-up stops the reading and revokes every URL made, so
  changing its files or leaving the script frees them. Folding doesn't (PB-9): Timeline starts it once open and keeps it.
- `urls` is handed over file by file. The clean-up frees them, and Timeline then empties its `urls`, so the preview
  is never given a freed link. Videos play from `kept.urls` (PF-22, lib/videokeep.svelte.md), which win over these.
- Only a video's still is shown on a block (never a `<video>` per block, AP-39). Previews are shared (lib/madepics.md):
  let go through `revokePreview`, never `URL.revokeObjectURL`.
- `small` is handed over after each picture, so blocks fill in as they're made rather than all at the end.
