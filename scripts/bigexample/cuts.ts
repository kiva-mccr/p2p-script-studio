// The shot cuts inside a clip (BX-5): ffmpeg's scene filter, as NASA's b-roll was measured with. media.ts stops the
// build when a clip it has just made holds one, so a row never shows half of one shot and half of the next.
import { spawnSync } from 'node:child_process';

// A cut is a frame whose scene score is above this. 0.3 missed two cuts between grey, snowy shots of the snow montage
// (0.19 and 0.29, 2026-12-11); a single shot, panning or snowing, stays under 0.1.
const SCENE = 0.15;

// The times (s) of the cuts in ffmpeg's showinfo log: one "pts_time:" per frame the scene filter let through.
export function cutTimes(log: string): number[] {
  return [...log.matchAll(/pts_time:(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]));
}

// The cuts in a video file, read at 640 wide (the 4K clip too: the scores barely change and it is ten times quicker).
export function cutsIn(file: string): number[] {
  // showinfo writes to stderr, which execFileSync doesn't return on success.
  const run = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-an', '-vf',
    `scale=640:-2,select='gt(scene,${SCENE})',showinfo`, '-f', 'null', '-'], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`ffmpeg couldn't read ${file}: ${run.stderr.slice(-500)}`);
  return cutTimes(run.stderr);
}
