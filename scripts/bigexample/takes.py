# The big example's voice-over takes (BX-1): one per row, read by a made-up voice (Kokoro 1.0 int8, Apache 2.0, as for
# the small example): af_heart is the narrator (Kiva), bf_emma is Ana, af_bella and am_michael are Rhea and Owen,
# the made-up hydrologist and soil scientist the "Ask an expert" rows interview (Jordan recorded them). Rows 5's and 26's takes were read from
# older lines (OLDER), so the app shows them as Outdated. A row with nothing said gets no take.
# One-Minute Sky (BX-22): its first three episodes are read the same way, by the narrator.
# The π lesson (BX-21) is read the same way from its own script into its own folder: Leo teaches (bm_george), Maya asks (af_sarah).
#   python3 scripts/bigexample/takes.py <folder> <kokoro.onnx> <voices.bin> [script.md [first take's time, ms]]     (needs kokoro-onnx and soundfile)
import sys, os, re, json, subprocess, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

folder, model, voices = sys.argv[1:4]
text = open(sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(__file__), 'episode', 'script.md'), encoding='utf-8').read()
kokoro = Kokoro(model, voices)
os.makedirs(os.path.join(folder, 'voice'), exist_ok=True)
# Each speaker's voice, and who recorded their takes. No Speaker line: the narrator.
VOICES = {None: ('af_heart', 'Kiva'), 'Ana': ('bf_emma', 'Ana'), 'Rhea': ('af_bella', 'Jordan'), 'Owen': ('am_michael', 'Jordan'),
          'Leo': ('bm_george', 'Leo'), 'Maya': ('af_sarah', 'Maya')}
OLDER = {'wc17s': 'And some soaks into the ground as groundwater.',
         'wc4dd': 'It starts with the sun. Sunlight warms the ocean, and water at the surface turns into an invisible gas called water vapour.',
         # One-Minute Sky 3 (BX-22): row 6 was recorded before Ana sent it back, so its take is of the old joke.
         'ss6ma': "On Mars it's the other way round: red sky, blue sunset. Mars is just backwards."}
# A fixed time so the takes come out the same each run: 2026-11-29 for the episode, 2026-12-17 (after its send) for another script, or the time given (One-Minute Sky: each episode was recorded before it was sent).
at = 1796000000000 if len(sys.argv) <= 4 else int(sys.argv[5]) if len(sys.argv) > 5 else 1797590000000
for n, row in enumerate(re.findall(r'^## \d+ <!-- id: (\w+) -->\n(.*?)(?=^## |\Z)', text, re.S | re.M)):
    rid, body = row
    said = re.search(r'Dialogue:\n(.*?)\n+On screen:', body, re.S).group(1).strip()
    said = re.sub(r'\s*\[@[^\]]+\]', '', said)
    if not said:
        continue  # a silent row (the title, the montage, the camera original): no take
    speaker = (re.search(r'^Speaker: (\w+)', body, re.M) or [None, None])[1]
    voice, by = VOICES[speaker]
    read = OLDER.get(rid, said)
    samples, rate = kokoro.create(read.replace('**', ''), voice=voice, speed=1.0, lang='en-us')
    wav = tempfile.mktemp(suffix='.wav')
    sf.write(wav, samples, rate)
    webm = os.path.join(folder, 'voice', f'row-{rid}.webm')
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-af', trim, '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '48k', webm], check=True)
    os.remove(wav)
    seconds = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', webm], capture_output=True, text=True).stdout)
    with open(os.path.join(folder, 'voice', f'row-{rid}.json'), 'w', encoding='utf-8') as f:
        json.dump({'by': by, 'at': at + n * 60000, 'seconds': round(seconds, 2), 'text': read}, f, ensure_ascii=False)
    print(rid, round(seconds, 2))
