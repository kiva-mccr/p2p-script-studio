// Whisper with word timings (SB-8), in a worker so the page stays smooth while a take is heard. On the graphics card
// (WebGPU) where there is one, otherwise on the processor (WebAssembly), as Follow my voice (speech.worker.ts).
// Whisper rather than Moonshine: only Whisper says when each word starts. The model and its settings: lib/whisper.ts.
import { speechPipeline } from './models';
import { startSpeech, type Device } from './speechstart';
import { WHISPER, WHISPER_DTYPE, WHISPER_OPTIONS, wordsOf, type WhisperOut } from './whisper';

type Hear = (audio: Float32Array, options: object) => Promise<WhisperOut | WhisperOut[]>;
let asr: Promise<Hear> | null = null;

const make = (device: Device) => speechPipeline<Hear>(WHISPER, { dtype: WHISPER_DTYPE, device });
const start = () => startSpeech(make, (ready, silence) => ready(silence, WHISPER_OPTIONS));

onmessage = async (event: MessageEvent<{ audio: Float32Array }>) => {
  try {
    const out = await (await (asr ??= start()))(event.data.audio, WHISPER_OPTIONS);
    postMessage({ type: 'heard', words: wordsOf(out) });
  } catch {
    asr = null;
    postMessage({ type: 'error' });
  }
};
