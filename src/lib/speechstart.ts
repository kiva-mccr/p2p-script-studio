// How both speech workers start their model (AR-5a): on the graphics card (WebGPU) where there is one and it runs the
// model, otherwise on the processor (WebAssembly).
export type Device = 'webgpu' | 'wasm';

async function gpu() {
  try {
    const gpu = (navigator as unknown as { gpu?: { requestAdapter: () => Promise<unknown> } }).gpu;
    return !!(await gpu?.requestAdapter());
  } catch {
    return false;
  }
}

/** The model made on the graphics card and tried on a second of silence (a card that can't run it fails here, not
 *  mid-script), else made on the processor. `fallback` runs before the processor's try, after a failed card. */
export async function startSpeech<T>(
  make: (device: Device) => Promise<T>,
  check: (ready: T, silence: Float32Array) => Promise<unknown>,
  fallback?: () => void,
): Promise<T> {
  if (await gpu()) {
    try {
      const ready = await make('webgpu');
      await check(ready, new Float32Array(16000));
      return ready;
    } catch {
      fallback?.();
    }
  }
  return make('wasm');
}
