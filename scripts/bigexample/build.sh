#!/bin/bash
# The big example's zip (BX-1), from nothing: NASA's footage, the documents, the voice-over takes, then the folder with
# its .studio/ written through the app's code, zipped. Needs ffmpeg, Python 3, Node and `npm ci`. Run by the
# "Big example" workflow, which publishes the zip as a release; by hand: scripts/bigexample/build.sh <work folder>
set -euo pipefail
work=$(realpath -m "${1:-.bigexample-out}")
here=$(dirname "$0")
mkdir -p "$work"
node --experimental-strip-types --no-warnings "$here/media.ts" "$work"
python3 -m venv "$work/.venv"
"$work/.venv/bin/pip" install -q -r "$here/requirements.txt"
"$work/.venv/bin/python" "$here/made.py" "$work"
"$work/.venv/bin/python" "$here/splats.py" "$work"
"$work/.venv/bin/python" "$here/scenes.py" "$work"
"$work/.venv/bin/python" "$here/pi.py" "$work"
"$work/.venv/bin/python" "$here/sky.py" "$work"
"$work/.venv/bin/python" "$here/maps.py" "$work"
# The voice (Kokoro 1.0, int8, Apache 2.0), checked against the files the first zip was made with.
model="$work/kokoro-v1.0.int8.onnx"; voices="$work/voices-v1.0.bin"
base=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
[ -f "$model" ] || curl -sSfL -o "$model" "$base/kokoro-v1.0.int8.onnx"
[ -f "$voices" ] || curl -sSfL -o "$voices" "$base/voices-v1.0.bin"
sha256sum -c - <<SUMS
6e742170d309016e5891a994e1ce1559c702a2ccd0075e67ef7157974f6406cb  $model
bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d  $voices
SUMS
"$work/.venv/bin/python" "$here/takes.py" "$work" "$model" "$voices"
"$work/.venv/bin/python" "$here/takes.py" "$work/pi" "$model" "$voices" "$here/pi/script.md"
# One-Minute Sky (BX-22): takes for the three episodes that got as far as recording.
# The old maps episode (BX-23), recorded on 14 December, after the fact check.
"$work/.venv/bin/python" "$here/takes.py" "$work/maps" "$model" "$voices" "$here/maps/script.md" 1797260400000
sky=(0 1796727600000 1797330120000 1797420600000)   # 8, 15 and 16 December, each just before its send
for n in 1 2 3; do "$work/.venv/bin/python" "$here/takes.py" "$work/sky/$n" "$model" "$voices" "$here/sky/$n/script.md" "${sky[$n]}"; done
# Each take heard now (PB-16), with the app's pinned Whisper, so the big example opens with nothing to hear.
node --experimental-strip-types --no-warnings "$here/words.ts" "$work"
node --experimental-strip-types --no-warnings "$here/words.ts" "$work" "$work/pi/voice"
node --experimental-strip-types --no-warnings "$here/words.ts" "$work" "$work/maps/voice"
for n in 1 2 3; do node --experimental-strip-types --no-warnings "$here/words.ts" "$work" "$work/sky/$n/voice"; done
BIG_EXAMPLE="$work" npx vitest run -c "$here/vitest.config.ts"
cd "$work" && rm -f big-example.zip
find "Water Cycle" -exec touch -d 2026-12-09T00:00:00Z {} +
zip -q -r -X -9 big-example.zip "Water Cycle"
echo "$work/big-example.zip"
