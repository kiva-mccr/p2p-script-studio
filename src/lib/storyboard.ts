// The storyboard (BD-1, Kiva's picks 2026-12-16): one frame for every cut, in time order, read from the same plan the
// video, the Resolve / Premiere XML and the timeline's preview share (lib/editxml.ts `plan`, held to the preview by
// tests/unit/onscreen.test.ts), so the storyboard can't disagree with the video. Only works the frames out; the page
// is screens/Storyboard.svelte.

import { EDIT, plan, type Item, type Source } from './editxml';
import { numberedById, saidInTime } from './exported';
import type { ClipEdit } from './clipedit';
import { collageBoxes, placeCells, type Box } from './collage';
import type { Row, Script } from './script';
import { onScreenShown, partsText } from './caption';
import { readChoices, secs, shapeOf, type Lane, type TimeBlock, type Words } from './timeline';
import { clock } from './time';

// A picture in a frame: a still, or a video at `at` seconds into its edited clip (lib/clipedit.ts `sourceTime`;
// Infinity for its last frame).
export type Pic = { path: string; video: boolean; at: number; edit: ClipEdit | null };
export type StoryFrame = {
  n: number; start: number; seconds: number;
  where: 'row' | 'hold' | 'wait' | 'placeholder';
  row: number; // the row it belongs to (a hold's or placeholder's, the row before), 0 for none
  word: string; // the word it cuts on, '' when it starts with its row or cuts at a time
  section: string; // the section's name on the first frame of a section, else ''
  card: string; // a grey card's words (a placeholder, a row with no pictures), else ''
  find: string[]; // on a card: what its row still has to find or film (#227)
  pics: Pic[]; // the picture (one), or a collage's (one per place)
  boxes: Box[]; // a collage's places in the frame
  places: string[]; // a collage's places' names ("Right half")
  changed: number[]; // the collage's places that switched at this cut, when not all of them did
  change: string; // the switch in words: "Right half switches: a.png → b.png. Left half stays."
  runsOn: boolean; // a video running on from the row before
  onTop: { pic: Pic; box: Box }[]; // clips on top (insets) showing as it starts
  words: string; // the dialogue said during it
  screen: string; // the row's On screen
  file: string; // its file(s) and length: "leaf.jpg · 1.6 s"
};

const NEAR = 1 / 50; // cuts closer than a frame are one, as the plan's (lib/editxml.ts `stretches`)
const VIDEO = /\.(mp4|webm|mov|m4v)$/i;
const base = (path: string) => path.split('/').at(-1) || path;
const at = <T extends { start: number; seconds: number }>(list: T[], t: number) => list.findLast((x) => x.start <= t + NEAR / 2 && t < x.start + x.seconds - NEAR / 2);

// `toFind`: what a row still has to find (lib/assets.ts `stillToFind`), for its card, as the video's cards say it.
// `laid` is the timeline's layout (lib/timeline.ts `layout`); `length` each row's length and heard words
// (lib/voice.svelte.ts `rowLength`); `clip` a video's own length (lib/cliplength.svelte.ts `clipSeconds`).
export function storyFrames(script: Script, laid: { blocks: TimeBlock[]; lanes: Lane[]; total: number },
  length: (row: Row) => { seconds: number; words?: Words | null }, clip: (path: string) => number | undefined = () => undefined,
  toFind?: (row: Row) => string[]): StoryFrame[] {
  const p = plan(script, laid, { ...EDIT, markers: false, captions: false }, toFind, clip);
  const byId = numberedById(script);
  const upright = shapeOf(script.front) === 'upright';
  const main = p.video[0] ?? [];
  const firstOf = new Map(laid.lanes.filter((l) => l.first).map((l) => [l.first, l.title]));
  // Each row's words with their times (heard in its take, else estimated), as Subtitles and the video's text have them.
  const wordsOf = new Map(saidInTime(script, laid.blocks, length).map((s) => [s.row.id, s.words]));

  // Every cut: each clip's start on any track, and each row, hold and placeholder's start.
  const times = [...main, ...p.insets.flat()].map((i) => i.start).concat(laid.blocks.map((b) => b.start)).filter((t) => t < p.total - NEAR).sort((a, b) => a - b);
  const cuts: number[] = [];
  for (const t of times) if (!cuts.length || t - cuts.at(-1)! >= NEAR) cuts.push(t);

  const frames: StoryFrame[] = [];
  let before: { item: Item; block: TimeBlock } | null = null;
  cuts.forEach((t, k) => {
    const end = cuts[k + 1] ?? p.total;
    const block = at(laid.blocks, t);
    const item = at(main, t);
    if (!block || !item) return;
    const source = p.media.get(item.name)!;
    const into = (i: number) => (item.into?.[i] ?? 0) + (t - item.start);
    const rowId = block.kind === 'row' ? block.id : block.after;
    const { row, n } = byId.get(rowId) ?? { row: undefined, n: 0 };
    const frame: StoryFrame = {
      n: 0, start: t, seconds: end - t, where: block.kind === 'row' ? 'row' : block.kind === 'hold' ? (block.clip ? 'wait' : 'hold') : 'placeholder',
      row: n, word: '', section: '', card: '', find: [], pics: [], boxes: [], places: [], changed: [], change: '', runsOn: false, onTop: [],
      words: '', screen: '', file: '',
    };
    if (block.kind === 'row' && Math.abs(t - block.start) < NEAR) frame.section = firstOf.get(block.id) ?? '';
    if (block.kind === 'row' && row) {
      const said = wordsOf.get(row.id) ?? [];
      const from = t - block.start, to = end - block.start;
      frame.words = said.filter((w) => w.start >= from - NEAR / 2 && w.start < to - NEAR / 2).map((w) => w.word).join(' ');
      if (from > NEAR) frame.word = said.find((w) => Math.abs(w.start - from) < NEAR)?.word ?? '';
      frame.screen = partsText(onScreenShown(row.onScreen)); // an equation as readable characters, as the video's text
    } else if (block.kind === 'placeholder') frame.screen = block.label.trim();
    fill(frame, source, item, into, row, block);
    // A video started in an earlier block plays on into this one (SB-20).
    frame.runsOn = frame.pics.length === 1 && frame.pics[0].video && item.start < block.start - NEAR / 2 && block.kind !== 'hold';
    // A collage where only some places switch: which, in words with the places' names.
    const was = before && p.media.get(before.item.name);
    if (source.kind === 'collage' && was?.kind === 'collage' && before!.block === block && was.paths.length === source.paths.length) {
      const changed = source.paths.map((path, i) => (path !== was.paths[i] ? i : -1)).filter((i) => i >= 0);
      if (changed.length && changed.length < source.paths.length) {
        frame.changed = changed;
        const name = (i: number) => frame.places[i] ?? `Place ${i + 1}`;
        const stays = source.paths.map((_, i) => i).filter((i) => !changed.includes(i)).map(name);
        frame.change = `${changed.map((i) => `${name(i)} switches: ${base(was.paths[i])} → ${base(source.paths[i])}`).join('; ')}. ${stays.join(' and ')} ${stays.length > 1 ? 'stay' : 'stays'}.`;
      }
    }
    for (const track of p.insets) {
      const top = at(track, t);
      const s = top && p.media.get(top.name);
      if (!top || !s?.kind || !('path' in s)) continue;
      const video = s.kind === 'copy' ? s.video : s.kind === 'last';
      frame.onTop.push({ pic: { path: s.path, video, at: s.kind === 'last' ? Infinity : (top.into?.[0] ?? 0) + (t - top.start), edit: top.edit ?? ('edit' in s ? s.edit ?? null : null) }, box: top.box! });
    }
    frame.file = fileLine(frame);
    frames.push(frame);
    before = { item, block };
  });
  frames.forEach((f, i) => (f.n = i + 1));
  return frames;

  // The frame's picture(s) or card, from what the plan puts on V1.
  function fill(frame: StoryFrame, source: Source, item: Item, into: (i: number) => number, row: Row | undefined, block: TimeBlock) {
    if (source.kind === 'card') (frame.card = source.text), (frame.find = source.find ?? []);
    else if (source.kind === 'collage') {
      frame.pics = source.paths.map((path, i) => ({ path, video: VIDEO.test(path), at: into(i), edit: item.clips?.[i] ?? source.edits?.[i] ?? null }));
      frame.boxes = source.boxes ?? collageBoxes(source.paths.length, upright);
      if (block.kind === 'row' && row) {
        const c = readChoices(row.timeline);
        frame.places = placeCells(source.paths.length, c.layout, block.places.map((pl) => c.boxes?.[pl[0]?.path]), upright).map((cell) => cell.name);
      }
    } else if (source.kind === 'last') frame.pics = [{ path: source.path, video: true, at: Infinity, edit: source.edit ?? null }];
    else if (source.kind === 'copy') frame.pics = [{ path: source.path, video: source.video, at: into(0), edit: item.edit ?? null }];
    else if (source.kind === 'png') frame.pics = [{ path: source.path, video: false, at: 0, edit: source.edit ?? null }];
  }
}

// "leaf.jpg · 1.6 s", "push-in.mp4 runs on · 2.3 s", "Hold · 2 s", a collage's places numbered, or only the switched one.
function fileLine(f: StoryFrame): string {
  const long = secs(f.seconds);
  if (f.card) return `${f.where === 'placeholder' ? 'Placeholder' : f.find.length ? 'Still to find' : 'No picture'} · ${long}`;
  if (f.where === 'hold') return `Hold on ${base(f.pics[0]?.path ?? '')} · ${long}`;
  if (f.pics.length > 1) {
    const shown = f.changed.length ? f.changed : f.pics.map((_, i) => i);
    return `${shown.map((i) => `${i + 1} ${base(f.pics[i].path)}`).join(' · ')} · ${long}`;
  }
  return `${base(f.pics[0]?.path ?? '')}${f.runsOn ? ' runs on' : f.where === 'wait' ? ' plays on' : ''} · ${long}`;
}

// A frame's line under its picture without its length ("leaf.jpg runs on"), and its length alone ("1.6 s"), for the
// File names and Length ticks (Kiva's pick 2026-12-17: names off at first).
export function frameLength(f: StoryFrame): string {
  return secs(f.seconds);
}
export function frameNames(f: StoryFrame): string {
  return f.file.slice(0, -(` · ${frameLength(f)}`).length);
}

// "0:01.6": a frame's time, to a tenth of a second when it isn't on one.
export function frameTime(seconds: number): string {
  const tenths = Math.round(seconds * 10) % 10;
  return tenths ? `${clock(Math.floor(seconds))}.${tenths}` : clock(Math.round(seconds));
}

// Where a frame is: "Row 1", "Row 1 · on “running”", "Hold", "Placeholder", "Row 2 · clip plays on".
export function frameWhere(f: StoryFrame): string {
  if (f.where === 'hold') return 'Hold';
  if (f.where === 'placeholder') return 'Placeholder';
  if (f.where === 'wait') return `Row ${f.row} · clip plays on`;
  const word = frameWord(f);
  return `Row ${f.row}${word ? ` · on “${word}”` : ''}`;
}
// The script's word a frame cuts on, as frameWhere names it ('' for none): the screen hides it under Cover.
export function frameWord(f: StoryFrame): string {
  return ['hold', 'placeholder', 'wait'].includes(f.where) ? '' : (f.word ?? '').replace(/[^\p{L}\p{N}'’-]+/gu, '');
}
