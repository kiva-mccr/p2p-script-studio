// Whisper with word timings (SB-8), in a worker so the page stays smooth while a take is heard. On the graphics card
// (WebGPU) where there is one, otherwise on the processor (WebAssembly), as Follow my voice (speech.worker.ts).
// Whisper rather than Moonshine: only Whisper says when each word starts.
import { speechPipeline } from './models';
import { startSpeech, type Device } from './speechstart';

const MODEL = 'onnx-community/whisper-base_timestamped';
// q8 on both (SE-5): the q4 decoder is 124 MB, over GitHub Pages' 100 MB a file, so the app can't serve it.
const DTYPE = {
  webgpu: { encoder_model: 'fp32', decoder_model_merged: 'q8' },
  wasm: { encoder_model: 'fp32', decoder_model_merged: 'q8' },
};
type Out = { text: string; chunks?: { text: string; timestamp: [number, number | null] }[] };
type Hear = (audio: Float32Array, options: object) => Promise<Out | Out[]>;
let asr: Promise<Hear> | null = null;
const OPTIONS = { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 };

const make = (device: Device) => speechPipeline<Hear>(MODEL, { dtype: DTYPE[device], device });
const start = () => startSpeech(make, (ready, silence) => ready(silence, OPTIONS));

onmessage = async (event: MessageEvent<{ audio: Float32Array }>) => {
  try {
    const out = await (await (asr ??= start()))(event.data.audio, OPTIONS);
    const chunks = (Array.isArray(out) ? out : [out]).flatMap((o) => o.chunks ?? []);
    // Each word with when it starts and ends (the end since AU-14: a word is lit only while it is said).
    const r = (t: number) => Math.round(t * 100) / 100;
    const words = chunks.filter((c) => c.text.trim())
      .map((c) => (c.timestamp[1] === null ? [c.text.trim(), r(c.timestamp[0])] : [c.text.trim(), r(c.timestamp[0]), r(c.timestamp[1])]));
    postMessage({ type: 'heard', words });
  } catch {
    asr = null;
    postMessage({ type: 'error' });
  }
};
