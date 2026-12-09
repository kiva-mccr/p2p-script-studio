# The big example's voice-over takes (BX-1): one per row, read by a made-up voice (Kokoro 1.0 int8, Apache 2.0, as for
# the small example): af_heart is the narrator (Kiva), bf_emma is Ana. Row 17's take was read from an older line, so
# the app shows it as Outdated.
#   python3 scripts/bigexample/takes.py <folder> <kokoro.onnx> <voices.bin>     (needs kokoro-onnx and soundfile)
import sys, os, re, json, subprocess, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

folder, model, voices = sys.argv[1:4]
text = open(os.path.join(os.path.dirname(__file__), 'episode', 'script.md'), encoding='utf-8').read()
kokoro = Kokoro(model, voices)
os.makedirs(os.path.join(folder, 'voice'), exist_ok=True)
OLDER = {'wc17s': 'And some soaks into the ground as groundwater.'}
at = 1796000000000  # 2026-11-29, a fixed time so the takes come out the same each run
for n, row in enumerate(re.findall(r'^## \d+ <!-- id: (\w+) -->\n(.*?)(?=^## |\Z)', text, re.S | re.M)):
    rid, body = row
    said = re.search(r'Dialogue:\n(.*?)\n\n', body, re.S).group(1).strip()
    said = re.sub(r'\s*\[@[^\]]+\]', '', said)
    ana = 'Speaker: Ana' in body
    read = OLDER.get(rid, said)
    samples, rate = kokoro.create(read.replace('**', ''), voice='bf_emma' if ana else 'af_heart', speed=1.0, lang='en-us')
    wav = tempfile.mktemp(suffix='.wav')
    sf.write(wav, samples, rate)
    webm = os.path.join(folder, 'voice', f'row-{rid}.webm')
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-af', trim, '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '48k', webm], check=True)
    os.remove(wav)
    seconds = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', webm], capture_output=True, text=True).stdout)
    with open(os.path.join(folder, 'voice', f'row-{rid}.json'), 'w', encoding='utf-8') as f:
        json.dump({'by': 'Ana' if ana else 'Kiva', 'at': at + n * 60000, 'seconds': round(seconds, 2), 'text': read}, f, ensure_ascii=False)
    print(rid, round(seconds, 2))
