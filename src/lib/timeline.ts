// The storyboard timeline (SB-1, mock-up 63): a row's `Timeline:` line read and written, and the script laid out as
// blocks in time. The line holds only what differs from the default: a sequence of every image in the row's Files,
// sharing the row's time equally, with nothing after it.

import { diffArrays } from 'diff';

import { isPicture, isSplat, isVideo } from './filekinds';
import { sensed } from './sense';
import { perRow } from './rowmemo';
import { editedLength, inSlot, MIN_LOOP, readEdit, type ClipEdit } from './clipedit';
import { editOf, plain as unmarked, shown, shownFiles } from './shown';
import { frontValue, setFrontValue, type Row, type Script } from './script';
import { placedBoxes, type Box } from './collage';
import { assignCuts, readPlace, topPart, turnsPart, type PlacePart } from './placewords';
import { looksStitched, readWith, writeStitch, type Held, type Stitch, type Top } from './stitch';
import { endHeld, stitchTops } from './stitched';

// The video's shape (SB-3), kept with the script in its front matter: `shape: upright` (9:16), else wide (16:9).
export type Shape = 'wide' | 'upright';
// A length in seconds as the timeline shows it: "2.5 s".
export const secs = (s: number) => `${Math.round(s * 10) / 10} s`;

export const shapeOf = (front: string | null): Shape => (frontValue(front, 'shape') === 'upright' ? 'upright' : 'wide');
// Wide is the default, so it is written as no line at all.
// A front matter left empty is none at all (null).
export function withShape(front: string | null, shape: Shape): string | null {
  if (shape === 'upright') return setFrontValue(front, 'shape', 'upright');
  return (front ?? '').split('\n').filter((l) => !l.startsWith('shape:')).join('\n') || null;
}

export type After = { kind: 'hold'; seconds: number } | { kind: 'placeholder'; seconds: number; label: string };
// SB-20: a video that is the row's last picture and outlasts the row stops at the row's end (the default, never written,
// SB-29), runs on under the next row, or makes the row wait for it (a hold in silence until it ends).
export type Clip = 'runs' | 'waits' | 'stops';
type Choices = {
  collage: boolean; // all the pictures at once, side by side (else one after another)
  layout?: string; // step 3: a collage's ready-made layout (lib/collage.ts `layoutsFor`), as written: `collage big and small`
  boxes?: Record<string, FreeBox>; // step 3: places set by hand, by first picture: `"a.mp4" at 0% 25% size 50%`; kept in a sequence (`layout x` too)
  without: string[]; // image paths left out
  same: string[]; // AS-12: pictures that share the place of the picture before them in a collage, and play after it there
  cuts: string[]; // words in the dialogue where the next picture starts, in order
  at?: number[]; // AS-28: cuts at a time, seconds from the row's start (written among the words: `cuts at "leaf" 2.5 s`); unset when none
  after: After | null; // a hold or placeholder after the row
  clip: Clip; // what a last picture that is a video longer than the row does (SB-20)
  lasts: number | null; // SB-30: the row's length set by hand, over its take, read time or silent length
  insets: Inset[]; // AS-22: clips on the inset track that start in this row
  rest: string[]; // parts the app doesn't understand, kept as typed
};

const SECONDS = '(\\d+(?:\\.\\d+)?) ?s';
const PCT = '(\\d+(?:\\.\\d+)?)%';
const HOLD = new RegExp(`^then hold ${SECONDS}$`, 'i');
const PLACEHOLDER = new RegExp(`^then placeholder ${SECONDS}(?: "([^"]*)")?$`, 'i');
const LASTS = new RegExp(`^lasts ${SECONDS}$`, 'i');

// AS-22 (Kiva, 2026-12-14: "inset essentially another timeline worth of clips"): a clip on the inset track, a small
// box over the main picture. It is kept on the row where it starts: its file is one of the row's Files lines (marked
// for the timeline, its edit there as any clip's), and one `inset` part in the row's Timeline line says when and
// where: `inset assets/a.mp4 from 1.5 s for 6 s top left small`. `from` is seconds after the row's start (0, the
// default, unwritten), `for` how long it shows (null: a video's edited length, a picture `STILL`), and the corner
// and size (bottom right and medium are the defaults, unwritten). It may last past its row, over the rows after it.
export type Corner = 'top left' | 'top right' | 'bottom left' | 'bottom right';
export type InsetSize = 'small' | 'medium' | 'large';
// `over` (Kiva, 2026-12-14): by default an inset waits for a clip running on under its row from the row before
// (SB-20), as the row's own pictures do, and `from` counts from where that clip ends; `over run-on` starts it from the
// row's own start, over the running clip.
// `box` (AS-25, Kiva 2026-12-16: "common patterns but also custom placement"): a place set by hand instead of a
// corner and size, in whole percents of the frame: its top left corner across and down, and its width (its height is
// the same share of the frame's height, so it keeps the frame's shape). Written `at 12% 8% size 30%`.
export type FreeBox = { x: number; y: number; w: number };
// `stops` (unification step 1, Kiva's go 2026-12-16): any place chooses whether it runs on under the next rows. An
// inset runs on by default (as since AS-22); ` stops` cuts it at its row's end, as `clip stops` does a row's clip.
// `stitch` (SW-1, lib/stitch.ts): its ends held on to words, row edges, clips; `from`/`for` stay, used if it is lost.
export type Inset = { path: string; from: number; for: number | null; corner: Corner; size: InsetSize; box?: FreeBox; over?: boolean; stops?: boolean; stitch?: Stitch };
export const CORNERS: Corner[] = ['top left', 'top right', 'bottom left', 'bottom right'];
const INSET = new RegExp(`^inset ("[^"]+"|.+?)(?: from ${SECONDS})?(?: for ${SECONDS})?(?: (top left|top right|bottom left|bottom right))?(?: (small|medium|large))?(?: at ${PCT} ${PCT} size ${PCT})?( over run-on)?( stops)?$`, 'i');
// A box set by hand kept inside the frame: 5% to 100% wide, never off an edge, in whole % (`exact`: mid-drag, unrounded).
export function freeBox(x: number, y: number, w: number, exact = false): FreeBox {
  const r = exact ? (n: number) => n : Math.round;
  const width = Math.min(100, Math.max(5, r(w)));
  const within = (n: number) => Math.min(100 - width, Math.max(0, r(n)));
  return { x: within(x), y: within(y), w: width };
}
// The place an inset plays in, as a word for it: clips with the same place take turns there (the later one shows),
// clips in different places show together (AS-25).
export const placeKey = (i: Pick<Inset, 'corner' | 'size' | 'box'>): string => (i.box ? `at ${i.box.x}% ${i.box.y}% size ${i.box.w}%` : `${i.corner} ${i.size}`);
// Step 3: a collage's place set by hand, by its first picture, always quoted (a bare path could read as a keyword).
const PLACED = new RegExp(`^"([^"]+)" at ${PCT} ${PCT} size ${PCT}$`, 'i');
export function writeInset(i: Inset): string {
  // A path with a comma (common in Windows names) is quoted: the line's parts are split on commas outside quotes.
  const path = /[,"]/.test(i.path) || looksStitched(i.path) ? `"${i.path.replace(/"/g, '”')}"` : i.path;
  return [`inset ${path}`, i.from > 0.001 && `from ${round(i.from)} s`, i.for && `for ${round(i.for)} s`, writeStitch(i.stitch), !i.box && i.corner !== 'bottom right' && i.corner, !i.box && i.size !== 'medium' && i.size, i.box && placeKey(i), i.over && 'over run-on', i.stops && 'stops']
    .filter(Boolean).join(' ');
}

export function readChoices(line: string): Choices {
  const choices: Choices = { collage: false, without: [], same: [], cuts: [], after: null, clip: 'stops', lasts: null, insets: [], rest: [] };
  for (const part of split(line)) {
    let m: RegExpMatchArray | null, p: PlacePart | null, st: ReturnType<typeof readWith>;
    if ((m = part.match(PLACED))) (choices.boxes ??= {})[m[1]] = freeBox(Number(m[2]), Number(m[3]), Number(m[4]));
    else if ((p = readPlace(part))) addPlace(choices, p);
    else if ((m = part.match(/^layout (.+)$/i))) choices.layout = m[1].trim().toLowerCase();
    else if (/^(sequence|collage)$/i.test(part)) choices.collage = part.toLowerCase() === 'collage';
    else if ((m = part.match(/^collage (.+)$/i))) { choices.collage = true; if (!/^by hand$/i.test(m[1].trim())) choices.layout = m[1].trim().toLowerCase(); }
    else if ((m = part.match(/^without (.+)$/i))) choices.without.push(m[1].trim());
    else if ((m = part.match(/^same place (.+)$/i))) choices.same.push(m[1].trim());
    else if ((m = part.match(/^cuts? at ((?:(?:"[^"]+"|\d+(?:\.\d+)? ?s)\s*)+)$/i))) {
      for (const w of m[1].matchAll(/"([^"]+)"|(\d+(?:\.\d+)?) ?s/g)) {
        if (w[1] !== undefined) choices.cuts.push(w[1]);
        else if (Number(w[2]) > 0) (choices.at ??= []).push(Number(w[2]));
      }
    }
    else if ((m = part.match(/^clip (runs|waits|stops)$/i))) choices.clip = m[1].toLowerCase() as Clip;
    else if ((m = part.match(LASTS)) && Number(m[1]) > 0) choices.lasts = Number(m[1]);
    else if (/^inset /i.test(part) && (m = (st = readWith(part, INSET)).m)) choices.insets.push({ ...(st.stitch ? { stitch: st.stitch } : {}), path: m[1].trim().replace(/^"(.*)"$/, '$1'), from: Number(m[2] ?? 0), for: m[3] && Number(m[3]) > 0 ? Number(m[3]) : null,
      corner: (m[4]?.toLowerCase() ?? 'bottom right') as Corner, size: (m[5]?.toLowerCase() ?? 'medium') as InsetSize, ...(m[6] ? { box: freeBox(Number(m[6]), Number(m[7]), Number(m[8])) } : {}), ...(m[9] ? { over: true } : {}), ...(m[10] ? { stops: true } : {}) });
    else if ((m = part.match(HOLD))) choices.after = { kind: 'hold', seconds: Number(m[1]) };
    else if ((m = part.match(PLACEHOLDER))) choices.after = { kind: 'placeholder', seconds: Number(m[1]), label: m[2] ?? '' };
    else choices.rest.push(part);
  }
  return choices;
}

export function writeChoices(c: Choices): string {
  const parts: string[] = [];
  const boxes = Object.entries(c.boxes ?? {});
  if (c.collage) parts.push(`collage${c.layout ? ` ${c.layout}` : boxes.length ? ' by hand' : ''}`);
  else if (c.layout) parts.push(`layout ${c.layout}`);
  for (const path of c.without) parts.push(`without ${path}`);
  for (const path of c.same) parts.push(`same place ${path}`);
  for (const [path, b] of boxes) parts.push(`"${path.replace(/"/g, '”')}" at ${b.x}% ${b.y}% size ${b.w}%`);
  const at = c.at ?? [];
  if (c.cuts.length || at.length) parts.push(`cuts at ${[...c.cuts.map((w) => `"${unquote(w)}"`), ...at.map((t) => `${round(t)} s`)].join(' ')}`);
  if (c.clip !== 'stops') parts.push(`clip ${c.clip}`);
  if (c.lasts) parts.push(`lasts ${round(c.lasts)} s`);
  for (const i of c.insets) parts.push(writeInset(i));
  parts.push(...c.rest);
  if (c.after?.kind === 'hold') parts.push(`then hold ${round(c.after.seconds)} s`);
  if (c.after?.kind === 'placeholder') {
    const label = unquote(c.after.label).trim();
    parts.push(`then placeholder ${round(c.after.seconds)} s${label ? ` "${label}"` : ''}`);
  }
  return parts.join(', ');
}

// Step 6 (AS-30e, lib/placewords.ts): a `place` part read into the choices: a collage's place shares (its pictures after
// the first share it; its box), a sequence fills, and each turn's cut; clips on top are insets.
function addPlace(c: Choices, p: PlacePart) {
  const fit = (b?: FreeBox) => (b ? freeBox(b.x, b.y, b.w) : undefined);
  if (p.kind === 'top') return void c.insets.push(...p.clips.map((x) => ({ ...x, ...(x.box ? { box: fit(x.box) } : {}) })));
  if (p.kind === 'shares') (c.collage = true), c.same.push(...p.clips.slice(1).map((x) => x.path));
  if (p.kind === 'shares' && p.box) (c.boxes ??= {})[p.clips[0].path] = fit(p.box)!;
  for (const t of p.clips) if (typeof t.cut === 'string') c.cuts.push(t.cut); else if (t.cut) (c.at ??= []).push(t.cut);
}
// A row's line with one choice changed, in the `place` words (step 6: only a row that changes gets them). `row.files`
// must be the Files the line goes with: a caller changing both passes the new ones.
export function changeChoices(row: Row, change: (c: Choices) => void): string {
  const c = readChoices(row.timeline);
  change(c);
  return writeRow(row, c);
}
function writeRow(row: Row, c: Choices): string {
  const all = pictureFiles(row).map((f) => f.path), off = new Set([...c.without, ...c.insets.map((i) => i.path)]);
  const shown = all.filter((path) => !off.has(path)), parts: string[] = [];
  const left: Choices = { ...c, insets: [], rest: [], after: null };
  if (c.collage && shown.length) {
    const places = placesOf(all, c.same, shown), turning = cutPlace(places);
    const cuts = turning ? assignCuts(turning.length, c.cuts, c.at ?? []) : null, heads = new Set(places.map((x) => x[0]));
    for (const x of places) parts.push(turnsPart('shares', x, x === turning && cuts ? cuts : [], c.boxes?.[x[0]]));
    const said = new Set(places.flatMap((x) => x.slice(1)));
    Object.assign(left, { collage: false, same: c.same.filter((x) => !said.has(x)), boxes: Object.fromEntries(Object.entries(c.boxes ?? {}).filter(([k]) => !heads.has(k))) });
    if (cuts) Object.assign(left, { cuts: [], at: undefined });
  } else if (!c.collage && shown.length > 1 && (c.cuts.length || c.at?.length)) {
    const cuts = assignCuts(shown.length, c.cuts, c.at ?? []);
    if (cuts) parts.push(turnsPart('fills', shown, cuts)), Object.assign(left, { cuts: [], at: undefined });
  }
  // Clips on top: one part for each run of clips in one place, in the line's order (their `n`), starting later each.
  const runs: Inset[][] = [];
  for (const i of c.insets) { const run = runs.at(-1); if (run && placeKey(run[0]) === placeKey(i) && i.from >= run.at(-1)!.from) run.push(i); else runs.push([i]); }
  const tail = writeChoices({ collage: false, without: [], same: [], cuts: [], after: c.after, clip: 'stops', lasts: null, insets: [], rest: c.rest });
  return [writeChoices(left), ...parts, ...runs.map(topPart), tail].filter(Boolean).join(', ');
}

// The pictures a row can show: its Files paths that are images, videos or splats (GS-1, drawn from their view), in order;
// a path listed twice once, at its first line (KP-90: pictures are named by path, a copy blanked Write, timeline.md).
export function pictureFiles(row: Row): { path: string; timelineOnly: boolean; video: boolean }[] {
  return shown(row)
    .files.filter(({ ref }, i, all) => ref.kind === 'path' && (isPicture(ref.target) || isVideo(ref.target) || isSplat(ref.target)) && all.findIndex((f) => f.ref.kind === 'path' && f.ref.target === ref.target) === i)
    .map(({ ref, timeline }) => ({ path: ref.target, timelineOnly: timeline, video: isVideo(ref.target) }));
}

// A video's length as a row's Files line edits it (AS-5: the cut and the speed), from the file's own length. `slot`:
// its turn's seconds, for a clip fitted to them (AS-20).
export function editedClip(row: Row, path: string, clip: (path: string) => number | undefined, slot?: number): number | undefined {
  const raw = clip(path);
  return raw === undefined ? undefined : editedLength(inSlot(editOf(row, path), slot), raw);
}

// The pictures a row shows on the timeline: its pictures less the ones left out, and less its inset clips (AS-22),
// which play on the inset track instead.
export function picks(row: Row): string[] {
  const c = readChoices(row.timeline);
  const without = new Set([...c.without, ...c.insets.map((i) => i.path)]);
  return pictureFiles(row).map((p) => p.path).filter((p) => !without.has(p));
}

// A row with no take and no dialogue (SB-22, the user's lengths): its On screen words' reading time (`READ_WPM`, at
// least `still` s), a picture `still` s, a video (a sequence's last picture) its own length once known; the longer of
// these. 0 for a row with nothing to show, so it is skipped. `still` is the script's silent row length (SB-30,
// `stillOf`), `STILL` unless set.
const READ_WPM = 200;
export const STILL = 3;
export function placeholderLength(row: Row, clip: (path: string) => number | undefined, still = STILL): number {
  const words = shown(row).seen.split(/\s+/).filter(Boolean).length; // as countWords (no runes here: e2e specs import this file)
  const reading = words ? Math.max(still, (words / READ_WPM) * 60) : 0;
  const pictures = picks(row);
  const last = pictures.at(-1);
  const video = last && isVideo(last) ? editedClip(row, last, clip) ?? 0 : 0;
  return Math.max(reading, pictures.length ? video || still : 0);
}

// SB-30: the script's length for a silent row (no take, no dialogue), its front matter's `silent rows: 4 s`; `STILL`
// (3 s) is the default and is never written.
const SILENT = 'silent rows';
export function stillOf(front: string | null): number {
  const n = Number(frontValue(front, SILENT).replace(/\s*s$/i, ''));
  return n > 0 ? n : STILL;
}
export function withStill(front: string | null, seconds: number): string | null {
  if (seconds > 0 && Math.round(seconds * 10) / 10 !== STILL) return setFrontValue(front, SILENT, `${round(seconds)} s`);
  return (front ?? '').split('\n').filter((l) => !l.startsWith(`${SILENT}:`)).join('\n') || null;
}

// SB-30: a length set by hand, snapped as the timeline's control does: at least `LEAST`, at most `MOST`.
export const LEAST = 0.5;
export const MOST = 600;
export const pace = (seconds: number, step = 0.1): number => Math.min(MOST, Math.max(LEAST, Math.round(Math.round(seconds / step) * step * 10) / 10));

// SB-30: what a length set by hand does to a row with a take or dialogue, for the small warning ('' when nothing).
// `auto`: what the row would last without it (its take, or its read time).
export type Pacing = 'take' | 'read' | 'silent';
export function paceWarning(kind: Pacing, auto: number, lasts: number | null): string {
  if (!lasts || kind === 'silent' || Math.abs(lasts - auto) < 0.05) return '';
  const d = secs(Math.abs(lasts - auto));
  if (kind === 'take') return lasts < auto ? `Cuts the last ${d} of the take` : `${d} of silence after the take`;
  return lasts < auto ? `${d} shorter than the read time` : `${d} longer than the read time`;
}

export type Shot = { path: string; start: number; seconds: number }; // one picture's turn in a sequence, in seconds from the row's start
// SB-20: the start of a block that an earlier row's video still covers as it runs on: for how long (seconds from the
// block's start), which video, and the row it belongs to.
type Covered = { seconds: number; path: string; from: string };
// `places` (AS-12): a collage's places in the frame, each with its pictures' turns (one for the whole row, or a few
// one after another); empty when the row is not a collage. `boxes` (step 3): each place's box (`placedBoxes`), or none.
// `said` (SW-1): when each word is said, heard or estimated, as its cuts on a word have them (for stitches).
export type TimeBlock =
  | { kind: 'row'; id: string; start: number; seconds: number; take: boolean; collage: boolean; shots: Shot[]; places: Shot[][]; picks: string[]; covered?: Covered; boxes?: Box[]; said?: Words }
  | { kind: 'hold' | 'placeholder'; id: string; start: number; seconds: number; label: string; after: string; covered?: Covered; clip?: string };
// A hold with `clip` (id "wait:<row id>") is SB-20's: the row's video playing on to its end, in silence.
export type Lane = { title: string; start: number; seconds: number; first: string }; // a section's span, and its first row

// When each word of a row is said (seconds from the row's start), to place cuts on a word.
export type Words = { word: string; start: number }[];

// Word timings estimated from the dialogue: each word starts as far into the row as it is into the line, by letters
// (a long word takes longer to say). For a row with no take, or one not heard yet (SB-8, `heardWords`).
export function estimateWords(dialogue: string, seconds: number): Words {
  const words = [...unmarked(dialogue).matchAll(/\S+/g)];
  const letters = (w: string) => Math.max(1, plain(w).length);
  const all = words.reduce((n, w) => n + letters(w[0]), 0);
  let before = 0;
  return words.map((w) => {
    const start = all ? (before / all) * seconds : 0;
    before += letters(w[0]);
    return { word: w[0], start };
  });
}

// Word timings heard in the take (SB-8): `heard` is what the speech model heard, each word with when it starts
// (seconds from the recording's start); `from` is where the row's take starts playing (the crop) and `seconds` how
// long it plays. Each dialogue word the model heard takes its time; the words between (misheard, or numbers said
// as words) share the time between them by letters, as `estimateWords`. Null when none of the words were heard.
export function heardWords(dialogue: string, heard: Heard, from: number, seconds: number): Words | null {
  const said = [...unmarked(dialogue).matchAll(/\S+/g)].map((w) => w[0]);
  const n = said.length;
  const at: (number | null)[] = Array(n).fill(null);
  let last = 0;
  matchHeard(said, heard).forEach((j, i) => {
    if (j === null) return;
    last = Math.min(seconds, Math.max(last, heard[j][1] - from)); // never before an earlier word, nor past the end
    at[i] = last;
  });
  if (at.every((t) => t === null)) return null;
  const letters = said.map((w) => Math.max(1, plain(w).length));
  const before = [0];
  for (const l of letters) before.push(before[before.length - 1] + l);
  // Between two heard words (or the start, 0, and the end, `seconds`), by letters.
  let prev = -1;
  for (let i = 0; i <= n; i++) {
    if (i < n && at[i] === null) continue;
    const t0 = prev < 0 ? 0 : at[prev]!, l0 = prev < 0 ? 0 : before[prev];
    const t1 = i < n ? at[i]! : seconds, l1 = before[i];
    for (let k = prev + 1; k < i; k++) at[k] = l1 > l0 ? t0 + ((t1 - t0) * (before[k] - l0)) / (l1 - l0) : t0;
    prev = i;
  }
  return said.map((word, i) => ({ word, start: at[i]! }));
}

// Which heard word each of the dialogue's words is (an index into `heard`), or null for a word the model didn't hear
// (misheard, or a number said as words): the longest run of the same words in the same order. Shared by cuts on a word
// (`heardWords`) and the words lit as they're spoken (AU-14, lib/spoken.ts).
export function matchHeard(said: string[], heard: Heard): (number | null)[] {
  const a = said.map(plain);
  const b = heard.map((h) => plain(h[0]));
  const match: (number | null)[] = Array(a.length).fill(null);
  let [i, j] = [0, 0];
  // jsdiff (SM-2); a word with no letters or digits matches nothing.
  for (const run of diffArrays(a, b, { comparator: (x, y) => !!x && x === y })) {
    if (run.added) j += run.count;
    else if (run.removed) i += run.count;
    else for (let k = 0; k < run.count; k++) match[i++] = j++;
  }
  return match;
}

// What the speech model heard (SB-8): each word, when it starts and (since AU-14) when it ends, in seconds from the
// recording's start. Takes heard before AU-14 have no end.
export type Heard = [string, number, number?][];

// The dialogue's words as said, marks taken out (bold, links, equations' dollars).
export function dialogueWords(dialogue: string): string[] {
  return unmarked(dialogue).split(/\s+/).filter(Boolean);
}

// The whole script in time: rows (take length, or read time without one; a row with neither is left out) and the
// holds and placeholders after them. Matches Play the script (lib/play.svelte.ts plan). `clip` gives a video's
// length when known (lib/cliplength.svelte.ts): a row's last picture that is a video longer than the row runs on
// under what follows (SB-20), or the row waits for it, as its Timeline line says. Unknown, it stops at the row's end.
// A row's part of the layout that only the row decides (its choices, its pictures and when each shows), kept with the
// row (CR-3, lib/rowmemo.ts): typing in one row lays out that row again and only adds the others up.
type Long = { seconds: number; take: boolean; words?: Words | null };
const placed = perRow(
  (row: Row, long: Long, words: (row: Row, seconds: number) => Words | null) => {
    const c = readChoices(row.timeline);
    const shown = long.seconds > 0 ? picks(row) : [];
    const places = rowPlaces(row, c, shown), collage = c.collage && places.length > 1;
    const said = long.seconds > 0 ? long.words ?? words(row, long.seconds) : null;
    return { c, shown, collage, said, cut: long.seconds > 0 ? shots(shown, long.seconds, c, said, places) : [], places: collage ? placeShots(places, long.seconds, c, said) : [] };
  },
  (row, long, words) => [row.timeline, row.files.join('\n'), row.dialogue, long.seconds, long.words, words],
);

// One function, not one made per call: `placed` keeps a row's result only while it is asked with the same one.
const estimated = (row: Row, seconds: number): Words | null => estimateWords(row.dialogue, seconds);

// Each picture's turn in a row of this length, in seconds (its first, in a sequence or a collage's place): what a clip
// fitted to its row plays in (AS-20). Before any run-on, as the layout hands a clip its turn.
export function turnsIn(row: Row, long: Long): Map<string, number> {
  const { collage, cut, places } = placed(row, long, estimated);
  const out = new Map<string, number>();
  for (const s of collage ? places.flat() : cut) if (!out.has(s.path)) out.set(s.path, s.seconds);
  return out;
}

function layoutNow(
  script: Script,
  length: (row: Row) => { seconds: number; take: boolean; words?: Words | null },
  clip: (path: string) => number | undefined = () => undefined,
  words: (row: Row, seconds: number) => Words | null = estimated,
): { blocks: TimeBlock[]; lanes: Lane[]; total: number } {
  const blocks: TimeBlock[] = [];
  const lanes: Lane[] = [];
  let t = 0;
  const upright = shapeOf(script.front) === 'upright';
  let lane: Lane | null = null;
  let running: { end: number; path: string; from: string } | null = null; // a video running on past its row
  const cover = (start: number, seconds: number): Covered | undefined =>
    running && running.end > start + 0.001 ? { seconds: Math.min(seconds, running.end - start), path: running.path, from: running.from } : undefined;
  for (const block of script.blocks) {
    if (block.type === 'section') {
      lane = { title: block.title, start: t, seconds: 0, first: '' };
      lanes.push(lane);
      continue;
    }
    const long = length(block);
    const { seconds, take } = long;
    const { c, shown, collage, cut, places, said } = placed(block, long, words);
    const boxes = collage ? placedBoxes(places.length, c.layout, places.map((p) => c.boxes?.[p[0].path]), upright) : undefined;
    if (seconds > 0) {
      // What is kept with the row is handed out as it is; the last shot is copied below before it is lengthened.
      const row: TimeBlock = { kind: 'row', id: block.id, start: t, seconds, take, collage, shots: cut, places, picks: shown, ...(boxes ? { boxes } : {}), ...(said?.length ? { said } : {}) };
      const covered = cover(t, seconds);
      if (covered) row.covered = covered;
      blocks.push(row);
      if (lane && !lane.first) lane.first = block.id;
      const last = row.shots.at(-1);
      const over = last && !collage && isVideo(last.path) && c.clip !== 'stops' && (covered?.seconds ?? 0) < seconds ? overrun(last, seconds, editedClip(block, last.path, clip, last.seconds)) : 0;
      t += seconds;
      if (over && c.clip === 'waits') {
        blocks.push({ kind: 'hold', id: `wait:${block.id}`, start: t, seconds: over, label: '', after: block.id, clip: last!.path });
        t += over;
      } else if (over) {
        row.shots = [...row.shots.slice(0, -1), { ...last!, seconds: last!.seconds + over }];
        running = { end: t + over, path: last!.path, from: block.id };
      }
    }
    if (c.after && c.after.seconds > 0) {
      const label = c.after.kind === 'placeholder' ? c.after.label : '';
      const after: TimeBlock = { kind: c.after.kind, id: `${c.after.kind}:${block.id}`, start: t, seconds: c.after.seconds, label, after: block.id };
      const covered = cover(t, c.after.seconds);
      if (covered) after.covered = covered;
      blocks.push(after);
      t += c.after.seconds;
    }
    if (lane) lane.seconds = t - lane.start;
  }
  // A video still running at the end plays on to its end, in silence, as if its row waited for it.
  if (running && running.end > t + 0.05) {
    const row = blocks.find((b) => b.kind === 'row' && b.id === running!.from) as Extract<TimeBlock, { kind: 'row' }>;
    const last = row.shots.at(-1)!;
    row.shots = [...row.shots.slice(0, -1), { ...last, seconds: last.seconds - (running.end - t) }];
    blocks.push({ kind: 'hold', id: `wait:${running.from}`, start: t, seconds: running.end - t, label: '', after: running.from, clip: running.path });
    t = running.end;
    if (lane) lane.seconds = t - lane.start;
  }
  return { blocks, lanes: lanes.filter((l) => l.seconds > 0), total: t };
}
export const layout = sensed('layout', layoutNow, (script) => ({ blocks: script.blocks.length }));

// The clip an earlier row's video covers block `b` with, `t` seconds in (SB-20). A block it covers wholly stays covered
// to its very end: the clock stops there (`into` is capped at the block's length) for the frames before the next block
// starts, and those frames once showed the covered row's own picture, a flash before the clip came back (Kiva,
// 2026-12-10, PB-11).
export function coveredAt(b: TimeBlock, t: number): Covered | undefined {
  const c = b.covered;
  return c && (t < c.seconds || c.seconds >= b.seconds - 0.001) ? c : undefined;
}

// How far a row's last picture, a video of `length` seconds, outlasts the row (SB-20); 0 when it doesn't (by more
// than a twentieth of a second) or its length isn't known.
export function overrun(last: Shot, seconds: number, length: number | undefined): number {
  if (!length || !Number.isFinite(length)) return 0;
  const over = last.start + length - seconds;
  return over > 0.05 ? over : 0;
}

// A collage's places (AS-12): each picture has its own, but one named in `same` shares the place of the picture
// before it in Files and plays after it there. The order is the Files order, as everywhere. `shown`: the pictures not
// left out. Places are counted over the shown pictures only (KP-14): a picture named in `same` joins the place of the
// shown picture before it, so the panel's line (which has only the shown ones) and the timeline, preview and exports
// agree. A left-out picture keeps its own mark in `same`, and takes it up again when it is shown.
export function placesOf(paths: string[], same: string[], shown: string[] = paths): string[][] {
  const on = shown === paths ? null : new Set(shown);
  const out: string[][] = [];
  for (const path of paths) {
    if (on && !on.has(path)) continue;
    if (out.length && same.includes(path)) out.at(-1)!.push(path);
    else out.push([path]);
  }
  return out;
}
// A row's places: of all its pictures, less the ones left out (`shown`, its `picks`).
export const rowPlaces = (row: Row, c: Choices, shown: string[]) => placesOf(pictureFiles(row).map((p) => p.path), c.same, shown);

// The place that cuts on a word: the only one holding a few pictures. With two such places the cuts would be
// anyone's, so each shares the row's time equally.
export function cutPlace(places: string[][]): string[] | null {
  const turning = places.filter((p) => p.length > 1);
  return turning.length === 1 ? turning[0] : null;
}

// Each place of a collage with its pictures' turns: one picture stays the whole row; a few share the row's time as a
// sequence does, on the cut words when theirs is the only such place.
export function placeShots(places: string[][], seconds: number, c: Choices, words: Words | null): Shot[][] {
  const cut = cutPlace(places);
  return places.map((p) => turns(p, seconds, p === cut ? c.cuts : [], words, p === cut ? c.at : undefined));
}

// Each picture's turn in a sequence: from a cut word to the next, or equal shares without cuts (or without word
// timings). A collage or a single picture is one turn for the whole row (a collage's own turns are `placeShots`;
// every picture in one place is a sequence, not a collage).
export function shots(paths: string[], seconds: number, c: Choices, words: Words | null, places = placesOf(paths, c.same)): Shot[] {
  if (!paths.length) return [];
  if (c.collage && places.length > 1) return paths.map((path) => ({ path, start: 0, seconds }));
  return turns(paths, seconds, c.cuts, words, c.at);
}
// AS-28 (unification step 2, Kiva 2026-12-14: "sequence via a duration marker as well as words"): cuts at a time join
// the cuts on a word; all of them, in time order, start the pictures after the first. A cut at a time needs no words.
function turns(paths: string[], seconds: number, cuts: string[], words: Words | null, at: number[] = []): Shot[] {
  if (paths.length === 1) return [{ path: paths[0], start: 0, seconds }];
  const starts = [0];
  const times = [...(words && cuts.length ? cutTimes(cuts, words) : []), ...at].sort((a, b) => a - b);
  for (let i = 1; i < paths.length; i++) {
    const at = times[i - 1];
    starts.push(at !== undefined && at > starts[i - 1] && at < seconds ? at : NaN);
  }
  // Pictures with no cut share the time between the cuts around them equally.
  for (let i = 1; i < starts.length; i++) {
    if (!Number.isNaN(starts[i])) continue;
    let j = i;
    while (j < starts.length && Number.isNaN(starts[j])) j++;
    const from = starts[i - 1];
    const to = j < starts.length ? starts[j] : seconds;
    for (let k = i; k < j; k++) starts[k] = from + ((to - from) * (k - i + 1)) / (j - i + 1);
  }
  return paths.map((path, i) => ({ path, start: starts[i], seconds: (i + 1 < starts.length ? starts[i + 1] : seconds) - starts[i] }));
}

// AS-28: which cut drew each line of a row's turns (`starts`: each picture's start, the layout's; line k starts
// picture k, from 1): 'time' for a cut at a time, a number for the word cut of that rank (word cuts are matched in
// order, so the untimed lines take the word cuts in turn), null for an equal share. `words`: how many word cuts there are.
export function cutLines(starts: number[], at: number[], words: number): ('time' | number | null)[] {
  let j = 0;
  return starts.map((t, k) => (k === 0 ? null : at.some((x) => Math.abs(x - t) < 0.001) ? 'time' : j < words ? j++ : null));
}
// AS-28: a row's cuts after line `k` is dragged to `to`: it becomes a cut at a time. A cut at a time there moves; a
// word cut there is taken off; an equal share gains the cut, and the equal shares before it are kept where they are
// as cuts at a time, so the cut lands on that picture, not an earlier one. A cut at a time past the row's end
// (`seconds`: the row got shorter) is dropped.
export function moveCut(c: Pick<Choices, 'cuts' | 'at'>, dialogue: string[], starts: number[], k: number, to: number, seconds = Infinity): { cuts: string[]; at: number[] } {
  const on = cutPositions(dialogue, c.cuts), lines = cutLines(starts, c.at ?? [], on.length), by = lines[k];
  const kept = (c.at ?? []).filter((x) => Math.abs(x - starts[k]) >= 0.001 && x < seconds);
  const shares = by === null ? starts.filter((_, i) => i > 0 && i < k && lines[i] === null) : [];
  const cuts = typeof by === 'number' ? cutWords(dialogue, on.filter((_, i) => i !== by)) : c.cuts;
  return { cuts, at: [...kept, ...shares, to].map((t) => Math.round(t * 10) / 10).sort((a, b) => a - b) };
}

// When each cut word is said: the first time it is heard after the previous cut.
export function cutTimes(cuts: string[], words: Words): number[] {
  return cutPositions(words.map((w) => w.word), cuts).map((i) => words[i].start);
}

// The cut words of a row as positions in its dialogue's words (the n-th word, from 0), so the dialogue can show
// them: each cut is the first match after the previous one. A cut can be a few words ("the leaf"): the first is
// where it falls, the rest tell a repeated word apart (`cutWords`).
export function cutPositions(dialogueWords: string[], cuts: string[]): number[] {
  const said = dialogueWords.map(plain);
  const at: number[] = [];
  let from = 0;
  for (const cut of cuts) {
    const want = cut.split(/\s+/).map(plain).filter(Boolean);
    const i = want.length ? findFrom(said, want, from) : -1;
    if (i < 0) break;
    at.push(i);
    from = i + 1;
  }
  return at;
}

// The cuts to save for these positions: each its word, with as many words after it as it takes for the first match
// after the previous cut to be this one (so a second "the" is saved as "the leaf", not found as the first "the").
export function cutWords(dialogueWords: string[], positions: number[]): string[] {
  const said = dialogueWords.map(plain);
  const out: string[] = [];
  let from = 0;
  for (const at of positions) {
    const i = said.findIndex((w, j) => j >= at && w); // a "word" of only marks ("—") cuts on the next word
    if (i < 0) break;
    const phrase: number[] = [];
    for (let j = i; j < said.length; j++) {
      if (!said[j]) continue;
      phrase.push(j);
      if (findFrom(said, phrase.map((k) => said[k]), from) === i) break;
    }
    out.push(phrase.map((k) => dialogueWords[k].replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).join(' '));
    from = i + 1;
  }
  return out;
}

// The first place from `from` on where the words `want` are said one after another (words of only marks skipped).
function findFrom(said: string[], want: string[], from: number): number {
  for (let i = from; i < said.length; i++) {
    if (said[i] !== want[0]) continue;
    let j = i + 1;
    let k = 1;
    for (; k < want.length; j++) {
      if (j >= said.length) break;
      if (!said[j]) continue;
      if (said[j] !== want[k]) break;
      k++;
    }
    if (k === want.length) return i;
  }
  return -1;
}

export const plain = (word: string): string => word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

// Commas split parts, except inside quotes.
function split(line: string): string[] {
  const parts: string[] = [];
  let part = '';
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    if (ch === ',' && !quoted) {
      parts.push(part.trim());
      part = '';
    } else part += ch;
  }
  parts.push(part.trim());
  return parts.filter(Boolean);
}

const unquote = (text: string) => text.replace(/"/g, '”');
const round = (n: number) => String(Math.round(n * 10) / 10);

// Issue #243: the zoom a timeline opens at. The most of it on screen (the smallest zoom, doubling from 1) that still
// gives a typical row (the median) `readable` pixels for its words and pictures; a few short rows don't zoom it all in.
// No more than the first `most` rows in view (Kiva, 2026-12-10: the 12 rows a long script opens with, AR-10d).
export const ZOOM_MAX = 64;
const OPEN_ROWS = 12;
export function fitZoom(seconds: number[], total: number, width: number, readable = 120, most = OPEN_ROWS): number {
  if (!seconds.length || !total || width <= 0) return 1;
  const sorted = [...seconds].sort((a, b) => a - b);
  const median = sorted[Math.floor((sorted.length - 1) / 2)];
  const first = seconds.length > most ? seconds.slice(0, most).reduce((sum, s) => sum + s, 0) : total;
  let zoom = 1;
  while (zoom < ZOOM_MAX && ((median / total) * width * zoom < readable || total / zoom > first)) zoom *= 2;
  return zoom;
}

// A picture's turn in a laid-out row, in seconds (its first): what a clip fitted to its row plays in (AS-20).
export function turnOf(b: TimeBlock, path: string): number | undefined {
  if (b.kind !== 'row') return undefined;
  return (b.collage ? b.places.flat() : b.shots).find((s) => s.path === path)?.seconds;
}

// A row's clip that is longer than the row, as the timeline draws it (SB-21): a bar from the video's ▶ to where it
// ends, on the video's own tile. `how` is what's drawn: runs on under what follows, the row waits (also a clip still
// running at the script's end), or it stops at the row's end. `from` is the bar's start, `end` its end, `row` the
// row's end, `over` the seconds past it, `under` those drawn over the blocks after it (the faded tail); `choice` is
// the row's own Clip, for the menu's tick.
export type ClipBar = { id: string; path: string; how: Clip; choice: Clip; from: number; row: number; end: number; over: number; under: number };
export function clipBars(blocks: TimeBlock[], timeline: (id: string) => string, clip: (path: string, id: string, slot: number) => number | undefined): ClipBar[] {
  const bars: ClipBar[] = [];
  for (const b of blocks) {
    if (b.kind !== 'row' || b.collage) continue;
    const last = b.shots.at(-1);
    if (!last || !isVideo(last.path)) continue;
    const choice = readChoices(timeline(b.id)).clip;
    const row = b.start + b.seconds;
    const from = b.start + last.start;
    const wait = blocks.find((w) => w.kind === 'hold' && w.clip && w.after === b.id);
    const ranOn = last.start + last.seconds - b.seconds;
    let how: Clip, end: number;
    if (wait) [how, end] = ['waits', wait.start + wait.seconds];
    else if (ranOn > 0.001) [how, end] = ['runs', row + ranOn];
    else if (choice === 'stops' && overrun({ ...last, seconds: 0 }, b.seconds, clip(last.path, b.id, last.seconds))) [how, end] = ['stops', row];
    else continue;
    const over = how === 'stops' ? overrun({ ...last, seconds: 0 }, b.seconds, clip(last.path, b.id, last.seconds)) : wait ? wait.seconds + Math.max(0, ranOn) : ranOn;
    bars.push({ id: b.id, path: last.path, how, choice, from, row, end, over, under: Math.max(0, ranOn) });
  }
  return bars;
}

// A video in a row that ends before its turn does (Kiva, 2026-12-10): Play and the video export hold its last frame
// for the rest of the turn, or (AS-21) play it round again if its edit `repeats` (`once`: a round's seconds). `from` is
// where it starts, `at` where it ends, `end` where its turn ends (both from the script's start), `early` the seconds between. Never in a collage (one tile for all its pictures), never for a length not known, never under
// an earlier row's clip running on (its own picture doesn't show there).
export type ClipEnd = { id: string; path: string; from: number; at: number; end: number; early: number; repeats: boolean; once: number };
export function clipEnds(blocks: TimeBlock[], clip: (path: string, id: string, slot: number) => number | undefined, repeats: (path: string, id: string) => boolean = () => false): ClipEnd[] {
  const ends: ClipEnd[] = [];
  for (const b of blocks) {
    if (b.kind !== 'row' || b.collage) continue;
    for (const s of b.shots) {
      if (!isVideo(s.path)) continue;
      const length = clip(s.path, b.id, s.seconds);
      if (!length || !Number.isFinite(length)) continue;
      const early = s.seconds - length;
      if (early <= 0.05 || s.start + length <= (b.covered?.seconds ?? 0)) continue;
      ends.push({ id: b.id, path: s.path, from: b.start + s.start, at: b.start + s.start + length, end: b.start + s.start + s.seconds, early, repeats: length > MIN_LOOP && repeats(s.path, b.id), once: length });
    }
  }
  return ends;
}

// AS-22: the inset track laid out: each inset clip from its row's start plus its `from`, for its `for` (or a video's
// edited length, a picture `STILL`), ended at the script's end. A row left out (no length) shows none. In start order;
// where two in one place overlap, the later one is on show; clips in different places show together (`insetsAt`,
// lib/onscreen.ts). `n`: its place in its row's line. `past`: how far its own length reaches past its row's end (0:
// it ends inside its row), whether it runs on there or `stops` cuts it at the row's end (unification step 1); `cut`:
// what `stops` took off, so a clip fitted to its slot keeps its pace (the cut drops its end, never speeds it up).
export type InsetClip = Inset & { id: string; n: number; start: number; seconds: number; video: boolean; past: number; cut: number; turnEnd?: number; turnBy?: 'row' | 'next' | 'end'; held?: Held; beyond?: number };
// How long an inset waits after its row starts: the run-on covering the row (unless `over`).
export const waitFor = (b: TimeBlock, i: { over?: boolean }) => (i.over ? 0 : Math.min(b.covered?.seconds ?? 0, b.seconds));
export function insetsOf(blocks: TimeBlock[], byId: Map<string, Row>, clip: (path: string) => number | undefined, total = Infinity): InsetClip[] {
  const out: InsetClip[] = [], tops: Top[] = [], own = new Map<InsetClip, { long: number; end: number }>();
  for (const b of blocks) {
    const row = b.kind === 'row' ? byId.get(b.id) : undefined;
    if (!row) continue;
    readChoices(row.timeline).insets.forEach((i, n) => {
      const start = b.start + waitFor(b, i) + i.from, video = isVideo(i.path);
      const length = video ? editedClip(row, i.path, clip) : undefined, long = i.for ?? length ?? STILL;
      const end = b.start + b.seconds, past = Math.max(0, start + long - end);
      // A clip starting at or after its row's end (a long delay, a run-on covering the row) can't stop there: it runs on.
      const cut = i.stops && start < end - 0.001 ? past : 0;
      const c: InsetClip = { ...i, id: row.id, n, start, seconds: Math.min(long - cut, total - start), video, past, cut, ...(i.for == null && insetEdit(row, i.path)?.fitTurn ? { turnEnd: end } : {}) };
      out.push(c), own.set(c, { long, end }); // an end stitch measures a video by its own length (`for` is where it plays if lost)
      tops.push(!i.stitch ? { key: `${row.id}:${n}`, path: i.path, row: row.id, start, natural: c.seconds, video }
        : { key: `${row.id}:${n}`, path: i.path, row: row.id, start, natural: video && (i.stitch.to || !insetEdit(row, i.path)?.fit) ? length ?? long : long, plain: long, video, stitch: i.stitch, ...(i.stops ? { stops: end } : {}) });
    });
  }
  if (out.some((c) => c.stitch)) stitchTops(out, tops, own, blocks, total);
  const on = out.filter((c) => c.seconds > 0.001).sort((a, b) => a.start - b.start);
  for (const c of on) if (c.turnEnd !== undefined && !endHeld(c)) { // Fit its turn (own `for` wins): to its place's next clip, across rows unless `stops` (Kiva 18:42Z); none: row end
    const next = on.find((x) => x !== c && x.start > c.start + 0.001 && placeKey(x) === placeKey(c))?.start;
    const ends = ([[next ?? Infinity, 'next'], [(c.stops || next === undefined) && c.turnEnd > c.start + 0.001 ? c.turnEnd : Infinity, 'row'], [total, 'end']] as const).reduce((a, b) => (b[0] < a[0] - 1e-6 ? b : a));
    const to = Number.isFinite(ends[0]) ? Math.max(ends[0], c.start + 0.1) : c.start + STILL; // no end known: a still's time
    Object.assign(c, { seconds: to - c.start, past: Math.max(0, to - c.turnEnd), cut: 0, for: null, turnBy: ends[1] });
  }
  return on;
}
// AS-25: the places the script's inset clips play in (`placeKey`), bottom to top: in the order each is first used.
// The preview, the MP4 and Resolve / Premiere all stack them by this, so where two places overlap they agree.
// AS-29b: with `layers` (front first, `readLayers`), the listed places go at the back in that order (the first on top
// of them), the rest in front of them in the order each is first used.
export function placeOrder(insets: InsetClip[], layers: string[] = []): string[] {
  const used = [...new Set(insets.map(placeKey))];
  if (!layers.length) return used;
  const listed = new Set(layers);
  return [...layers.filter((k) => used.includes(k)).reverse(), ...used.filter((k) => !listed.has(k))];
}

// An inset clip's edit (cut, speed, crop: its Files line's, Kiva 2026-12-14 "Edit…" on the inset panel): read, and
// the row's Files with it changed. The line is found by path; none (a hand-edited script): null, and the files as they were.
export const insetEdit = (row: Row, path: string): ClipEdit | null => {
  const k = row.files.findIndex((_, i) => fileIs(row.files, i, path));
  return k < 0 ? null : readEdit(row.files[k]);
};

// Snapping (Kiva's pick A, 2026-12-14): the nearest of `points` within `near` seconds of `t`, or null.
export function snapTo(t: number, points: number[], near: number): number | null {
  let best: number | null = null;
  for (const p of points) if (Math.abs(p - t) <= near && (best === null || Math.abs(p - t) < Math.abs(best - t))) best = p;
  return best;
}
// Whether the `k`th of a row's Files lines is the file at `path` (read through lib/shown.ts, the one door).
export const fileIs = (files: string[], k: number, path: string) => { const r = shownFiles(files)[k]?.ref; return r?.kind === 'path' && r.target === path; };
