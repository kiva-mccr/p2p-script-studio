# `src/lib/onesound.ts`

One sound at a time (AU-13): `claim(who)` pauses whatever was playing before `who` starts. `claimMedia` is the
`onplay` of an `<audio>` or `<video>`: `screens/MediaPlayer.svelte` does it for every screen (CR-8).

- **Used by:** `lib/play.svelte.ts` (the script's player, on start and carry on), `screens/MediaPlayer.svelte` (every
  video and sound played from a file), `screens/EditClip.svelte` (its stage). **Tests:** `tests/unit/onesound.test.ts`,
  `tests/e2e/previews.spec.ts`.

## Rules and pitfalls

- Something new that makes sound calls `claim` when it starts (and on carrying on after a pause), or it plays over
  the script.
- `claim` only pauses, never stops: the one paused keeps its place, so its ▶ carries on.
- The muted, autoplaying pictures in the timeline's preview (`PreviewShot.svelte`) are silent and must not claim:
  they would pause the script they belong to.
