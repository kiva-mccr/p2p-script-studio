import { afterEach, expect, it, vi } from 'vitest';
import { sensors } from '../../src/lib/sense';

// CR-12: the "speech: word times" sensor read the sound's length after the sound was handed to the worker (its buffer
// moved there, so 0 long), and every take read as 0 s.
vi.mock('../../src/lib/voiceexport', () => ({ decoder: () => async () => new Float32Array(16000 * 2) }));

afterEach(() => { sensors.off(); sensors.clear(); vi.unstubAllGlobals(); });

it('times the hearing of a take with its real length, though its sound went to the worker', async () => {
  class FakeWorker extends EventTarget {
    onmessage: ((e: { data: unknown }) => void) | null = null;
    onerror: (() => void) | null = null;
    postMessage(data: { audio: Float32Array }, transfer: Transferable[]) {
      structuredClone(data, { transfer }); // moves the buffer away, as a real worker's postMessage does
      setTimeout(() => this.onmessage?.({ data: { type: 'heard', words: [] } }));
    }
  }
  vi.stubGlobal('window', {});
  vi.stubGlobal('Worker', FakeWorker);
  const { hear } = await import('../../src/lib/hear');
  sensors.on();
  await hear(new Blob(['x']));
  const times = sensors.readings().find((r) => r.name === 'speech: word times');
  expect(times?.data.seconds).toBe(2);
});
