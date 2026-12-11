// Whisper with word timings (SB-8): the model, its settings and how its answer becomes a take's `words`, shared by the
// app's worker (hear.worker.ts) and the big example's build (scripts/bigexample/words.ts, PB-16), so a take heard
// at build time reads exactly as one heard in the browser. No Node or browser imports.

export const WHISPER = 'onnx-community/whisper-base_timestamped';
// q8 on both (SE-5): the q4 decoder is 124 MB, over GitHub Pages' 100 MB a file, so the app can't serve it.
export const WHISPER_DTYPE = { encoder_model: 'fp32', decoder_model_merged: 'q8' };
export const WHISPER_OPTIONS = { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 };

export type WhisperOut = { text: string; chunks?: { text: string; timestamp: [number, number | null] }[] };

/** Each word with when it starts and ends (the end since AU-14: a word is lit only while it is said), to 1/100 s. */
export function wordsOf(out: WhisperOut | WhisperOut[]): ([string, number] | [string, number, number])[] {
  const r = (t: number) => Math.round(t * 100) / 100;
  return (Array.isArray(out) ? out : [out]).flatMap((o) => o.chunks ?? []).filter((c) => c.text.trim())
    .map((c) => (c.timestamp[1] === null ? [c.text.trim(), r(c.timestamp[0])] : [c.text.trim(), r(c.timestamp[0]), r(c.timestamp[1])]));
}
