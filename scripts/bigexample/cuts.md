# `scripts/bigexample/cuts.ts`

The shot cuts inside a clip (BX-5): ffmpeg's scene filter (score above 0.15) on the clip `media.ts` has just made. A
clip with a cut stops the build and is deleted, so the next run makes it again.

## Rules and pitfalls

- showinfo logs to stderr, which `execFileSync` drops on success: it runs through `spawnSync`.
- Read at 640 wide: the 4K clip takes seconds, and the cuts land at the same frames (checked on OLYMPEX and the snow
  montage, 2026-12-10).
- A clip that trips it: move its `at` inside one shot or shorten it. OLYMPEX's cuts are at 17.6, 37.2, 49.2, 60.3,
  72.6 and 86.3 s; the snow montage's at 7.0, 13.2, 18.6, 24.0, 29.1, 42.9, 64.4 and 78.2 s.
- Grey, snowy shots cut softly: the snow montage's cuts at 13.2 s (street sign to crossing sign) and 18.6 s (to a
  branch) score 0.19 and 0.29, and the first threshold, 0.3, let `snowfall.webm` through holding both (2026-12-11).
  A single shot, even panning or snowing, stays under 0.1 in both sources, so 0.15 sits between.
