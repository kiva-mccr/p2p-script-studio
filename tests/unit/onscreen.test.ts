// The video export shows what the timeline's preview shows (Kiva, 2026-12-14: "what I see exporting and on the
// timeline are very different"): every quarter second, the same pictures, each video at the same moment of its
// file, with the same edit.
import { describe, expect, it, vi } from 'vitest';
import { sourceTime, type ClipEdit } from '../../src/lib/clipedit';
import { EDIT, plan, type Plan } from '../../src/lib/editxml';
import { editsOf, shotOf } from '../../src/lib/onscreen';
import { parseScript, rows, type Script } from '../../src/lib/script';
import { layout } from '../../src/lib/timeline';
import { isVideo } from '../../src/lib/filekinds';
import { itemAt } from '../../src/lib/video';
import { rowLength } from '../../src/lib/voice.svelte';
import text from '../fixtures/every-feature.md?raw';

// A row with no pictures shows its on-screen words, read through the page's DOM, which unit tests don't have.
vi.mock('../../src/lib/format', async (real) => ({ ...(await real<object>()), plain: (text: string) => text }));

const RAW = 20; // every video file is 20 s long here, but the drone's 5 s
const raw = (path: string) => (path.endsWith('drone.mp4') ? 5 : RAW);
const clip = (path: string) => (isVideo(path) ? raw(path) : undefined);
type Seen = { paths: string[]; times: (number | null)[]; edits: (ClipEdit | null)[] };

// The file's moment shown for a video `t` seconds into its edited clip; null for a picture.
const moment = (path: string, edit: ClipEdit | null | undefined, t: number) => (isVideo(path) ? Math.round(sourceTime(edit ?? null, raw(path), t) * 100) / 100 : null);

function compare(script: Script) {
  const laid = layout(script, rowLength({}, 160, clip), clip);
  const stage = { blocks: laid.blocks, byId: new Map(rows(script).map((r) => [r.id, r])), numbers: new Map(rows(script).map((r, i) => [r.id, i + 1])) };
  const p: Plan = plan(script, laid, { ...EDIT, stacked: false, markers: false, captions: false });
  const out: { at: number; preview: Seen; video: Seen }[] = [];
  for (let at = 0.1; at < laid.total - 0.1; at += 0.25) {
    const b = laid.blocks.find((x) => x.start <= at && at < x.start + x.seconds)!;
    const shot = shotOf(stage, b, at - b.start);
    const edits = editsOf(stage, shot).map((e, i) => (isVideo(shot.paths[i]) ? e : null));
    const preview: Seen = { paths: shot.paths, edits, times: shot.paths.map((path, i) => moment(path, edits[i], shot.ats?.[i] ?? shot.at ?? 0)) };
    const items = p.video[0];
    const item = items[itemAt(items, at)];
    const source = item && p.media.get(item.name)!;
    const into = (i: number) => (item.into?.[i] ?? 0) + at - item.start;
    let video: Seen;
    if (!source || source.kind === 'card' || source.kind === 'take') video = { paths: [], times: [], edits: [] };
    else if (source.kind === 'collage') {
      const clips = source.paths.map((path, i) => (isVideo(path) ? (item.clips?.[i] ?? null) : null));
      video = { paths: source.paths, edits: clips, times: source.paths.map((path, i) => moment(path, clips[i], into(i))) };
    } else if (source.kind === 'last') video = { paths: [source.path], edits: [item.edit ?? null], times: [moment(source.path, item.edit, 1e6)] };
    else {
      const edit = source.kind === 'copy' && source.video ? (item.edit ?? null) : null;
      video = { paths: [source.path], edits: [edit], times: [moment(source.path, edit, into(0))] };
    }
    out.push({ at: Math.round(at * 100) / 100, preview, video });
  }
  return out;
}

describe('the video export shows what the timeline shows', () => {
  it('in a script that uses every feature', () => {
    for (const { at, preview, video } of compare(parseScript(text))) expect({ at, ...video }).toEqual({ at, ...preview });
  });

  it("plays a collage's videos with their edits: cut, speed, backwards, fitted to the row", () => {
    const script = parseScript(`## 1 <!-- id: aaaaa -->
Dialogue:
Leaves catch light and turn it into sugar for the plant to grow.

Files:
- assets/leaf.jpg
- assets/sun.mp4 (edit: 0:02 to 0:08, 2×)
- assets/back.mp4 (edit: 0:01 to 0:05, reversed)
- assets/fit.mp4 (edit: 0:00 to 0:06, fit row)

Timeline: collage
`);
    const all = compare(script);
    expect(all.length).toBeGreaterThan(8);
    for (const { at, preview, video } of all) expect({ at, ...video }).toEqual({ at, ...preview });
    expect(all[4].video.edits.filter(Boolean)).toHaveLength(3);
  });

  it('shows a row whose start an earlier clip covers from the moment the preview does', () => {
    const script = parseScript(`## 1 <!-- id: aaaaa -->
Dialogue:
A drone rises.

Files:
- assets/drone.mp4

Timeline: clip runs

## 2 <!-- id: bbbbb -->
Dialogue:
And the river bends east, away from the town, towards the hills and the sea beyond them all.

Files:
- assets/river.mp4 (edit: 0:01 to 0:15, 1.5×)
`);
    const all = compare(script);
    const after = all.filter((x) => x.preview.paths[0] === 'assets/river.mp4');
    expect(after.length).toBeGreaterThan(0);
    expect(after[0].preview.times[0]).toBeGreaterThan(1.5); // partway in, not the cut's first frame
    for (const { at, preview, video } of all) expect({ at, ...video }).toEqual({ at, ...preview });
  });
});
