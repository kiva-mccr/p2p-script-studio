// The playback, cuts and export check the user asked for once clip unification landed (2026-12-16 18:09Z): one script
// with collages (a layout, a place set by hand, two pictures taking turns in a place), sequences cut on words and at
// times, and clips on top (a corner, a place by hand, Fit its turn, a run-on, ` stops`, layers). For every quarter
// second the preview (lib/onscreen.ts) and the export plan (lib/editxml.ts `plan`, which both the MP4 in lib/video.ts
// and the XML draw) show the same pictures, at the same moment of each video, in the same boxes. And the script
// written again in the `place` words (AS-30e) lays out and exports exactly as the old words do.
import { describe, expect, it, vi } from 'vitest';
import { insetBox } from '../../src/lib/collage';
import { EDIT, plan, toXml } from '../../src/lib/editxml';
import { readLayers } from '../../src/lib/layers';
import { editsOf, insetsAt, shotOf } from '../../src/lib/onscreen';
import { parseScript, rows, type Script } from '../../src/lib/script';
import { changeChoices, insetsOf, isVideo, layout } from '../../src/lib/timeline';
import { itemAt } from '../../src/lib/video';
import { rowLength } from '../../src/lib/voice.svelte';
import { sourceTime } from '../../src/lib/clipedit';

vi.mock('../../src/lib/format', async (real) => ({ ...(await real<object>()), plain: (text: string) => text }));

const clip = (path: string) => (isVideo(path) ? 12 : undefined);
const OLD = `---
layers: [at 50% 50% size 30%, top left small]
---
# Integrity

## 1 <!-- id: r0001 -->
Dialogue:
The water rises from the sea into the sky and falls again as rain on the hills far away.

Files:
- assets/a.mp4
- assets/b.jpg
- assets/c.jpg

Timeline: cuts at "rises" "rain"

## 2 <!-- id: r0002 -->
Dialogue:
Clouds drift over the land and the wind carries them on across the mountains towards us.

Files:
- assets/d.jpg
- assets/e.jpg
- assets/f.mp4 (edit: 0:01 to 0:05)

Timeline: cuts at 2 s 4 s, clip runs

## 3 <!-- id: r0003 -->
Dialogue:
A leaf takes the light and makes sugar from it while the sun and the moon turn above it.

Files:
- assets/leaf.jpg
- assets/sun.mp4 (edit: 0:02 to 0:08)
- assets/moon.jpg

Timeline: collage big and small, "assets/leaf.jpg" at 0% 0% size 50%, same place assets/moon.jpg, cuts at 3 s

## 4 <!-- id: r0004 -->
Dialogue:
Here a face looks up, a star comes out and a map shows where the river goes after the storm.

Files:
- assets/sky.jpg
- assets/face.png (timeline)
- assets/star.png (timeline)
- assets/map.mp4 (edit: fit turn) (timeline)

Timeline: inset assets/face.png from 1 s for 2 s top left small, inset assets/star.png from 4 s for 1.5 s top left small, inset assets/map.mp4 from 0.5 s at 50% 50% size 30%

## 5 <!-- id: r0005 -->
Dialogue:
And at the end the river meets the sea once more, where the whole long journey began.

Files:
- assets/sea.jpg
- assets/route.mp4 (timeline)
- assets/long.mp4 (timeline)

Timeline: inset assets/route.mp4 from 2 s for 2 s at 50% 50% size 30%, inset assets/long.mp4 from 1 s for 10 s small stops, inset assets/face.png from 3 s for 1 s top left small over run-on
`;

// Every row's line written again in the place words, as any change to it would.
function rewrite(text: string): string {
  let out = text;
  for (const row of rows(parseScript(text))) out = out.replace(`Timeline: ${row.timeline}\n`, `Timeline: ${changeChoices(row, () => {})}\n`);
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
function seen(script: Script) {
  const laid = layout(script, rowLength({}, 160, clip), clip);
  const byId = new Map(rows(script).map((r) => [r.id, r]));
  const stage = { blocks: laid.blocks, byId, numbers: new Map(rows(script).map((r, i) => [r.id, i + 1])) };
  const p = plan(script, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
  const all = insetsOf(laid.blocks, byId, clip, laid.total), layers = readLayers(script.front);
  const out = [];
  for (let at = 0.1; at < laid.total - 0.1; at += 0.25) {
    const b = laid.blocks.find((x) => x.start <= at && at < x.start + x.seconds)!;
    const shot = shotOf(stage, b, at - b.start), edits = editsOf(stage, shot);
    const preview = { paths: shot.paths, boxes: shot.boxes ?? null, times: shot.paths.map((path, i) => (isVideo(path) ? r2(sourceTime(edits[i] ?? null, 12, shot.ats?.[i] ?? shot.at ?? 0)) : null)) };
    const item = p.video[0][itemAt(p.video[0], at)], source = item && p.media.get(item.name);
    const into = (i: number) => (item.into?.[i] ?? 0) + at - item.start;
    let video: typeof preview = { paths: [], boxes: null, times: [] };
    if (source?.kind === 'collage') {
      video = { paths: source.paths, boxes: source.boxes ?? null, times: source.paths.map((path, i) => (isVideo(path) ? r2(sourceTime(item.clips?.[i] ?? null, 12, into(i))) : null)) };
    } else if (source && (source.kind === 'copy' || source.kind === 'last')) {
      const edit = source.kind === 'last' || source.video ? (item.edit ?? null) : null;
      video = { paths: [source.path], boxes: null, times: [isVideo(source.path) ? r2(sourceTime(edit, 12, source.kind === 'last' ? 1e6 : into(0))) : null] };
    }
    const onTop = insetsAt(all, byId, at, layers).map((n) => ({ path: n.clip.path, at: r2(n.at), box: insetBox(n.clip.corner, n.clip.size, n.clip.box) }));
    const tracks = p.insets.flatMap((track) => {
      const i = itemAt(track, at), s = i >= 0 ? p.media.get(track[i].name) : undefined;
      return s && 'path' in s ? [{ path: s.path, at: r2((track[i].into?.[0] ?? 0) + at - track[i].start), box: track[i].box }] : [];
    });
    out.push({ at: r2(at), preview: { ...preview, onTop }, video: { ...video, onTop: tracks } });
  }
  return { laid, p, out, xml: toXml(p, 'Integrity', EDIT) };
}

describe('playback, cuts and export agree (the check after clip unification, 2026-12-16)', () => {
  const NEW = rewrite(OLD);

  it('writes every row in the place words', () => {
    expect(NEW.match(/^Timeline: .*$/gm)).toEqual([
      'Timeline: place fills: assets/a.mp4 then assets/b.jpg at "rises" then assets/c.jpg at "rain"',
      'Timeline: clip runs, place fills: assets/d.jpg then assets/e.jpg at 2 s then assets/f.mp4 at 4 s',
      'Timeline: layout big and small, place shares at 0% 0% size 50%: assets/leaf.jpg, place shares: assets/sun.mp4 then assets/moon.jpg at 3 s',
      'Timeline: place on top left small: assets/face.png from 1 s for 2 s then assets/star.png at 4 s for 1.5 s, place on top at 50% 50% size 30%: assets/map.mp4 from 0.5 s',
      'Timeline: place on top at 50% 50% size 30%: assets/route.mp4 from 2 s for 2 s, place on bottom right small: assets/long.mp4 from 1 s for 10 s stops, place on top left small: assets/face.png from 3 s for 1 s over run-on',
    ]);
  });

  for (const [name, text] of [['the old words', OLD], ['the place words', NEW]]) {
    it(`shows in the preview what the MP4 and the XML show, every quarter second (${name})`, () => {
      const { out } = seen(parseScript(text));
      expect(out.length).toBeGreaterThan(80);
      // A video's moment may differ by float rounding (4.22 against 4.23 s), never more than a hundredth.
      const near = (x: (number | null)[], y: (number | null)[]) => x.length === y.length && x.every((v, i) => (v === null ? y[i] === null : y[i] !== null && Math.abs(v - y[i]!) <= 0.011));
      for (const { at, preview, video } of out) {
        expect({ at, ...video, times: [] }).toEqual({ at, ...preview, times: [] });
        expect(near(video.times, preview.times), `${at} s: ${video.times} against ${preview.times}`).toBe(true);
      }
      // The features are really on screen somewhere: a collage with a place by hand, two clips on top at once, a cut.
      expect(out.some((x) => x.preview.boxes && x.preview.paths.includes('assets/moon.jpg'))).toBe(true);
      expect(out.some((x) => x.preview.onTop.length >= 2)).toBe(true);
      expect(out.some((x) => x.preview.onTop.some((o) => o.path === 'assets/map.mp4'))).toBe(true);
    });
  }

  it('lays out and exports the place words exactly as the old words', () => {
    const before = seen(parseScript(OLD)), after = seen(parseScript(NEW));
    expect(after.laid.blocks).toEqual(before.laid.blocks);
    expect(after.p.video).toEqual(before.p.video);
    expect(after.p.insets).toEqual(before.p.insets);
    expect(after.xml).toBe(before.xml);
    expect(after.out).toEqual(before.out);
    // Fit its turn fills to the next clip in its place, across the row (route.mp4); ` stops` ends at the row's end.
    const script = parseScript(NEW), laid = layout(script, rowLength({}, 160, clip), clip);
    const on = insetsOf(laid.blocks, new Map(rows(script).map((r) => [r.id, r])), clip, laid.total);
    const map = on.find((c) => c.path === 'assets/map.mp4')!, route = on.find((c) => c.path === 'assets/route.mp4')!, long = on.find((c) => c.path === 'assets/long.mp4')!;
    expect(map.start + map.seconds).toBeCloseTo(route.start);
    const row5 = laid.blocks.find((b) => b.kind === 'row' && b.id === 'r0005')!;
    expect(long.start + long.seconds).toBeCloseTo(row5.start + row5.seconds);
  });
});
