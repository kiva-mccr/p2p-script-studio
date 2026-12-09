// The voice-over's worker (lib/voicefile.md): holds every take's sound for the visit, handed over once as each is
// decoded, and makes the .wav and the .mp3 from it off the page. A newer .mp3 stops the older; an older .wav is dropped.
import { mp3Steps } from './mp3';
import type { Ask, Answer } from './voicefile';
import { wavFile } from './wav';

const takes = new Map<number, Float32Array>();
const latest = { wav: 0, mp3: 0 };
const say = (answer: Answer) => self.postMessage(answer);

self.onmessage = async (e: MessageEvent<Ask>) => {
  const ask = e.data;
  if (ask.kind === 'take') return void takes.set(ask.row, ask.samples);
  const { kind, id, order, rate, gap } = ask;
  latest[kind] = id;
  const stale = () => latest[kind] !== id;
  const clips = order.map((c) => (!c.silent && takes.get(c.row)) || new Float32Array(c.length));
  try {
    // The .wav in one go (1.5 s for 300 takes), so it is never held up behind the .mp3's steps.
    const file = kind === 'wav' ? wavFile(clips, rate, gap) : await mp3(clips, rate, gap, stale);
    if (file && !stale()) say({ kind, id, file });
  } catch (error) {
    say({ kind, id, error: String(error) });
  }
};

// The .mp3, with a pause every 100 ms or so to hear a newer request (null once there is one). Not more often: each
// pause costs at least 4 ms in a worker.
async function mp3(clips: Float32Array[], rate: number, gap: number, stale: () => boolean): Promise<Blob | null> {
  const steps = mp3Steps(clips, rate, gap);
  let since = performance.now();
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
    if (performance.now() - since < 100) continue;
    await new Promise((r) => setTimeout(r));
    if (stale()) return null;
    since = performance.now();
  }
}
