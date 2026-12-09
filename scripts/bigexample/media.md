# `scripts/bigexample/media.ts`

The big example's footage and photos (BX-1): each NASA item in `SOURCES`, cut and encoded with ffmpeg (H.264 and VP9
at 720p or 1080p, one ProRes .mov, the 4K clip copied as filmed), and `CREDITS.md` listing each file with its source.

## Rules and pitfalls

- Videos are read in place from NASA's masters with `-ss` before `-i`: only the part needed is downloaded (the 4K
  master is 3.9 GB). Photos are kept in `.bigexample-cache/`.
- Each source was checked by hand for third-party footage, logos and music before it went in (Hurricane Matthew's
  video was left out: it holds a third-party aerial shot). The videos' sound is dropped, except the OLYMPEX wind.
- A file already in the output folder isn't made again: delete it to remake it.
