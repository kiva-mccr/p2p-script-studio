// Text on the exported video (EX-30, mock-up agreed by the user, 2026-12-08): the timeline preview's two switches
// (SB-26), Dialogue and On screen, burned into the video. The dialogue is the subtitles Export › Subtitles makes from
// the timeline (lib/subtitles.ts), cut and broken into lines the same way; the on-screen text is a title at the top
// while its row's pictures show. Lit (the user's toggle): the word being said is yellow, as on the preview, only from
// the take's heard times (never by estimate).
import { onScreenShown } from './caption';
import { rows, type Row, type Script } from './script';
import { spokenTimes } from './spoken';
import { cueText, cut, fromTimeline, toLines, type How } from './subtitles';
import { estimateWords, type TimeBlock, type Words } from './timeline';
import type { Take } from './voice.svelte';

export type TextHow = { dialogue: boolean; onScreen: boolean; lit: boolean };
// A subtitle's word: when it is said (seconds in the video), only if heard in the take.
export type Word = { word: string; said: { start: number; end: number } | null };
export type Sub = { start: number; end: number; lines: Word[][] };
export type Title = { start: number; end: number; text: string };
export type VideoText = { subs: Sub[]; titles: Title[]; lit: boolean };
// A word as drawn: before the word being said white, it yellow, after it grey; with nothing heard, all white.
export type Tone = 'said' | 'lit' | 'later';
export type TextNow = { title: string; lines: { word: string; tone: Tone }[][] };

export function videoText(
  script: Script, blocks: TimeBlock[], length: (row: Row) => { seconds: number; words?: Words | null },
  takes: Record<string, Take>, how: Pick<How, 'lines' | 'perLine'>, text: TextHow,
): VideoText {
  const all = rows(script);
  const byId = new Map(all.map((r, i) => [r.id, { row: r, n: i + 1 }]));
  const subs: Sub[] = [];
  const titles: Title[] = [];
  const timed: { row: number; words: { word: string; start: number }[]; end: number }[] = [];
  const heard: ({ start: number; end: number } | null)[] = []; // by piece, as `fromTimeline` lays them out
  for (const b of blocks) {
    if (b.kind !== 'row') continue;
    const { row, n } = byId.get(b.id)!;
    const shown = onScreenShown(row.onScreen);
    if (text.onScreen && b.picks.length && shown) titles.push({ start: b.start, end: b.start + b.seconds, text: shown });
    if (!text.dialogue) continue;
    const words = length(row).words ?? estimateWords(row.dialogue, b.seconds);
    if (!words.length) continue;
    timed.push({ row: n, words: words.map((w) => ({ word: w.word, start: b.start + w.start })), end: b.start + b.seconds });
    const spoken = takes[row.id] ? spokenTimes(row.dialogue, takes[row.id]) : [];
    const at = new Map(spoken.map((s) => [s.i, { start: b.start + s.start, end: b.start + s.end }]));
    words.forEach((_, i) => heard.push(at.get(i) ?? null));
  }
  const pieces = fromTimeline(timed);
  for (const c of cut(pieces, how)) {
    let k = c.from;
    const lines = toLines(cueText(pieces, c), how).map((line) => line.split(/\s+/).filter(Boolean).map((word) => ({ word, said: heard[k++] ?? null })));
    subs.push({ start: c.start, end: c.end, lines });
  }
  return { subs, titles, lit: text.lit };
}

const within = (x: { start: number; end: number }, t: number) => x.start <= t + 1e-6 && t < x.end - 1e-6;

// What shows at `t`: the title, and the subtitle's lines with each word's tone.
export function textAt(v: VideoText, t: number): TextNow {
  const title = v.titles.find((x) => within(x, t))?.text ?? '';
  const sub = v.subs.find((x) => within(x, t));
  if (!sub) return { title, lines: [] };
  const words = sub.lines.flat();
  const heard = v.lit && words.some((w) => w.said);
  // The word being said; between words, the last one said (those up to it white, the rest grey).
  const now = heard ? words.findIndex((w) => w.said && t >= w.said.start && t < w.said.end) : -1;
  const last = heard ? words.findLastIndex((w) => w.said && w.said.start <= t) : -1;
  let k = 0;
  const tone = (i: number): Tone => (!heard ? 'said' : now >= 0 ? (i < now ? 'said' : i === now ? 'lit' : 'later') : i <= last ? 'said' : 'later');
  return { title, lines: sub.lines.map((line) => line.map((w) => ({ word: w.word, tone: tone(k++) }))) };
}
