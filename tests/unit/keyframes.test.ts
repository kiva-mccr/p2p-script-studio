// The big example's key frames (BX-11, scripts/bigexample/keyframes.md): one every second, so reversed clips start fast.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KEYS, keyGap } from '../../scripts/bigexample/keyframes';

// ffmpeg is on the big example's workflow, not on the test check's runner.
const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

describe('key frames in the big example', () => {
  it.runIf(ffmpeg)('puts one every second in H.264 and VP9, whatever the frame rate, where the default leaves one', () => {
    const dir = mkdtempSync(join(tmpdir(), 'keys-'));
    const make = (name: string, rate: number, encode: string[]) => {
      const file = join(dir, name);
      const run = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=size=320x180:rate=${rate}:duration=4.5`,
        ...encode, '-pix_fmt', 'yuv420p', file]);
      expect(run.status).toBe(0);
      return file;
    };
    const x264 = ['-c:v', 'libx264', '-preset', 'ultrafast'];
    const vp9 = ['-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '8'];
    expect(keyGap(make('plain.mp4', 30, x264))).toBeGreaterThan(4);
    for (const [name, rate, encode] of [['a.mp4', 25, x264], ['b.mp4', 60, x264], ['c.webm', 30, vp9]] as const) {
      expect(keyGap(make(name, rate, [...encode, ...KEYS]))).toBeLessThanOrEqual(1.01);
    }
  });
});
