// The speech models' loader (SE-1, SE-5), shared by Follow my voice (speech.worker.ts) and cuts on a word
// (hear.worker.ts). Everything comes from the app itself: ONNX Runtime's WebAssembly is the copy built into the app (not
// cdn.jsdelivr.net), and the models are the files the deploy pinned and put beside the website (models.lock.json), not
// Hugging Face. The sealed app (SE-10) gets both from the page instead (lib/sealedruntime.ts).
import { env, pipeline as make } from '@huggingface/transformers';
import lock from './models.lock.json';
import type { ModelsLock } from './modelfiles';
import { FILES_SITE } from './filesite';

const onnx = env.backends.onnx as { wasm?: { wasmPaths?: unknown; wasmBinary?: ArrayBuffer } };
// No path at all: ONNX Runtime then uses its glue built into this worker and the .wasm file Vite put beside it.
if (onnx.wasm) onnx.wasm.wasmPaths = {};
// Never Hugging Face. The website reads the files site as Transformers.js's "remote" (its documented way to host the
// models yourself): since transformers.js 4 a "local" path that is an https address is never asked whether a file is
// there, so the processor and tokenizer came back missing (RL-4). The sealed app reads its zip as a local path.
env.allowRemoteModels = !__SEALED__;
env.allowLocalModels = __SEALED__;
env.remoteHost = __SEALED__ ? 'sealed:/none/' : FILES_SITE;
env.localModelPath = 'sealed:/models/';

/** Where a model's files are read: models/<revision>/<model>/ on the files site (BX-9) (a new revision is a new
 *  address, so the browser's kept copy of an older one is never mixed in), or the sealed app's zip. */
function place(model: string) {
  const revision = (lock as ModelsLock)[model]?.revision ?? 'none';
  env.remotePathTemplate = `models/${revision}/{model}/`;
}

type Zip = { blob: Blob; index: Record<string, [number, number]> };

// The sealed app has nothing beside it: the page hands over the runtime and the speech models' zip (if added in
// Settings) as the worker starts, and nothing is made before they arrive.
let added = true; // the sealed app's zip
const runtime = __SEALED__
  ? new Promise<void>((resolve) =>
      self.addEventListener('message', (e: MessageEvent<{ type: string; wasm: ArrayBuffer; models: Zip | null }>) => {
        if (e.data?.type !== 'sealed-runtime') return;
        e.stopImmediatePropagation(); // not the worker's own message
        onnx.wasm!.wasmBinary = e.data.wasm;
        const zip = e.data.models;
        added = !!zip;
        env.useBrowserCache = false;
        env.useCustomCache = true;
        env.customCache = {
          // Transformers.js asks for "<localModelPath><model>/<file>": the zip's entries are named "<model>/<file>".
          match: async (key: string) => {
            const at = zip?.index[String(key).replace(/^sealed:\/models\//, '')];
            return at ? new Response(zip!.blob.slice(at[0], at[0] + at[1])) : undefined;
          },
          put: async () => {},
        };
        resolve();
      }))
  : null;

const pipeline = (async (task: string, model: string, options: object) => {
  await runtime;
  // Without the zip there's nothing to read (and reaching for a file beside the page would be refused).
  if (!added) throw new Error('The speech models aren\'t added: add speech-models.zip in Settings');
  place(model);
  return (make as (...a: unknown[]) => unknown)(task, model, options);
}) as unknown as typeof make;

/** A speech-recognition pipeline from the site's pinned files. Typed loosely: the pipeline's own types are too large
 *  for the checker, so each worker names what it gets back. */
export const speechPipeline = <T>(model: string, options: object) =>
  (pipeline as unknown as (task: string, model: string, options: object) => Promise<T>)('automatic-speech-recognition', model, options);
