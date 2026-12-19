// The storyboard timeline (SB-1) for DaVinci Resolve and Adobe Premiere Pro (EX-19, board 68): what goes on which
// track (`plan`), written as Final Cut Pro 7 XML (`toXml`), which both import, and the dialogue as captions
// (`toSrt`). Only reads the script and the timeline's layout; the media files themselves are made by lib/editmedia.ts.

import { editOf, shown } from './shown';

import { isSplat, isVideo } from './filekinds';
import { numberedById } from './exported';
import type { Row, Script } from './script';
import { corners, editedLength, inSlot, MIN_LOOP, speedOf, type ClipEdit } from './clipedit';
import { readLayers } from './layers';
import { topEdit } from './stitched';
import { insetsOf, placeKey, placeOrder, turnOf, type Lane, type Shot, type TimeBlock } from './timeline';
import { collageBoxes, insetBox, type Box } from './collage';
import { OWN, frameRate, readFps, readSide, type Own } from './framing';
import { escapeHtml } from './escape';
import { stamp } from './time';

type FrameSize = '1920x1080' | '3840x2160' | '1080x1920';
export type Fps = '24' | '25' | '29.97' | '30';
// The export's settings: frame size and rate (or "custom", your own, #217), collages as one picture or one track per
// picture, markers, captions.
export type EditHow = { size: FrameSize | 'custom'; fps: Fps | 'custom'; stacked: boolean; markers: boolean; captions: boolean } & Own;
export const EDIT: EditHow = { size: '1920x1080', fps: '30', stacked: false, markers: true, captions: true, ...OWN };
export const SIZES: { id: FrameSize; name: string }[] = [
  { id: '1920x1080', name: '1920 × 1080 (HD)' },
  { id: '3840x2160', name: '3840 × 2160 (4K)' },
  { id: '1080x1920', name: '1080 × 1920 (upright)' },
];
export const RATES: Fps[] = ['24', '25', '29.97', '30'];

// The frame's size and rate as chosen, or null while a Custom box holds something that isn't one.
export function editFrame(how: EditHow): { width: number; height: number } | null {
  if (how.size !== 'custom') {
    const [width, height] = how.size.split('x').map(Number);
    return { width, height };
  }
  const width = readSide(how.ownWidth);
  const height = readSide(how.ownHeight);
  return width && height ? { width, height } : null;
}
export const editFps = (how: EditHow): number | null => (how.fps === 'custom' ? readFps(how.ownFps) : Number(how.fps));

// Where a file in the zip's media folder comes from.
export type Source =
  | { kind: 'copy'; path: string; video: boolean } // a picture or video from the script's folder, as it is
  | { kind: 'png'; path: string; edit?: ClipEdit } // an .svg, drawn as a PNG (neither app opens .svg); or a picture
  // turned or cropped (AS-6), drawn so, in the frame
  | { kind: 'card'; text: string; find?: string[] } // a grey card with words: a placeholder, or a row with no pictures;
  // `find`: what that row still has to find or film (#227), under the words
  | { kind: 'collage'; paths: string[]; edits?: (ClipEdit | null)[]; boxes?: Box[] } // a collage's pictures as one picture (side by
  // side, or a 2×2 grid for four); `edits`: its pictures' turns and crops (AS-6), when any has one
  | { kind: 'last'; path: string; edit?: ClipEdit } // a video's last frame (as edited, AS-5), for a hold after it
  | { kind: 'take'; id: string }; // a row's voice-over take, as WAV

export type Item = { name: string; start: number; seconds: number; edit?: ClipEdit; box?: Box; into?: number[]; clips?: (ClipEdit | null)[]; round?: boolean }; // one clip on a track: a media file's name, in seconds; a video's edit (AS-5);
// box: a collage's picture on its own track, scaled and moved to its place in the frame (lib/collage.ts);
// into: a video's seconds already played when the item starts (its own turn began earlier: a collage's stretch, AS-12,
// or a row whose start an earlier row's clip covered, SB-20), each, for a collage's pictures; clips: a one-picture
// collage's videos' edits (AS-5, AS-20), each, as the timeline's preview plays them (lib/onscreen.ts `editsOf`)
type Marker = { start: number; name: string; comment: string };
type Caption = { start: number; seconds: number; text: string };
type Link = { row: number; label: string; target: string };
type Section = { start: number; seconds: number; title: string; row: number }; // a named section's span, for the preview
export type Plan = {
  total: number;
  video: Item[][]; // V1 first
  audio: Item[]; // A1: the takes
  markers: Marker[];
  sections: Section[]; // the named sections the markers carry: only for the preview's Sections row, not in the XML
  captions: Caption[];
  media: Map<string, Source>; // by file name in the media folder
  links: Link[]; // files given as links: not in the zip, named in their row's marker
  insets: Item[][]; // AS-22, AS-25: the inset tracks (one for each place in use, bottom to top), each clip with its `box`; also the top tracks of `video`, for the XML
};

const SVG = /\.svg$/i;
const base = (path: string) => path.split('/').at(-1) || path;
const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim();
// A flattened crop (AS-5) has no plain counterpart in the XML: the clip is cropped to the corners' box, and a marker
// gives the corners for the editor's corner pin.
const flatNote = (e: ClipEdit) =>
  `Flattened in the script: straighten with a corner pin. Corners (top left, top right, bottom right, bottom left, % of the frame): ${corners(e.crop!).map(([x, y]) => `${Math.round(x * 1000) / 10}% ${Math.round(y * 1000) / 10}%`).join(', ')}`;

// AS-12: a collage's row cut where any place's picture changes: each stretch with the picture on screen in every
// place and how far into its turn it is (`into`). Seconds are from the row's start; `from` (SB-20) is where a video
// running on from the row before stops covering it: the pictures show from there, at the moment the timeline's
// preview shows them (each from its turn's start, as if it had played under the clip).
const CLOSE = 1 / 50; // under a frame at any rate the exports offer
export function stretches(places: Shot[][], from: number, seconds: number): { start: number; seconds: number; paths: string[]; into: number[] }[] {
  // Cuts closer than a frame are one (two places' equal shares can differ in the last digit, or a word fall just by
  // another's cut): never a stretch too short to show, or an empty clip in the XML.
  const cuts = [from];
  for (const t of places.flat().map((s) => s.start).sort((a, b) => a - b)) if (t - cuts.at(-1)! >= CLOSE && seconds - t >= CLOSE) cuts.push(t);
  cuts.push(seconds);
  return cuts.slice(0, -1).map((start, k) => {
    const now = places.map((turns) => turns.findLast((s) => s.start < start + CLOSE) ?? turns[0]);
    return { start, seconds: cuts[k + 1] - start, paths: now.map((s) => s.path), into: now.map((s) => Math.max(0, start - s.start)) };
  });
}

// What goes where. `laid` is the timeline's `layout` of the script (the same timings as under the script). With
// `toFind` (the video, #227), a placeholder's card and a row's with no pictures list what that row still has to find.
// `clip` (AS-22): a video's own length, for an inset clip that lasts its length (lib/cliplength.svelte.ts).
export function plan(script: Script, laid: { blocks: TimeBlock[]; lanes: Lane[]; total: number }, how: EditHow, toFind?: (row: Row) => string[],
  clip: (path: string) => number | undefined = () => undefined): Plan {
  const byId = numberedById(script);
  const number = (id: string) => byId.get(id)?.n ?? 0;
  const firstOf = new Map(laid.lanes.filter((l) => l.first).map((l) => [l.first, l.title]));
  const media = new Map<string, Source>();
  const keys = new Map<string, string>();
  const video: Item[][] = [[]];
  const audio: Item[] = [];
  const markers: Marker[] = [];
  const captions: Caption[] = [];
  const links: Link[] = [];

  // A file in the media folder for `source`: the same source is one file, and two files never share a name.
  function file(name: string, source: Source): string {
    const key = JSON.stringify(source);
    const known = keys.get(key);
    if (known) return known;
    let unique = name;
    for (let n = 2; media.has(unique); n++) unique = name.replace(/(\.[^.]+)?$/, `-${n}$1`);
    media.set(unique, source);
    keys.set(key, unique);
    return unique;
  }
  // A picture turned or cropped (AS-6) goes in drawn so, as "name-edited.png": both apps then show it as the script does.
  const picture = (path: string, isVideo: boolean, edit?: ClipEdit | null): string =>
    !isVideo && (isSplat(path) || (edit && (edit.turn || edit.crop))) ? file(base(path).replace(/(\.[^.]+)?$/, '-edited.png'), { kind: 'png', path, edit: edit ?? undefined })
      : SVG.test(path) ? file(base(path).replace(SVG, '.png'), { kind: 'png', path }) : file(base(path), { kind: 'copy', path, video: isVideo });
  // A video's edit, fitted to its turn (AS-20) as the timeline's preview has it (lib/onscreen.ts `editsOf`); a splat's
  // camera move's too (GS-3), played on from where it was (`goesOn`) as a video is.
  const moves = (row: Row, path: string) => isSplat(path) && !!editOf(row, path)?.end;
  const goesOn = (row: Row, path: string) => isVideo(path) || moves(row, path);
  const clipEdit = (row: Row, b: TimeBlock, path: string) => (goesOn(row, path) ? inSlot(editOf(row, path), turnOf(b, path)) : null);
  // A picture's own turn and crop (AS-6); a video's edit is the clip's (`item.edit`).
  const pictureEdit = (row: Row, path: string) => (isVideo(path) ? null : editOf(row, path));
  const cardOf = (text: string, row: Row | undefined): Source => {
    const find = row && toFind ? toFind(row) : [];
    return find.length ? { kind: 'card', text, find } : { kind: 'card', text };
  };
  const put = (track: number, item: Item) => {
    while (video.length <= track) video.push([]);
    video[track].push(item);
    return { track, item };
  };

  let last: { track: number; item: Item }[] = []; // what is on screen as the previous block ends
  for (const b of laid.blocks) {
    if (b.kind === 'row') {
      const { row, n } = byId.get(b.id)!;
      // SB-20: an earlier row's video running on covers the start of this one; its pictures start after it.
      const from = b.covered?.seconds ?? 0;
      const start = b.start + from, seconds = b.seconds - from;
      if (seconds <= 0.001) {
        // wholly covered: the running video stays on screen
      } else if (!b.picks.length) {
        last = [put(0, { name: file(`card-row-${n}.png`, cardOf(oneLine(shown(row).seen) || `Row ${n}`, row)), start, seconds })];
      } else if (b.collage && !how.stacked) {
        // AS-12: one picture for each stretch between two turns in any place, its videos played on from where they were.
        const parts = stretches(b.places, from, b.seconds);
        last = parts.map((s, k) => {
          const edits = s.paths.map((path) => pictureEdit(row, path));
          const source: Source = { kind: 'collage', paths: s.paths, ...(edits.some(Boolean) ? { edits } : {}), ...(b.boxes ? { boxes: b.boxes } : {}) };
          const item: Item = { name: file(`row-${n}-collage${parts.length > 1 ? `-${k + 1}` : ''}.png`, source), start: b.start + s.start, seconds: s.seconds };
          if (s.into.some((x, i) => x > 0.001 && isVideo(s.paths[i]))) item.into = s.into; // only a video goes on
          const clips = s.paths.map((path) => clipEdit(row, b, path));
          if (clips.some(Boolean)) item.clips = clips;
          return put(0, item);
        }).slice(-1);
      } else if (b.collage) {
        // AS-12: a track per place, its pictures one after another there.
        const frame = editFrame(how) ?? { width: 1920, height: 1080 };
        const boxes = b.boxes ?? collageBoxes(b.places.length, frame.height > frame.width);
        last = b.places.flatMap((turns, i) => turns.flatMap((s) => {
          const at = Math.max(s.start, from), end = s.start + s.seconds;
          if (end - at <= 0.001) return [];
          const item: Item = { name: picture(s.path, isVideo(s.path), pictureEdit(row, s.path)), start: b.start + at, seconds: end - at, box: boxes[i] };
          const edit = clipEdit(row, b, s.path);
          if (edit) item.edit = edit;
          if (edit?.crop?.kind === 'flat') markers.push({ start: item.start, name: `Row ${n} · flatten ${base(s.path)}`, comment: flatNote(edit) });
          if (goesOn(row, s.path) && at - s.start > 0.001) item.into = [at - s.start];
          return [put(i, item)];
        }).slice(-1));
      } else {
        const shots = b.shots.flatMap((s) => {
          const at = Math.max(s.start, from), end = s.start + s.seconds;
          if (end - at <= 0.001) return [];
          const edit = clipEdit(row, b, s.path);
          const item: Item = { name: picture(s.path, isVideo(s.path), pictureEdit(row, s.path)), start: b.start + at, seconds: end - at };
          if (edit) item.edit = edit;
          // Its start covered by an earlier row's clip (SB-20): it shows from the moment the timeline's preview does.
          if (goesOn(row, s.path) && at - s.start > 0.001) item.into = [at - s.start];
          if (edit?.crop?.kind === 'flat') markers.push({ start: item.start, name: `Row ${n} · flatten ${base(s.path)}`, comment: flatNote(edit) });
          return [put(0, item)];
        });
        last = shots.slice(-1);
      }
      if (b.take) audio.push({ name: file(`take-${n}.wav`, { kind: 'take', id: b.id }), start: b.start, seconds: b.seconds });
      const text = oneLine(shown(row).said);
      if (text && how.captions) captions.push({ start: b.start, seconds: b.seconds, text });
      const linked = shown(row).files.map((f) => f.ref).filter((f) => f.kind === 'link');
      for (const l of linked) links.push({ row: n, label: l.label, target: l.target });
      if (how.markers) {
        const section = firstOf.get(b.id);
        const notIn = linked.map((l) => (l.label === l.target ? l.target : `${l.label} (${l.target})`));
        markers.push({ start: b.start, name: `Row ${n}${section ? ` · ${section}` : ''}`, comment: [text, ...notIn.map((l) => `Not in the zip: ${l}`)].filter(Boolean).join('\n') });
      }
    } else if (b.kind === 'hold' && b.clip) {
      // SB-20: the row waits while its video plays on to its end.
      for (const { item } of last) item.seconds += b.seconds;
    } else if (b.kind === 'hold') {
      // The picture before stays on screen: a still is held longer; a video holds on its last frame. A video running
      // on (SB-20) covers the hold's start, and the holding starts where it ends.
      const start = b.start + (b.covered?.seconds ?? 0), seconds = b.start + b.seconds - start;
      if (seconds <= 0.001) continue;
      if (!last.length) last = [put(0, { name: file('card-hold.png', { kind: 'card', text: 'Hold' }), start, seconds: 0 })];
      last = last.map(({ track, item }) => {
        const source = media.get(item.name)!;
        if (item.start + item.seconds < start - 0.001) return put(track, { ...item, start, seconds, ...(item.edit?.end ? { into: [(item.into?.[0] ?? 0) + start - item.start] } : {}) });
        if (source.kind === 'copy' && source.video) {
          const last: Source = item.edit ? { kind: 'last', path: source.path, edit: item.edit } : { kind: 'last', path: source.path };
          const held: Item = { name: file(base(source.path).replace(/\.[^.]+$/, '-last-frame.png'), last), start, seconds };
          if (item.box) held.box = item.box; // a stacked collage's video holds in its own place
          return put(track, held);
        }
        item.seconds += seconds;
        return { track, item };
      });
    } else {
      const n = number(b.after);
      const start = b.start + (b.covered?.seconds ?? 0), seconds = b.start + b.seconds - start;
      if (seconds > 0.001) last = [put(0, { name: file(`card-placeholder-${n}.png`, cardOf(b.label.trim() || 'Placeholder', byId.get(b.after)?.row)), start, seconds })];
    }
  }
  // AS-22: the inset tracks on top of every other, each clip scaled into its box as a stacked collage's picture is.
  // AS-25: one track for each place in use, bottom to top (`placeOrder`), so clips in different places show together.
  const rowsById = new Map([...byId].map(([id, x]) => [id, x.row]));
  // Two overlapping in one place: the later one is on show (as the preview, lib/onscreen.ts `insetsAt`), and the earlier
  // comes back after it as far in as it has played; so a track is cut at every start and end, each stretch its clip of
  // the moment.
  const clips = insetsOf(laid.blocks, rowsById, clip, laid.total);
  const insets: Item[][] = [];
  for (const key of placeOrder(clips, readLayers(script.front))) {
    const mine = clips.filter((c) => placeKey(c) === key);
    const cuts = [...new Set(mine.flatMap((c) => [c.start, c.start + c.seconds]))].sort((a, b) => a - b);
    const track: Item[] = [];
    let prev: { c: (typeof clips)[number]; item: Item } | null = null;
    cuts.slice(0, -1).forEach((from, k) => {
      const to = cuts[k + 1], c = mine.findLast((x) => x.start <= from + 1e-6 && from < x.start + x.seconds - 1e-6);
      if (!c || to - from <= 0.001) return void (prev = null);
      if (prev?.c === c) return void (prev.item.seconds = to - prev.item.start);
      const row = rowsById.get(c.id)!;
      const item: Item = { name: picture(c.path, c.video, pictureEdit(row, c.path)), start: from, seconds: to - from, box: insetBox(c.corner, c.size, c.box) };
      const edit = goesOn(row, c.path) ? topEdit(row, c) : null;
      if (edit) item.edit = edit;
      if (goesOn(row, c.path) && from - c.start > 0.001) item.into = [from - c.start];
      track.push(item);
      prev = { c, item };
    });
    if (track.length) insets.push(track);
  }
  video.push(...insets);
  const sections = how.markers ? laid.lanes.filter((l) => l.title && l.seconds > 0).map((l) => ({ start: l.start, seconds: l.seconds, title: l.title, row: number(l.first) })) : [];
  return { total: laid.total, video, audio, markers, sections, captions, media, links, insets };
}

// What each media file turned out to be, once made: its size in pixels, and its length for a video or a take.
export type Info = { width?: number; height?: number; seconds?: number };

// AS-21: a repeating video's item cut into its rounds: the first from where it is (`into`, taken round the cut), then
// whole rounds from the cut's start, the last cut short where its turn ends. Each plays once (`repeats` taken off).
// Its ends are on whole frames (`perSecond`), each round meeting the next (`round`: never cut back to the clip's own
// length, which rounds the other way: a frame's black gap, fresh-eyes review); none under a frame.
export function rounds(item: Item, once: number, into: number, perSecond: number): Item[] {
  const out: Item[] = [], edit = { ...item.edit!, repeats: false }, frame = (t: number) => Math.round(t * perSecond) / perSecond;
  const end = frame(item.start + item.seconds);
  let at = into % once, start = frame(item.start);
  while (end - start > 0.5 / perSecond) {
    const next = Math.min(end, frame(start + once - at));
    if (next - start < 0.5 / perSecond) break;
    out.push({ ...item, edit, start, seconds: next - start, into: at ? [at] : undefined, round: true });
    [start, at] = [next, 0];
  }
  return out;
}

// Final Cut Pro 7 XML ("xmeml"), which Resolve (File › Import › Timeline) and Premiere (File › Import) both open.
// Paths are relative to the .xml, in its media folder.
export function toXml(p: Plan, title: string, how: EditHow, info: Record<string, Info> = {}): string {
  const { width, height } = editFrame(how) ?? { width: 1920, height: 1080 };
  const { timebase, ntsc, perSecond } = frameRate(editFps(how) ?? 30);
  const f = (seconds: number) => Math.round(seconds * perSecond);
  const rate = `<rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>`;
  const written = new Set<string>();
  let clipId = 0;
  // The longest any clip uses each file, for a still's length.
  const longest = new Map<string, number>();
  for (const item of [...p.video.flat(), ...p.audio]) longest.set(item.name, Math.max(longest.get(item.name) ?? 0, f(item.start + item.seconds) - f(item.start)));

  const fileXml = (name: string, kind: 'video' | 'audio'): string => {
    const id = `file-${[...p.media.keys()].indexOf(name) + 1}`;
    if (written.has(id)) return `<file id="${id}"/>`;
    written.add(id);
    const about = info[name] ?? {};
    const length = about.seconds ? f(about.seconds) : (longest.get(name) ?? 0);
    const mediaXml = kind === 'audio'
      ? `<media><audio><samplecharacteristics><depth>16</depth><samplerate>48000</samplerate></samplecharacteristics><channelcount>1</channelcount></audio></media>`
      : `<media><video><samplecharacteristics>${rate}${about.width ? `<width>${about.width}</width><height>${about.height}</height>` : ''}</samplecharacteristics></video></media>`;
    return `<file id="${id}"><name>${escapeHtml(name)}</name><pathurl>${escapeHtml(`media/${encodeURI(name)}`)}</pathurl>${rate}<duration>${length}</duration>${mediaXml}</file>`;
  };

  const clipXml = (item: Item, kind: 'video' | 'audio'): string => {
    const source = p.media.get(item.name)!;
    const moving = (source.kind === 'copy' && source.video) || source.kind === 'take';
    const start = f(item.start);
    let end = f(item.start + item.seconds);
    const about = info[item.name] ?? {};
    const edit = kind === 'video' && moving ? item.edit : undefined;
    // A video already partly played when its item starts (`into`: SB-20's covered start, a collage's stretch) has that
    // much less left.
    const into = kind === 'video' && moving ? (item.into?.[0] ?? 0) : 0;
    // AS-21: a clip that repeats is placed again after itself till its turn ends, each a plain cut of the same in and out.
    if (edit?.repeats && about.seconds) {
      const once = editedLength(edit, about.seconds);
      if (once > MIN_LOOP && into + item.seconds > once + 1 / perSecond) return rounds(item, once, into, perSecond).map((x) => clipXml(x, kind)).join('');
    }
    if (moving && about.seconds && !item.round) end = Math.min(end, start + f(Math.max(0, editedLength(edit ?? null, about.seconds) - into))); // a video or take shorter than its turn ends early
    const length = end - start;
    // A video wholly played before its item starts (a covered row's clip shorter than the cover) holds its last frame
    // in the MP4 and the preview; here it is left out, a gap, rather than an empty clip.
    if (into > 0 && length <= 0) return '';
    // AS-5: the cut's start is the clip's in point; at a speed, the clip uses that many more (or fewer) of the file's frames.
    // Played forwards, a clip already `into` its cut starts that far on; backwards (played from its out point down), its
    // out point comes that much before the cut's end.
    const speed = edit ? speedOf(edit, about.seconds) : 1;
    const cutIn = edit ? f(Math.min(edit.from ?? 0, about.seconds ?? Infinity)) : 0;
    const cutOut = edit?.to !== undefined || about.seconds ? f(Math.min(edit?.to ?? Infinity, about.seconds ?? Infinity)) : null;
    const back = !!edit?.reversed && into > 0 && cutOut !== null;
    const inAt = back ? Math.max(cutIn, cutOut! - Math.round(f(into) * speed) - Math.round(length * speed)) : cutIn + (edit?.reversed ? 0 : Math.round(f(into) * speed));
    const outAt = back ? cutOut! - Math.round(f(into) * speed) : inAt + Math.round(length * speed);
    const duration = moving && about.seconds ? f(about.seconds) : (longest.get(item.name) ?? length);
    // A collage's picture or an inset on its own track is fitted into its box, and its centre moved there (Basic
    // Motion). Resolve first fits every picture to the frame ("Scale entire image to fit", its default) and reads Scale
    // and Center against that fitted picture: Scale is a share of it, Center a fraction of its width and height from
    // the frame's middle, down and right positive (seen in real Resolve, 2026-12-17). So a full-frame picture of any
    // size needs none.
    const sized = kind === 'video' && !!about.width && !!about.height;
    const fit = sized ? Math.min(width / about.width!, height / about.height!) : 1;
    const [fw, fh] = sized ? [about.width! * fit, about.height! * fit] : [width, height];
    const [bw, bh] = item.box ? [item.box.w * width, item.box.h * height] : [width, height];
    const scale = Math.min(bw / fw, bh / fh) * 100;
    const center = item.box ? [(item.box.x + item.box.w / 2 - 0.5) * width / fw, (item.box.y + item.box.h / 2 - 0.5) * height / fh] : [0, 0];
    const moved = center.some((c) => Math.abs(c) > 0.0001);
    const motion = Math.abs(scale - 100) > 0.01 || moved
      ? `<filter><effect><name>Basic Motion</name><effectid>basic</effectid><effectcategory>motion</effectcategory><effecttype>motion</effecttype><mediatype>video</mediatype><parameter><parameterid>scale</parameterid><name>Scale</name><valuemin>0</valuemin><valuemax>1000</valuemax><value>${round(scale)}</value></parameter>${moved ? `<parameter><parameterid>center</parameterid><name>Center</name><value><horiz>${round4(center[0])}</horiz><vert>${round4(center[1])}</vert></value></parameter>` : ''}</effect></filter>`
      : '';
    const still = kind === 'video' && !moving ? '<stillframe>TRUE</stillframe>' : '';
    const param = (id: string, value: string, range = '') => `<parameter><parameterid>${id}</parameterid><name>${id}</name>${range}<value>${value}</value></parameter>`;
    const remap = edit && (speed !== 1 || edit.reversed)
      ? `<filter><effect><name>Time Remap</name><effectid>timeremap</effectid><effectcategory>motion</effectcategory><effecttype>motion</effecttype><mediatype>video</mediatype>${param('variablespeed', '0', '<valuemin>0</valuemin><valuemax>1</valuemax>')}${param('speed', String(round(speed * 100)), '<valuemin>-100000</valuemin><valuemax>100000</valuemax>')}${param('reverse', edit.reversed ? 'TRUE' : 'FALSE')}${param('frameblending', 'FALSE')}</effect></filter>`
      : '';
    const box = edit?.crop ? corners(edit.crop) : null;
    const [l, t] = box ? [Math.min(...box.map((p) => p[0])), Math.min(...box.map((p) => p[1]))] : [0, 0];
    const [r, b] = box ? [Math.max(...box.map((p) => p[0])), Math.max(...box.map((p) => p[1]))] : [1, 1];
    const pct = (n: number) => String(round(n * 100));
    const crop = box
      ? `<filter><effect><name>Crop</name><effectid>crop</effectid><effectcategory>motion</effectcategory><effecttype>motion</effecttype><mediatype>video</mediatype>${param('left', pct(l), '<valuemin>0</valuemin><valuemax>100</valuemax>')}${param('right', pct(1 - r), '<valuemin>0</valuemin><valuemax>100</valuemax>')}${param('top', pct(t), '<valuemin>0</valuemin><valuemax>100</valuemax>')}${param('bottom', pct(1 - b), '<valuemin>0</valuemin><valuemax>100</valuemax>')}</effect></filter>`
      : '';
    const track = kind === 'audio' ? '<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>' : '';
    return `<clipitem id="clipitem-${++clipId}"><name>${escapeHtml(item.name)}</name><enabled>TRUE</enabled><duration>${duration}</duration>${rate}<start>${start}</start><end>${end}</end><in>${inAt}</in><out>${outAt}</out>${still}${fileXml(item.name, kind)}${track}${motion}${crop}${remap}</clipitem>`;
  };

  const tracks = p.video.map((items) => `<track>${items.map((i) => clipXml(i, 'video')).join('')}</track>`).join('');
  const markers = p.markers.map((m) => `<marker><name>${escapeHtml(m.name)}</name><comment>${escapeHtml(m.comment)}</comment><in>${f(m.start)}</in><out>-1</out></marker>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="5">
<sequence id="sequence-1">
<name>${escapeHtml(title)}</name>
<duration>${f(p.total)}</duration>
${rate}
<media>
<video><format><samplecharacteristics>${rate}<width>${width}</width><height>${height}</height><pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics></format>${tracks}</video>
<audio><track>${p.audio.map((i) => clipXml(i, 'audio')).join('')}</track></audio>
</media>
${markers}
</sequence>
</xmeml>
`;
}

// "How to open.txt" in the zip: the steps, beside the .xml, for whoever unzips it (seen working in real Resolve,
// 2026-12-17; Premiere's never seen). Windows line ends, so Notepad shows the lines.
export function howToOpen(name: string, captions: boolean): string {
  return [
    `How to open "${name}"`,
    '',
    'Unzip it first, somewhere it can stay (the .xml finds its pictures in the media folder beside it).',
    '',
    'DaVinci Resolve',
    '1. Drag the media folder into the Media Pool.',
    `2. File > Import > Timeline..., pick "${name}.xml". Keep "Use sizing information" ticked.`,
    '3. Any clip shown offline (red): right-click it > Relink Selected Clips..., and pick the media folder.',
    "4. Leave Project Settings > Image Scaling > Input Scaling on \"Scale entire image to fit\" (Resolve's default): the clips on top are sized for it.",
    ...(captions ? [`5. Subtitles: File > Import > Subtitle..., pick "${name}.srt", then drag it from the Media Pool onto the timeline.`] : []),
    '',
    'Adobe Premiere Pro',
    `1. File > Import..., pick "${name}.xml".`,
    '2. If it asks where the media is, point to the media folder once.',
    ...(captions ? [`3. Subtitles: drag "${name}.srt" into the Project panel, then onto the timeline, and press OK to make a caption track.`] : []),
    '',
  ].join('\r\n');
}

// The dialogue as captions, one per row, timed like the timeline.
export function toSrt(captions: Caption[]): string {
  const time = (s: number) => stamp(s, ',');
  return captions.map((c, i) => `${i + 1}\n${time(c.start)} --> ${time(c.start + c.seconds)}\n${c.text}\n`).join('\n');
}

const round = (n: number) => Math.round(n * 100) / 100;
// Center to a ten-thousandth: a hundredth of a tall picture's fitted width is a few pixels off.
const round4 = (n: number) => Math.round(n * 10000) / 10000;
