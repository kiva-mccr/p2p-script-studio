// The voice-over as an .mp3 (#237, board 86): the lined-up takes, one after another with `gap` seconds between, encoded
// by LAME as WebAssembly through Mediabunny's own MP3 encoder (@mediabunny/mp3-encoder, shipped with the app, so
// nothing leaves the computer). Run in voicefile.worker.ts only; tests call it directly. The page reads `KBPS` from
// lib/wav.ts, so it never pulls Mediabunny in.
import { AudioSample, AudioSampleSource, BufferTarget, Mp3OutputFormat, Output } from 'mediabunny';
import { registerMp3Encoder } from '@mediabunny/mp3-encoder';
import { KBPS } from './wav';

// This many samples go in at once.
const CHUNK = 1152 * 32;
registerMp3Encoder();

// After each chunk `between` is awaited (the worker pauses there to hear a newer setting); false stops it, giving null.
export async function encodeMp3(clips: Float32Array[], rate: number, gap: number, between = (): boolean | Promise<boolean> => true): Promise<Blob | null> {
  const output = new Output({ format: new Mp3OutputFormat({ xingHeader: false }), target: new BufferTarget() });
  const source = new AudioSampleSource({ codec: 'mp3', bitrate: KBPS * 1000 });
  output.addAudioTrack(source);
  await output.start();
  const pause = new Float32Array(Math.round(gap * rate));
  let at = 0; // samples in so far
  for (const [i, samples] of clips.entries()) {
    for (const part of i && pause.length ? [pause, samples] : [samples]) {
      for (let from = 0; from < part.length; from += CHUNK) {
        const data = part.subarray(from, from + CHUNK);
        const sample = new AudioSample({ data, format: 'f32', numberOfChannels: 1, sampleRate: rate, timestamp: at / rate });
        await source.add(sample);
        sample.close();
        at += data.length;
        if (!(await between())) return await output.cancel(), null;
      }
    }
  }
  await output.finalize();
  return new Blob([output.target.buffer!], { type: 'audio/mpeg' });
}
