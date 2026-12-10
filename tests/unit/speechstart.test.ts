// AR-5a: both speech workers start through startSpeech: the graphics card first, checked on a second of silence,
// else the processor.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startSpeech, type Device } from '../../src/lib/speechstart';

function card(adapter: unknown) {
  vi.stubGlobal('navigator', { gpu: { requestAdapter: async () => adapter } });
}

function setUp(cardRuns: boolean) {
  const made: Device[] = [];
  const make = async (device: Device) => (made.push(device), device);
  const check = vi.fn(async (ready: Device, silence: Float32Array) => {
    expect(silence.length).toBe(16000);
    if (ready === 'webgpu' && !cardRuns) throw new Error('no');
  });
  const fallback = vi.fn();
  return { made, make, check, fallback };
}

describe('startSpeech', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the processor when there is no graphics card, without a check', async () => {
    card(null);
    const s = setUp(true);
    expect(await startSpeech(s.make, s.check, s.fallback)).toBe('wasm');
    expect(s.made).toEqual(['wasm']);
    expect(s.check).not.toHaveBeenCalled();
    expect(s.fallback).not.toHaveBeenCalled();
  });

  it('uses the processor when asking for the card throws', async () => {
    vi.stubGlobal('navigator', { gpu: { requestAdapter: async () => { throw new Error('no'); } } });
    const s = setUp(true);
    expect(await startSpeech(s.make, s.check)).toBe('wasm');
  });

  it('falls back to the processor when the card fails the check', async () => {
    card({});
    const s = setUp(false);
    expect(await startSpeech(s.make, s.check, s.fallback)).toBe('wasm');
    expect(s.made).toEqual(['webgpu', 'wasm']);
    expect(s.fallback).toHaveBeenCalledOnce();
  });

  it('keeps the card when it passes the check', async () => {
    card({});
    const s = setUp(true);
    expect(await startSpeech(s.make, s.check, s.fallback)).toBe('webgpu');
    expect(s.made).toEqual(['webgpu']);
    expect(s.check).toHaveBeenCalledOnce();
    expect(s.fallback).not.toHaveBeenCalled();
  });
});
