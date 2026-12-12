# `scripts/bigexample/keyframes.ts`

Key frames in the big example's clips (BX-11): `KEYS` asks ffmpeg for one at every whole second, and `keyGap` reads
a made file's longest stretch without one. `media.ts` adds `KEYS` to every clip it encodes and stops the build when
a clip's gap is over 1.1 s, as it does for a shot cut.

## Rules and pitfalls

- `-force_key_frames expr:gte(t,n_forced)` rather than `-g`: `-g` counts frames, so it would need each clip's frame
  rate (25, 30 and 60 here); the expression is in seconds and works for libx264 and libvpx-vp9 alike.
- Read the packets' `K` flag, not `-skip_frame nokey`: ffprobe's VP9 decoder ignores skip_frame and lists every frame.
- Not checked: the 4K clip (copied as filmed, NASA's own key frames) and the ProRes file (every frame is a key frame).
