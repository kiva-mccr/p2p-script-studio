// The big example's shot-cut guard (BX-5, scripts/bigexample/cuts.md).
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cutTimes, cutsIn } from '../../scripts/bigexample/cuts';

// ffmpeg is on the big example's workflow, not on the test check's runner.
const ffmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

describe('the shot cuts in a clip', () => {
  it('reads the times of the frames the scene filter let through', () => {
    const log = `Input #0, mov,mp4 from 'a.mp4':
[Parsed_showinfo_2 @ 0x1] n:   0 pts: 275275 pts_time:9.17583 duration:   3003 fmt:yuv420p
[Parsed_showinfo_2 @ 0x1] n:   1 pts: 330330 pts_time:11 duration:   3003 fmt:yuv420p
[out#0/null @ 0x2] video:1kB audio:0kB`;
    expect(cutTimes(log)).toEqual([9.17583, 11]);
    expect(cutTimes("Input #0, mov,mp4 from 'a.mp4':\n[out#0/null @ 0x2] video:1kB")).toEqual([]);
  });

  it.runIf(ffmpeg)('finds a cut from one shot to another, and none in a single shot', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cuts-'));
    const make = (name: string, filter: string) => {
      const file = join(dir, name);
      spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', filter, '-pix_fmt', 'yuv420p', file]);
      return file;
    };
    const oneShot = make('one.mp4', 'testsrc2=size=320x180:rate=25:duration=3');
    const twoShots = make('two.mp4', 'testsrc2=size=320x180:rate=25:duration=2,negate=enable=gte(t\\,1)');
    expect(cutsIn(oneShot)).toEqual([]);
    const cuts = cutsIn(twoShots);
    expect(cuts).toHaveLength(1);
    expect(cuts[0]).toBeCloseTo(1, 1);
  });

  // The snow montage's cut from a street sign to a crossing sign scored 0.19, under the first threshold (0.3).
  it.runIf(ffmpeg)('finds a soft cut between two shots that look alike', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cuts-'));
    const file = join(dir, 'soft.mp4');
    spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=25:duration=2,eq=brightness=0.12:enable=gte(t\\,1)', '-pix_fmt', 'yuv420p', file]);
    const cuts = cutsIn(file);
    expect(cuts).toHaveLength(1);
    expect(cuts[0]).toBeCloseTo(1, 1);
  });
});
