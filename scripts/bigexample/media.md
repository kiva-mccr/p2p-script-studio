# `scripts/bigexample/media.ts`

The big example's footage and photos (BX-1): each NASA item in `SOURCES`, cut and encoded with ffmpeg (H.264 and VP9
960 px wide at 24 frames a second, one ProRes .mov), and `CREDITS.md` listing each file with its source.

## Rules and pitfalls

- Kept light (BX-24, Kiva 2026-12-29: "can we make the footage more lightweight?", then "still feels like too much"): 960 px wide, H.264 at CRF 30 and VP9 at
  CRF 48, each clip only as long as its rows use, plus about a second. That took the footage from 175 MB to about
  20 MB; in stills side by side it is slightly softer when the preview is large. The upright clip keeps its 60 frames a second and the clouds
  their 25, so the big example still mixes frame rates. A row that shows more of a clip needs its `seconds` raised here.
- Videos are read in place from NASA's masters with `-ss` before `-i`: only the part needed is downloaded (the 4K
  master is 3.9 GB). Photos are kept in `.bigexample-cache/`.
- Each source was checked by hand for third-party footage, logos and music before it went in (Hurricane Matthew's
  video was left out: it holds a third-party aerial shot). The videos' sound is dropped, except the OLYMPEX wind.
- A file already in the output folder isn't made again: delete it to remake it.
- Every clip sits inside one shot (BX-5): a clip with a shot cut stops the build (`cuts.ts`) and is deleted. Places
  were picked from the cut times listed in `cuts.md`; the same view twice (rows 4 and 19 once both showed the
  coast) is worth avoiding too.
- A clip's name says what is on screen (BX-10, 2026-12-11): after a clip is moved or trimmed, look at it and rename
  it in `CLIPS` and `episode/script.md` together if the name no longer fits.
- Every encoded clip has a key frame every second (`keyframes.ts`, BX-11): a reversed clip decodes from the key frame
  before its end, so libx264's default (one in 250 frames) left the snowplough waiting for all 240 frames (PB-26).
  A clip whose gap is over 1.1 s stops the build and is deleted, like a shot cut.
- BX-18b: a photo may carry `encode` (ffmpeg arguments). Two are saved on their sides with it (`transpose`), as a
  phone saves them, so their rows show the turn edit; `cloudy-earth.jpg` is the flat map `splats.py` wraps round the
  globe.
