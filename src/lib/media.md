# `src/lib/media.ts`

What every player shares (CR-8): `mediaLength` (a media element's true length) and `mediaRate` (a speed held to what
a browser will play). The player itself is `screens/MediaPlayer.svelte`.

- **Used by:** `screens/MediaPlayer.svelte`, `screens/EditClip.svelte` (its stage; both use `playable`), `lib/cliplength.svelte.ts`.
  **Tests:** `tests/unit/oneplayer.test.ts`, `tests/e2e/clipedit.spec.ts`, `tests/e2e/timeline.spec.ts` (SB-20).

## Rules and pitfalls

- A recorded webm says its length is Infinity until asked for a time past its end: `mediaLength` seeks far ahead and
  waits for `durationchange` (3 s unless told otherwise), then gives 0 if it still doesn't know. The element is left
  at its end: the caller puts it back where it wants it.
- `playbackRate` throws outside 1/16 to 16: set it through `mediaRate`. A clip's speed can go past it (uncapped,
  2026-12-14): `playable` says when, and the players (MediaPlayer, EditClip's stage) then step the paused element by
  seeks on their own clock instead of playing it.
