// The script as exported (AR-3): the one walk of the script every export reads, so none counts rows, works out the
// title lines or lines a row's words up in time on its own. Each row's text still comes from `shown(row)` (CR-2).
import { rowWords } from './readtime.svelte';
import { frontValue, type Row, type Script, type Section } from './script';
import { marked } from './shown';
import { estimateWords, type TimeBlock, type Words } from './timeline';

// A row with its number (row 1 first; sections aren't counted).
export type Numbered = { row: Row; n: number };
// The script's blocks in order: a section, or a row with its number.
export type Walked = { section: Section } | Numbered;

export function walk(script: Script): Walked[] {
  let n = 0;
  return script.blocks.map((b) => (b.type === 'section' ? { section: b } : { row: b, n: ++n }));
}
export const numbered = (script: Script): Numbered[] => walk(script).filter((w) => 'row' in w);
// A row and its number by its id, for exports that start from the timeline's blocks.
export const numberedById = (script: Script): Map<string, Numbered> => new Map(numbered(script).map((r) => [r.row.id, r]));

// The title page's line, as print and the exports always had it: "ap1 · Approved", or "Draft". `version`: "r3", or ""
// for a draft.
export function standOf(front: string | null, version: string): string {
  const status = frontValue(front, 'status');
  return [version || 'Draft', status && status !== 'draft' ? status[0].toUpperCase() + status.slice(1) : ''].filter(Boolean).join(' · ');
}
// Today as the exports write it: "Nov 10, 2026".
export const today = (): string => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function oneLine(text: string): string {
  return text.replace(/\s*\n\s*/g, ' ').trim();
}

// A text for an app that has bold, italic and underline but nothing else of ours: citations out (AP-8), strike as its
// words, a link as "words (address)", an equation as its TeX.
export function wordsOut(text: string): string {
  return marked(text)
    .replace(/~~(.+?)~~/gs, '$1')
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 ($2)')
    .replace(/\$([^$\n]+)\$/g, '$1');
}

// How long a row takes to read aloud, in seconds.
export const readSeconds = (row: Row, wpm: number): number => (rowWords(row) / wpm) * 60;

// The script as a screenplay (Fountain, Final Draft and their preview): what each row gives once the export's
// settings are applied. Texts are trimmed but otherwise as typed: each writer puts them its own way.
// `n`: 0 without row numbers. `files`: none when they're left out. `own`: the row names its speaker.
export type Screenplay = { speaker: string; scenes: boolean; numbers: boolean; files: boolean };
export type Scene =
  | { section: Section }
  | { row: Row; n: number; note: string; files: string[]; action: string; speaker: string; own: boolean; dialogue: string };
export function screenplay(script: Script, how: Screenplay): Scene[] {
  return walk(script).map((w) =>
    'section' in w ? w : {
      row: w.row, n: how.numbers ? w.n : 0, note: w.row.note.trim(), files: how.files ? w.row.files : [],
      action: w.row.onScreen.trim(), speaker: w.row.speaker || how.speaker, own: !!w.row.speaker, dialogue: w.row.dialogue.trim(),
    });
}

// The rows that are said, in time (Subtitles from the timeline, the video's text): each row's block on the timeline
// and its words with their times in the row, heard in its take or estimated. A row with no words is left out (SB-22).
export type Said = Numbered & { block: Extract<TimeBlock, { kind: 'row' }>; words: Words };
export function saidInTime(script: Script, blocks: TimeBlock[], length: (row: Row) => { seconds: number; words?: Words | null }): Said[] {
  const byId = numberedById(script);
  return blocks.flatMap((block) => {
    if (block.kind !== 'row') return [];
    const { row, n } = byId.get(block.id)!;
    // A take cut short by a length set by hand (SB-30) loses the words after the cut: they are never heard.
    const words = (length(row).words ?? estimateWords(row.dialogue, block.seconds)).filter((w) => w.start < block.seconds);
    return words.length ? [{ row, n, block, words }] : [];
  });
}
// As lib/subtitles.ts's `fromTimeline` takes them: each word's time in the whole video.
export const timedWords = (said: Said[]) =>
  said.map((s) => ({ row: s.n, words: s.words.map((w) => ({ word: w.word, start: s.block.start + w.start })), end: s.block.start + s.block.seconds }));
