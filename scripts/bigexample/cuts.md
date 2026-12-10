# `scripts/bigexample/cuts.ts`

The shot cuts inside a clip (BX-5): ffmpeg's scene filter (score above 0.3) on the clip `media.ts` has just made. A
clip with a cut stops the build and is deleted, so the next run makes it again.

## Rules and pitfalls

- showinfo logs to stderr, which `execFileSync` drops on success: it runs through `spawnSync`.
- Read at 640 wide: the 4K clip takes seconds, and the cuts land at the same frames (checked on OLYMPEX and the snow
  montage, 2026-12-10).
- A clip that trips it: move its `at` inside one shot or shorten it. OLYMPEX's cuts are at 17.6, 37.2, 49.2, 60.3,
  72.6 and 86.3 s; the snow montage's at 7.0, 24.0, 29.1, 42.9, 64.4 and 78.2 s.
