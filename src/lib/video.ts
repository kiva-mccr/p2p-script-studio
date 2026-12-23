// The storyboard timeline as a video (SB-3, board 70): the plan EX-19 makes for Resolve and Premiere (lib/editxml.ts),
// drawn frame by frame on a canvas with the takes underneath, and encoded in the browser (WebCodecs, packed by
// mediabunny). MP4 (H.264) where the computer can make it, else WebM. `frame` draws one moment for the preview,
// with the same code as the file.

import { readFile } from './read';

import type { Fps, Plan } from './editxml';
import { OWN, frameRate, readFps, readSide, type Own } from './framing';
import { assetFile } from './folder';
import { card, collage, fit, free, type Drawable } from './editmedia';
import { cleaned, decoder, readTake } from './voiceexport';
import { subdir } from './dirs';
import { speedOf, type ClipEdit } from './clipedit';
import { stretch } from './stretch';
import type { Shape } from './timeline';
import { textAt, type TextNow, type Tone, type VideoText } from './videotext';
import { partsText, type Part } from './caption';
import { plainTex } from './plaintex';
import { texPictures, type TexPicture } from './texpicture';
import { sensed } from './sense';
import { wav } from './wav';
import { Reel, itemAt, ready, type Frame, type Inset, type Ready, type Trouble } from './reel';

export { between, itemAt } from './reel';

type VideoSize = '720' | '1080';
// The video's settings: its size (its shape comes from the script, unless a size of your own is set, #217) and frame
// rate (30 unless chosen), the word being said lit in the subtitles (EX-30), rows with no take, videos' own sound.
// Whether the subtitles and on-screen text show isn't kept here: it starts as the timeline's View (lib/videotext.ts).
// `find` (#227): placeholders' cards list what their row still has to find or film.
export type VideoHow = { size: VideoSize | 'custom'; fps: Fps | 'custom'; lit: boolean; skip: boolean; sound: boolean; find: boolean } & Own;
export const VIDEO: VideoHow = { size: '1080', fps: '30', lit: false, skip: false, sound: false, find: true, ...OWN };
const RATE = 48000;
const AUDIO_BITS = 128_000;

export function frameSize(size: VideoSize, shape: Shape): { width: number; height: number } {
  const long = size === '720' ? 1280 : 1920;
  const short = size === '720' ? 720 : 1080;
  return shape === 'upright' ? { width: short, height: long } : { width: long, height: short };
}
// The video's frame: 720p or 1080p in the script's shape, or your own size, made even (H.264 needs even sides); null
// while a Custom box holds something that isn't a size.
export function videoFrame(how: VideoHow, shape: Shape): { width: number; height: number } | null {
  if (how.size !== 'custom') return frameSize(how.size, shape);
  const width = readSide(how.ownWidth);
  const height = readSide(how.ownHeight);
  return width && height ? { width: width - (width % 2), height: height - (height % 2) } : null;
}
// Frames a second, exactly (29.97 is 30000/1001), or null while the Custom box isn't a rate.
export function videoFps(how: VideoHow): number | null {
  const fps = how.fps === 'custom' ? readFps(how.ownFps) : Number(how.fps);
  return fps === null ? null : frameRate(fps).exact;
}
// Bits a second for the picture: stills and slow cuts need little. Your own size gets 1080p's, by its pixels.
export function videoBits(how: VideoHow, frame: { width: number; height: number }): number {
  if (how.size !== 'custom') return how.size === '720' ? 1_200_000 : 2_500_000;
  return Math.max(300_000, Math.round((2_500_000 * frame.width * frame.height) / (1920 * 1080) / 1000) * 1000);
}
export const megabytes = (seconds: number, bits: number) => Math.max(1, Math.round((seconds * (bits + AUDIO_BITS)) / 8 / 1e6));


// Text wrapped to `room` pixels, at most `most` lines (the last cut with …).
export function wrap(text: string, room: number, measure: (s: string) => number, most = 3): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const line = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && measure(line) <= room) lines[lines.length - 1] = line;
    else lines.push(word);
  }
  if (lines.length > most) return [...lines.slice(0, most - 1), `${lines[most - 1]}…`];
  return lines;
}

// Draws one frame: the clip's picture fitted on black (a card on grey), then the text (EX-30).
// `shots`: a collage's videos' frames now, in its pictures' places.
// `pics`: the title's equations drawn (`titlePictures`), the rest as plain text.
// `insets` (AS-22, AS-25): the inset clips of the moment, bottom to top, each drawn in its box over the picture, under the text.
function paint(g: CanvasRenderingContext2D, width: number, height: number, look: Ready | null, shot: CanvasImageSource | null, text: TextNow | null, pics: Pics, shots?: (CanvasImageSource | null)[], insets: Inset[] = []) {
  g.fillStyle = look?.kind === 'card' ? '#e9e9e9' : '#000000';
  g.fillRect(0, 0, width, height);
  if (look?.kind === 'card') card(g, look.text, width, height, look.find);
  else if (look?.kind === 'pics') {
    const pics = shots ? look.pics.map((pic, i) => (shots[i] as Drawable | null) ?? pic) : look.pics;
    if (look.collage) collage(g, pics, width, height, look.boxes);
    else if (pics[0]) fit(g, pics[0], 0, 0, width, height);
  }
  else if (shot) fit(g, shot as Drawable, 0, 0, width, height);
  for (const inset of insets) drawInset(g, width, height, inset);
  if (text?.title.length) drawTitle(g, text.title, pics, width, height);
  if (text?.lines.length) drawSub(g, text.lines, width, height);
}

// AS-22: an inset clip in its box (lib/collage.ts `insetBox`): black behind it, the picture fitted inside, a thin white
// edge, as the timeline's preview draws it. A file that can't be read is its grey card with its name.
function drawInset(g: CanvasRenderingContext2D, width: number, height: number, { look, shot, box }: Inset) {
  if (!look) return;
  const [x, y, w, h] = [box.x * width, box.y * height, box.w * width, box.h * height].map(Math.round);
  const clear = look.kind !== 'card' && !!look.clear; // DR-3b: a see-through clip lies over the picture, no box, no edge
  g.fillStyle = look.kind === 'card' ? '#e9e9e9' : '#000000';
  if (!clear) g.fillRect(x, y, w, h);
  const pic = look.kind === 'pics' ? look.pics[0] : look.kind === 'video' ? (shot as Drawable | null) : null;
  if (pic) fit(g, pic, x, y, w, h);
  else if (look.kind === 'card') {
    g.save();
    g.translate(x, y);
    card(g, look.text, w, h);
    g.restore();
  }
  if (clear) return;
  [g.lineWidth, g.strokeStyle] = [Math.max(2, Math.round(Math.min(width, height) / 270)), '#ffffff'];
  g.strokeRect(x, y, w, h);
}

const TONES: Record<Tone, string> = { said: '#ffffff', lit: '#ffd166', later: '#9a9a9a' }; // as the timeline's preview

type Pics = Map<string, TexPicture>;
const titleSize = (width: number, height: number) => Math.round(Math.min(width, height) / 26);

// The titles' equations as pictures at the title's size (EQ-2), made before the first frame so drawing stays quick;
// one that can't be drawn isn't in the map, and shows as plain text (lib/plaintex.ts).
function titlePictures(text: VideoText | null, width: number, height: number): Promise<Pics> {
  const texs = text?.titles.flatMap((x) => x.parts.flatMap((p) => ('tex' in p ? [p.tex] : []))) ?? [];
  return texs.length ? texPictures(texs, titleSize(width, height)).catch(() => new Map()) : Promise.resolve(new Map());
}

// A title's pieces: its words and equations, `space` when a space comes before it. Lines break only at a space.
type Piece = { text: string; pic: TexPicture | null; space: boolean };
function pieces(parts: Part[], pics: Pics): Piece[] {
  const out: Piece[] = [];
  let space = false;
  for (const p of parts) {
    if ('tex' in p) {
      out.push({ text: plainTex(p.tex), pic: pics.get(p.tex) ?? null, space });
      space = false;
      continue;
    }
    for (const bit of p.text.split(/(\s+)/)) {
      if (/^\s/.test(bit)) space = true;
      else if (bit) out.push({ text: bit, pic: null, space }), (space = false);
    }
  }
  if (out[0]) out[0].space = false;
  return out;
}

// The on-screen text at the top, dark on a light band, at most two lines (as the preview's title, SB-26); its
// equations drawn as Review draws them (EQ-2), a band as tall as its tallest one. Too long: the second line ends in …
function drawTitle(g: CanvasRenderingContext2D, parts: Part[], pics: Pics, width: number, height: number) {
  const short = Math.min(width, height);
  const size = titleSize(width, height);
  g.font = `600 ${size}px Inter, system-ui, sans-serif`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const room = width * 0.8;
  const space = g.measureText(' ').width;
  // A picture wider than the room, or taller than three lines (a matrix), is drawn smaller; a piece's height counts
  // only for pictures.
  const box = (p: Piece) => {
    if (!p.pic) return { w: g.measureText(p.text).width, h: 0 };
    const k = Math.min(1, room / p.pic.width, (size * 3) / p.pic.height);
    return { w: p.pic.width * k, h: p.pic.height * k };
  };
  const all = pieces(parts, pics);
  if (!all.some((p) => p.pic)) return drawLines(g, wrap(partsText(parts), room, (s) => g.measureText(s).width, 2), size, short, width);
  const lines: Piece[][] = [];
  const widthOf = (line: Piece[]) => line.reduce((sum, p, i) => sum + (i && p.space ? space : 0) + box(p).w, 0);
  // Words joined with no space (an equation and its comma) stay on one line.
  const words: Piece[][] = [];
  for (const p of all) (p.space || !words.length ? words.push([p]) : words[words.length - 1].push(p));
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && widthOf([...last, ...word]) <= room) last.push(...word);
    else lines.push([...word]);
  }
  if (lines.length > 2) lines.splice(2, Infinity), lines[1].push({ text: '…', pic: null, space: false });
  const top = Math.round(short * 0.06);
  let y = top;
  for (const line of lines) {
    const step = Math.max(size * 1.35, ...line.map((p) => box(p).h + size * 0.2));
    const w = widthOf(line) + size;
    g.fillStyle = 'rgba(255, 255, 255, 0.92)';
    g.fillRect(width / 2 - w / 2, y, w, step);
    let x = width / 2 - w / 2 + size / 2;
    line.forEach((p, i) => {
      if (i && p.space) x += space;
      const b = box(p);
      if (p.pic) g.drawImage(p.pic.pic, x, y + step / 2 - b.h / 2, b.w, b.h);
      else (g.fillStyle = '#111111'), g.fillText(p.text, x, y + step / 2);
      x += b.w;
    });
    y += step;
  }
}

// Plain lines of the title (no equation drawn), centred, as before EQ-2.
function drawLines(g: CanvasRenderingContext2D, lines: string[], size: number, short: number, width: number) {
  g.textAlign = 'center';
  const step = size * 1.35;
  const top = Math.round(short * 0.06);
  lines.forEach((line, i) => {
    const y = top + i * step + step / 2;
    const w = g.measureText(line).width + size;
    g.fillStyle = 'rgba(255, 255, 255, 0.92)';
    g.fillRect(width / 2 - w / 2, y - step / 2, w, step);
    g.fillStyle = '#111111';
    g.fillText(line, width / 2, y);
  });
}

// The subtitle at the foot, white on a dark band, like a video player's; each word in its tone. Its lines are already
// broken (lib/subtitles.ts `toLines`); a line too wide for the frame (upright) makes the text smaller.
function drawSub(g: CanvasRenderingContext2D, lines: { word: string; tone: Tone }[][], width: number, height: number) {
  const short = Math.min(width, height);
  const room = width * 0.88;
  let size = Math.round(short / 22);
  g.font = `500 ${size}px Inter, system-ui, sans-serif`;
  const texts = lines.map((line) => line.map((w) => w.word).join(' '));
  const widest = Math.max(...texts.map((t) => g.measureText(t).width));
  if (widest > room) size = Math.floor((size * room) / widest);
  g.font = `500 ${size}px Inter, system-ui, sans-serif`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  const space = g.measureText(' ').width;
  const step = size * 1.35;
  const bottom = height - Math.round(short * 0.07);
  lines.forEach((line, i) => {
    const y = bottom - (lines.length - 1 - i) * step - step / 2;
    const w = g.measureText(texts[i]).width;
    g.fillStyle = 'rgba(0, 0, 0, 0.72)';
    g.fillRect(width / 2 - w / 2 - size / 2, y - step / 2, w + size, step);
    let x = width / 2 - w / 2;
    for (const word of line) {
      g.fillStyle = TONES[word.tone];
      g.fillText(word.word, x, y);
      x += g.measureText(word.word).width + space;
    }
  });
}

// One moment for the preview, drawn as the video draws it (a video clip shows its first frame).
// A call that ends after a newer one for the same canvas draws nothing (two clips clicked quickly).
const latest = new WeakMap<HTMLCanvasElement, number>();
export async function frame(dir: FileSystemDirectoryHandle, p: Plan, t: number, canvas: HTMLCanvasElement, text: VideoText | null): Promise<void> {
  const call = (latest.get(canvas) ?? 0) + 1;
  latest.set(canvas, call);
  const items = p.video[0] ?? [];
  const i = itemAt(items, t);
  const look = i >= 0 ? await ready(dir, p.media.get(items[i].name)!, items[i], false, { missing: new Set(), stills: new Set() }) : null;
  const overs: Inset[] = [];
  for (const track of p.insets ?? []) {
    const j = itemAt(track, t);
    const over = j >= 0 ? await ready(dir, p.media.get(track[j].name)!, track[j], false, { missing: new Set(), stills: new Set() }) : null;
    if (over) overs.push({ look: over, shot: null, box: track[j].box! });
  }
  const pics = await titlePictures(text, canvas.width, canvas.height);
  const g = canvas.getContext('2d')!;
  if (latest.get(canvas) === call) paint(g, canvas.width, canvas.height, look, null, text && textAt(text, t), pics, undefined, overs);
  for (const l of [look, ...overs.map((o) => o.look)]) if (l?.kind === 'pics') l.pics.forEach((pic) => pic && free(pic));
}

// AS-21: a repeating clip's sound, round and round from `from` (a sample) for `seconds`, as its picture goes.
function again(once: Float32Array, from: number, seconds: number): Float32Array {
  const out = new Float32Array(once.length ? Math.round(seconds * RATE) : 0);
  for (let i = 0; i < out.length; i++) out[i] = once[(from + i) % once.length];
  return out;
}

// The voice-over (and, if asked, the videos' own sound, quieter) on one mono track as long as the video.
async function mix(dir: FileSystemDirectoryHandle, p: Plan, sound: boolean): Promise<Float32Array<ArrayBuffer>> {
  const out = new Float32Array(Math.ceil(p.total * RATE));
  const decode = decoder(RATE);
  const put = (samples: Float32Array, start: number, seconds: number, gain: number) => {
    const at = Math.round(start * RATE);
    const n = Math.min(samples.length, Math.round(seconds * RATE), out.length - at);
    for (let i = 0; i < n; i++) out[at + i] += samples[i] * gain;
  };
  let voice: FileSystemDirectoryHandle | null = null;
  for (const item of p.audio) {
    const source = p.media.get(item.name);
    if (source?.kind !== 'take') continue;
    try {
      voice ??= await subdir(dir, 'voice');
      const file = await readFile(voice, `row-${source.id}.webm`);
      put(cleaned(await decode(await file.arrayBuffer()), await readTake(voice, source.id), RATE), item.start, item.seconds, 1);
    } catch {
      // A take that can't be read is silent: its row still plays for its time.
    }
  }
  if (sound) {
    for (const item of p.video[0] ?? []) {
      const source = p.media.get(item.name);
      if (source?.kind !== 'copy' || !source.video) continue;
      try {
        const file = await assetFile(dir, source.path);
        if (!file || item.edit?.muted) continue;
        const once = edited(await decode(await file.arrayBuffer()), item.edit), from = Math.round((item.into?.[0] ?? 0) * RATE);
        put(item.edit?.repeats ? again(once, from, item.seconds) : once.subarray(from), item.start, item.seconds, 0.5);
      } catch {
        // No sound in it, or one the browser can't read.
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.max(-1, Math.min(1, out[i]));
  return out;
}

// A video's own sound as its edit says (AS-5): the cut, then the speed at its pitch (lib/stretch.ts); backwards, none.
function edited(samples: Float32Array, edit: ClipEdit | undefined): Float32Array {
  if (!edit) return samples;
  if (edit.reversed) return new Float32Array(0);
  const raw = samples.length / RATE;
  const cut = samples.subarray(Math.round(Math.min(edit.from ?? 0, raw) * RATE), Math.round(Math.min(edit.to ?? raw, raw) * RATE));
  const speed = speedOf(edit, raw);
  return speed === 1 ? cut : stretch([cut], RATE, speed)[0];
}

type Codecs = { mp4: boolean; video: 'avc' | 'vp9' | 'vp8'; audio: 'aac' | 'opus' };
// `hardware`: the encoder is asked to use the graphics card (PB-6); without it the browser chooses.
export type Try = Codecs & { hardware: boolean };
type Kind = Try & { format: () => import('mediabunny').OutputFormat };

// The order formats are tried in: MP4 (H.264, with AAC or Opus) first, else WebM (VP9 or VP8, Opus), each first on
// the graphics card, then as the browser chooses (PB-6: a card that says yes can still fail, and some have none).
export function tries(): Try[] {
  const codecs: Codecs[] = [
    { mp4: true, video: 'avc', audio: 'aac' },
    { mp4: true, video: 'avc', audio: 'opus' },
    { mp4: false, video: 'vp9', audio: 'opus' },
    { mp4: false, video: 'vp8', audio: 'opus' },
  ];
  return codecs.flatMap((c) => [{ ...c, hardware: true }, { ...c, hardware: false }]);
}

// The encoder's options for `kind`: the graphics card asked for, or nothing said (the browser's own choice).
const accel = (kind: Try) => (kind.hardware ? { hardwareAcceleration: 'prefer-hardware' as const } : {});

// The format this computer can make, in the order of `tries`. A browser can say yes to an encoder and then fail on
// the first frame (real Chrome's AAC, a hardware H.264), so each is tried on a few black frames and a tenth of a
// second of silence before the video is made with it.
async function pickFormat(width: number, height: number, bitrate: number, fps: number): Promise<Kind | null> {
  const m = await import('mediabunny');
  const mp4 = () => new m.Mp4OutputFormat({ fastStart: 'in-memory' });
  const webm = () => new m.WebMOutputFormat();
  for (const t of tries()) {
    const kind: Kind = { ...t, format: t.mp4 ? mp4 : webm };
    if (!(await m.canEncodeVideo(kind.video, { width, height, bitrate, ...accel(kind) }))) continue;
    if (!(await m.canEncodeAudio(kind.audio, { numberOfChannels: 1, sampleRate: RATE, bitrate: AUDIO_BITS }))) continue;
    if (await encodes(m, kind, width, height, bitrate, fps)) return kind;
  }
  return null;
}

// Whether `kind` really makes a file here: three black frames and a little silence, thrown away.
async function encodes(m: typeof import('mediabunny'), kind: Kind, width: number, height: number, bitrate: number, fps: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d', { alpha: false })!.fillRect(0, 0, width, height);
  const output = new m.Output({ format: kind.format(), target: new m.BufferTarget() });
  const picture = new m.CanvasSource(canvas, { codec: kind.video, bitrate, keyFrameInterval: 2, ...accel(kind) });
  const sound = new m.AudioBufferSource({ codec: kind.audio, bitrate: AUDIO_BITS });
  output.addVideoTrack(picture, { frameRate: fps });
  output.addAudioTrack(sound);
  try {
    await output.start();
    for (let f = 0; f < 3; f++) await picture.add(f / fps, 1 / fps);
    await sound.add(new AudioBuffer({ length: RATE / 10, numberOfChannels: 1, sampleRate: RATE }));
    await output.finalize();
    return true;
  } catch {
    await output.cancel().catch(() => {});
    return false;
  }
}

// PB-10: the frames are made one after another in promises that are mostly done already, so nothing else ran until
// the video was finished (Kiva's export: 305 frozen frames of about 200 ms, 60 of its 85 s). Every 16 ms the page gets
// a turn to draw and answer clicks. Gives the time it came back.
const BREATH = 16;
const breathe = (): Promise<number> =>
  new Promise((resolve) => {
    const port = new MessageChannel(); // a task, not a microtask; setTimeout would wait at least 4 ms
    port.port1.onmessage = () => (port.port1.close(), resolve(performance.now()));
    port.port2.postMessage(null);
  });

// Play in the preview (EX-36, Kiva's pick 2026-12-19: drawn live as it plays, rather than a quick copy first): the
// file's own frames (lib/reel.ts) drawn on `canvas` at its size, following `clock` (the file's sound, `liveSound`,
// playing in the one player). A frame it is late for is stepped through but not drawn, so a heavy shot skips rather
// than slows. `onTime` gets each moment drawn; it draws until `stop`.
export type Live = { stop: () => void };
export function playLive(dir: FileSystemDirectoryHandle, p: Plan, how: VideoHow, text: VideoText | null, canvas: HTMLCanvasElement, from: number,
  clock: () => number, onTime: (t: number) => void): Live {
  const fps = videoFps(how) ?? 30;
  const size = { width: canvas.width, height: canvas.height };
  const g = canvas.getContext('2d', { alpha: false })!;
  const fresh = () => new Reel(dir, p, { missing: new Set(), stills: new Set() }, fps, size);
  let reel = fresh();
  let over = false;
  void (async () => {
    const pics = await titlePictures(text, size.width, size.height);
    const last = Math.max(0, Math.round(p.total * fps) - 1);
    let f = Math.round(from * fps) - 1;
    while (!over && f < last) {
      const due = Math.min(last, Math.max(f + 1, Math.floor(clock() * fps)));
      // Far behind (a heavy cut, the tab hidden): start the reel again at the clock, rather than decode every frame missed.
      if (due - f > LATE * fps) {
        reel.close();
        reel = fresh();
        f = due - 1;
      }
      while (!over && f < due) {
        const frame = await reel.step(++f / fps);
        if (f === due && !over) draw(g, size, frame, text, f / fps, pics);
      }
      if (!over) onTime(f / fps);
      // Ahead of the sound (a light shot draws fast): wait for the clock to reach the next frame.
      while (!over && Math.floor(clock() * fps) <= f && f < last) await new Promise(requestAnimationFrame);
    }
  })().catch(() => {}); // a clip that fails mid-way leaves the last frame drawn; the sound plays on
  return { stop: () => ((over = true), reel.close()) };
}
const LATE = 1; // seconds behind the sound before Play starts its reel again at the sound's time

// The file's sound (the voice-over, and videos' own if asked) as a WAV, for Play to play in the one player.
export async function liveSound(dir: FileSystemDirectoryHandle, p: Plan, how: VideoHow): Promise<Blob> {
  return new Blob([wav(await mix(dir, p, how.sound), RATE)], { type: 'audio/wav' });
}

// Paints what the reel gives for moment `t`.
function draw(g: CanvasRenderingContext2D, size: { width: number; height: number }, f: Frame, text: VideoText | null, t: number, pics: Pics) {
  paint(g, size.width, size.height, f.look, f.shot, text && textAt(text, t), pics, f.shots, f.insets);
}

// `stills`: videos the browser couldn't decode (a phone's HEVC, say), shown as their first frame.
export type Made = { video: Blob; mp4: boolean; missing: string[]; stills: string[] };

// Makes the video. `progress` gets 0 to 1; `stopped` is asked between frames and ends it with null.
async function makeVideoNow(dir: FileSystemDirectoryHandle, p: Plan, how: VideoHow, shape: Shape, text: VideoText | null,
  progress: (done: number) => void, stopped: () => boolean): Promise<Made | null> {
  const m = await import('mediabunny');
  const size = videoFrame(how, shape);
  const fps = videoFps(how);
  if (!size || !fps) throw new Error('The frame size or rate is not one the video can be made at.');
  const { width, height } = size;
  const bitrate = videoBits(how, size);
  const kind = await pickFormat(width, height, bitrate, fps);
  if (!kind) throw new Error("This browser can't make a video (no WebCodecs encoder for MP4 or WebM).");
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d', { alpha: false })!;
  const output = new m.Output({ format: kind.format(), target: new m.BufferTarget() });
  const picture = new m.CanvasSource(canvas, { codec: kind.video, bitrate, keyFrameInterval: 2, ...accel(kind) });
  const sound = new m.AudioBufferSource({ codec: kind.audio, bitrate: AUDIO_BITS });
  output.addVideoTrack(picture, { frameRate: fps });
  output.addAudioTrack(sound);
  const trouble: Trouble = { missing: new Set(), stills: new Set() };
  const samples = await mix(dir, p, how.sound);
  const reel = new Reel(dir, p, trouble, fps, { width, height });
  const pics = await titlePictures(text, width, height);
  await output.start();
  const frames = Math.max(1, Math.round(p.total * fps));
  let sent = 0; // seconds of sound given to the encoder, kept about a second ahead of the picture
  let breath = performance.now();
  try {
    for (let f = 0; f < frames; f++) {
      if (stopped()) {
        reel.close();
        await output.cancel();
        return null;
      }
      const t = f / fps;
      draw(g, { width, height }, await reel.step(t), text, t, pics);
      await picture.add(t, 1 / fps);
      while (sent < Math.min(p.total, t + 1)) {
        const from = Math.round(sent * RATE);
        const to = Math.min(samples.length, from + RATE);
        if (to <= from) break;
        const buffer = new AudioBuffer({ length: to - from, numberOfChannels: 1, sampleRate: RATE });
        buffer.copyToChannel(samples.subarray(from, to), 0);
        await sound.add(buffer);
        sent = to / RATE;
      }
      if (f % 15 === 0) progress(f / frames);
      if (performance.now() - breath > BREATH) breath = await breathe();
    }
    reel.close();
    await output.finalize();
  } catch (e) {
    reel.close();
    if (output.state !== 'canceled' && output.state !== 'finalized') await output.cancel().catch(() => {});
    throw e;
  }
  progress(1);
  const buffer = (output.target as InstanceType<typeof m.BufferTarget>).buffer!;
  return { video: new Blob([buffer], { type: kind.mp4 ? 'video/mp4' : 'video/webm' }), mp4: kind.mp4, missing: [...trouble.missing], stills: [...trouble.stills] };
}
export const makeVideo = sensed('build: video', makeVideoNow, (_, p) => ({ seconds: Math.round(p.total) }));
