// Key frames in the big example's clips (BX-11): one every second, so a clip played backwards or sought into starts
// fast. Backwards play decodes from the key frame before the end (src/lib/backwards.ts): with libx264's default of
// one in 250 frames, the 8 s snowplough had only its first, and a reversed row waited for all 240 frames (PB-26).
import { spawnSync } from 'node:child_process';

// ffmpeg's encoder option for a key frame at every whole second, whatever the clip's frame rate (libx264 and VP9).
export const KEYS = ['-force_key_frames', 'expr:gte(t,n_forced)'];

// The longest stretch (s) a video file goes without a key frame, its end counted as one.
export function keyGap(file: string): number {
  const run = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'packet=pts_time,flags',
    '-of', 'csv=p=0', file], { encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`ffprobe couldn't read ${file}: ${run.stderr.slice(-500)}`);
  const packets = run.stdout.trim().split('\n').map((l) => l.split(','));
  const times = packets.map(([t]) => Number(t)).filter((t) => !Number.isNaN(t));
  const keys = packets.filter(([, flags]) => flags?.startsWith('K')).map(([t]) => Number(t)).sort((a, b) => a - b);
  keys.push(Math.max(...times));
  return Math.max(...keys.slice(1).map((t, i) => t - keys[i]));
}
