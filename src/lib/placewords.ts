// The format word `place` (clip unification step 6, AS-30e, Kiva's go 2026-12-16; the words from the mock-up): a row's
// pictures said as places, each with its clips in turn, so every cut of every place is in the words (a later storyboard
// page can draw each one, BD-1). Read beside the old words, which still read; a row is written in these words only when
// it changes (Kiva 15:52Z). Parts of the row's Timeline line:
//   place fills: a.mp4 then b.mp4 at "leaf" then c.mp4 at 2.5 s        a sequence and its cuts (on a word, at a time)
//   place shares: river.mp4, place shares at 50% 25% size 50%: cloud.mp4 then rain.mp4 at 2.5 s     a collage's places
//   place on top at 64% 6% size 30%: sun.mp4 from 1 s for 3 s then arrow.png at 4.5 s               clips on top
// `on top` alone is the default place (bottom right, medium); a corner is `place on top left small`. A clip on top's
// `from` / `at` is seconds after its row starts; `for`, `over run-on` and `stops` are as in the old `inset` words.
// Files stay the truth for which pictures there are and their order: the places say how they share and turn.
// It knows nothing of lib/timeline.ts (which reads and writes through it), so its types are its own, the same shapes.
// A clip on top may carry a stitch (SW-1, lib/stitch.ts), written after its `for`: `sun.mp4 from 1 s for 3 s from "rises" to "clouds" fits`.
import { looksStitched, readWith, writeStitch, type Stitch } from './stitch';

type Box = { x: number; y: number; w: number };
type Where = { corner: 'top left' | 'top right' | 'bottom left' | 'bottom right'; size: 'small' | 'medium' | 'large'; box?: Box };
export type TopClip = { path: string; from: number; for: number | null; over?: boolean; stops?: boolean; stitch?: Stitch } & Where;
type Turn = { path: string; cut?: string | number }; // the cut that starts it: a word, or seconds into the row
export type PlacePart = { kind: 'fills' | 'shares'; box?: Box; clips: Turn[] } | { kind: 'top'; clips: TopClip[] };

const N = '(\\d+(?:\\.\\d+)?)';
const AT_BOX = `at ${N}% ${N}% size ${N}%`;
const HEAD = new RegExp(`^place (fills|shares(?: ${AT_BOX})?|on top(?: ${AT_BOX})?|on (top left|top right|bottom left|bottom right)(?: (small|medium|large))?)$`, 'i');
const TURN = new RegExp(`^("[^"]+"|.+?)(?: at "([^"]+)"| at ${N} ?s)?$`, 'i');
const TOP = new RegExp(`^("[^"]+"|.+?)(?: (?:from|at) ${N} ?s)?(?: for ${N} ?s)?( over run-on)?( stops)?$`, 'i');
const box = (m: RegExpMatchArray, k: number): Box | undefined => (m[k] === undefined ? undefined : { x: Number(m[k]), y: Number(m[k + 1]), w: Number(m[k + 2]) });
const unquote = (p: string) => p.trim().replace(/^"(.*)"$/, '$1');

// The clips after the colon, split on ` then ` outside quotes.
function clipsOf(list: string): string[] {
  const out: string[] = [];
  let quoted = false, from = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '"') quoted = !quoted;
    else if (!quoted && list.startsWith(' then ', i)) (out.push(list.slice(from, i)), (from = i + 6), (i += 5));
  }
  out.push(list.slice(from));
  return out.map((s) => s.trim()).filter(Boolean);
}

// One part of the line as a place, or null when it isn't one.
export function readPlace(part: string): PlacePart | null {
  const colon = part.indexOf(': ');
  const head = colon < 0 ? null : part.slice(0, colon).trim().match(HEAD);
  if (!head) return null;
  const list = clipsOf(part.slice(colon + 2)), kind = head[1].toLowerCase();
  if (kind === 'fills' || kind.startsWith('shares')) {
    const clips = list.map((c): Turn => {
      const m = c.match(TURN)!;
      return { path: unquote(m[1]), ...(m[2] !== undefined ? { cut: m[2] } : m[3] !== undefined ? { cut: Number(m[3]) } : {}) };
    });
    return { kind: kind === 'fills' ? 'fills' : 'shares', ...(box(head, 2) ? { box: box(head, 2) } : {}), clips };
  }
  const where: Where = head[8] ? { corner: head[8].toLowerCase() as Where['corner'], size: (head[9]?.toLowerCase() ?? 'medium') as Where['size'] }
    : { corner: 'bottom right', size: 'medium', ...(box(head, 5) ? { box: box(head, 5) } : {}) };
  return { kind: 'top', clips: list.map((c) => {
    const { stitch, m: found } = readWith(c, TOP), m = found!;
    return { path: unquote(m[1]), from: Number(m[2] ?? 0), for: m[3] && Number(m[3]) > 0 ? Number(m[3]) : null, ...where, ...(m[4] ? { over: true } : {}), ...(m[5] ? { stops: true } : {}), ...(stitch ? { stitch } : {}) };
  }) };
}

const round = (n: number) => Math.round(n * 1000) / 1000;
const path = (p: string) => (/[,":]| then /.test(p) || looksStitched(p) ? `"${p.replace(/"/g, '”')}"` : p);
const boxWords = (b: Box) => `at ${b.x}% ${b.y}% size ${b.w}%`;
const cutWords = (cut: Turn['cut']) => (cut === undefined ? '' : typeof cut === 'number' ? ` at ${round(cut)} s` : ` at "${cut.replace(/"/g, '')}"`);

// Which cut starts each picture after the first, where the words alone can say it: cuts on a word go to the pictures in
// order (those left over share the time equally); cuts at a time, one for each picture. Mixed, or fewer times than
// pictures, the order is the take's to decide: null, and the old `cuts at` part keeps them.
export function assignCuts(count: number, words: string[], at: number[]): (string | number | undefined)[] | null {
  if (!words.length && !at.length) return Array(count).fill(undefined);
  if (!at.length && words.length < count) return [undefined, ...Array.from({ length: count - 1 }, (_, k) => words[k])];
  if (!words.length && at.length === count - 1) return [undefined, ...[...at].sort((a, b) => a - b)];
  return null;
}
// A place of pictures in turn: `place fills: a then b at "w"`, or `place shares[ at …]: …`.
export function turnsPart(kind: 'fills' | 'shares', paths: string[], cuts: (string | number | undefined)[], at?: Box): string {
  return `place ${kind}${at ? ` ${boxWords(at)}` : ''}: ${paths.map((p, k) => `${path(p)}${k ? cutWords(cuts[k]) : ''}`).join(' then ')}`;
}
// Clips on top in one place, in turn: `place on top …: a from 1 s then b at 4.5 s`.
export function topPart(clips: TopClip[]): string {
  const w = clips[0];
  const where = w.box ? `on top ${boxWords(w.box)}` : w.corner === 'bottom right' && w.size === 'medium' ? 'on top' : `on ${w.corner}${w.size === 'medium' ? '' : ` ${w.size}`}`;
  const one = (c: TopClip, k: number) => [path(c.path), (k || c.from > 0.001) && `${k ? 'at' : 'from'} ${round(c.from)} s`, c.for && `for ${round(c.for)} s`, writeStitch(c.stitch), c.over && 'over run-on', c.stops && 'stops'].filter(Boolean).join(' ');
  return `place ${where}: ${clips.map(one).join(' then ')}`;
}
