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
import { changeChoices, insetsOf, layout } from '../../src/lib/timeline';
import { isVideo } from '../../src/lib/filekinds';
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

// SW-1 (stitches step 1): clips on top whose ends hold on to words, row edges and other clips. The preview and the
// export plan agree on where each is and on the moment of each video (a fitted one slowed or sped up to fill its time).
const STITCHED = `# Stitched

## 1 <!-- id: s0001 -->
Dialogue:
Water rises from the sea as vapour and cools into clouds high above the hills.

Files:
- assets/sky.jpg
- assets/sun.mp4 (timeline)
- assets/arrow.png (timeline)

Timeline: place on top: assets/sun.mp4 from 1 s from "rises" to "clouds" fits, place on top left small: assets/arrow.png from 2 s from end of assets/sun.mp4 to row s0002 start

## 2 <!-- id: s0002 -->
Dialogue:
The clouds drift inland on the wind and fall again as rain.

Files:
- assets/rain.jpg
- assets/drops.mp4 (edit: 0:01 to 0:04) (timeline)
- assets/late.png (timeline)

Timeline: place on top at 50% 50% size 30%: assets/drops.mp4 from 1 s for 2 s from "drift" to "rain", place on top right: assets/late.png from "fall" to row end
`;

describe('stitched clips on top (SW-1)', () => {
  const script = parseScript(STITCHED), laid = layout(script, rowLength({}, 160, clip), clip);
  const byId = new Map(rows(script).map((r) => [r.id, r]));
  const on = insetsOf(laid.blocks, byId, clip, laid.total);
  const get = (p: string) => on.find((c) => c.path === `assets/${p}`)!;
  const said = (id: string, word: string) => {
    const b = laid.blocks.find((x) => x.kind === 'row' && x.id === id)! as Extract<(typeof laid.blocks)[number], { kind: 'row' }>;
    return b.start + b.said!.find((w) => w.word.replace(/\W/g, '') === word)!.start;
  };

  it('reads and writes the stitches beside today’s numbers', () => {
    expect(rewrite(STITCHED)).toBe(STITCHED);
    expect(get('sun.mp4').stitch).toEqual({ from: { kind: 'word', word: 'rises' }, to: { kind: 'word', word: 'clouds' }, fits: true });
  });

  it('times each clip by its stitches: words, another clip’s end, a row’s edge', () => {
    const sun = get('sun.mp4'), arrow = get('arrow.png'), drops = get('drops.mp4'), late = get('late.png');
    expect(sun.start).toBeCloseTo(said('s0001', 'rises'));
    expect(sun.start + sun.seconds).toBeCloseTo(said('s0001', 'clouds'));
    expect(sun.held!.pace).toBeCloseTo(12 / sun.seconds);
    expect(arrow.start).toBeCloseTo(sun.start + sun.seconds);
    expect(arrow.start + arrow.seconds).toBeCloseTo(laid.blocks[1].start);
    // Keeping its speed (no `fits`), the 3 s cut is held on its last frame to "rain".
    expect(drops.start + drops.seconds).toBeCloseTo(said('s0002', 'rain'));
    expect(drops.held).toMatchObject({ pace: 1 });
    expect(drops.held!.hold).toBeGreaterThan(0);
    expect(late.start + late.seconds).toBeCloseTo(laid.total);
  });

  it('shows in the preview what the MP4 and the XML show, every quarter second, each video at the same moment', () => {
    const p = plan(script, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
    let fitted = 0;
    for (let at = 0.1; at < laid.total - 0.1; at += 0.25) {
      const preview = insetsAt(on, byId, at).map((n) => ({ path: n.clip.path, at: r2(sourceTime(n.edit, 12, n.at)) }));
      const video = p.insets.flatMap((track) => {
        const i = itemAt(track, at), s = i >= 0 ? p.media.get(track[i].name) : undefined;
        return s && 'path' in s ? [{ path: s.path, at: r2(sourceTime(track[i].edit ?? null, 12, (track[i].into?.[0] ?? 0) + at - track[i].start)) }] : [];
      });
      expect(video.map((v) => v.path).sort(), `${r2(at)} s`).toEqual(preview.map((v) => v.path).sort());
      for (const v of video) expect(Math.abs(v.at - preview.find((x) => x.path === v.path)!.at), `${r2(at)} s ${v.path}`).toBeLessThanOrEqual(0.011);
      if (preview.some((x) => x.path === 'assets/sun.mp4')) fitted++;
    }
    expect(fitted).toBeGreaterThan(4);
  });

  it('flags a clip a stitch carries past the script’s end, and lets go of a stitch that lost its word', () => {
    const past = parseScript(STITCHED.replace('from 2 s from end of assets/sun.mp4 to row s0002 start', 'from end of assets/sun.mp4 to row s0002 end').replace('from "drift" to "rain"', 'from "snow" to "rain"').replace('from "fall" to row end', 'for 5 s from "rain"'));
    const l = layout(past, rowLength({}, 160, clip), clip), all = insetsOf(l.blocks, new Map(rows(past).map((r) => [r.id, r])), clip, l.total);
    const drops = all.find((c) => c.path === 'assets/drops.mp4')!;
    expect(drops.held!.lost).toEqual(['start']);
    expect(drops.start).toBeCloseTo(l.blocks[1].start + 1); // where `from 1 s` puts it
    const arrow = all.find((c) => c.path === 'assets/arrow.png')!;
    expect(arrow.beyond ?? 0).toBe(0);
    expect(arrow.start + arrow.seconds).toBeCloseTo(l.total);
    const late = all.find((c) => c.path === 'assets/late.png')!;
    expect(late.beyond).toBeGreaterThan(4);
    expect(late.start + late.seconds).toBeCloseTo(l.total);
  });
});

describe('stitches leave everything else as it was (SW-1 review)', () => {
  const one = (timeline: string, file = '- assets/walk to row end.mp4 (timeline)') => parseScript(`# One\n\n## 1 <!-- id: o0001 -->\nDialogue:\nA short line of words.\n\nFiles:\n- assets/sky.jpg\n${file}\n\nTimeline: ${timeline}\n`);
  const on = (script: Script) => { const l = layout(script, rowLength({}, 160, clip), clip); return insetsOf(l.blocks, new Map(rows(script).map((r) => [r.id, r])), clip, l.total); };
  it('keeps a path with spaces whole, and writes it quoted', () => {
    const script = one('inset assets/walk to row end.mp4 from 1 s');
    expect(on(script).map((c) => [c.path, c.stitch])).toEqual([['assets/walk to row end.mp4', undefined]]);
    expect(rewrite(`Timeline: inset assets/walk to row end.mp4 from 1 s\n`)).toBe(`Timeline: inset assets/walk to row end.mp4 from 1 s\n`);
    expect(changeChoices(rows(script)[0], () => {})).toBe('place on top: assets/walk to row end.mp4 from 1 s');
    // One that would read as a stitch is quoted when written, and reads back whole.
    const odd = one('inset "assets/walk to row end and back.mp4"', '- assets/walk to row end and back.mp4 (timeline)');
    const line = changeChoices(rows(odd)[0], () => {});
    expect(line).toBe('place on top: "assets/walk to row end and back.mp4"');
    expect(on(one(line, '- assets/walk to row end and back.mp4 (timeline)')).map((c) => [c.path, c.stitch])).toEqual([['assets/walk to row end and back.mp4', undefined]]);
  });
  it('still leaves out a clip fitted to its turn that starts after the script ends', () => {
    expect(on(one('inset assets/late.mp4 from 30 s', '- assets/late.mp4 (edit: fit turn) (timeline)'))).toEqual([]);
  });
});
