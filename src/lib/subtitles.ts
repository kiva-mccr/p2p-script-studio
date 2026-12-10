// Subtitles (CC-1, EX-5): what the finished video says, heard by the speech model, lined up with the script's
// dialogue, so the video decides what was said and the script how it's spelled; then cut into subtitles the way
// broadcasters and YouTube expect, and written as .srt or .vtt. Pure: the screen is screens/Subtitles.svelte.
import { plain, type Heard } from './timeline';
import { stamp } from './time';

// One stretch of the subtitles, in order:
// - same: heard as the script has it; the script's spelling and punctuation.
// - fix: heard as something that sounds like the script's word ("chlorophyl", "3"); the script's spelling unless
//   `use` is 'heard'.
// - diff: said differently from the script. `heard` empty: in the script, not said (left out). `script` empty:
//   said, not in the script. Both: reworded. What was said unless `use` is 'script'.
// Times in seconds from the video's start; a piece not said takes the time where it would have been.
export type Use = 'script' | 'heard';
export type Piece =
  | { kind: 'same'; text: string; start: number; end: number; row: number }
  | { kind: 'fix' | 'diff'; heard: string; script: string; start: number; end: number; row: number; use: Use };

export type How = { lines: number; perLine: number; cps: number; file: 'srt' | 'vtt'; from: 'video' | 'timeline'; spell: boolean };
// Two lines of 42 letters and 17 letters a second: the common broadcast and streaming limits.
export const HOW: How = { lines: 2, perLine: 42, cps: 17, file: 'srt', from: 'video', spell: true };

// A subtitle: pieces `from` to `to` (inclusive), shown from `start` to `end`; `text` when it was typed over.
export type Cue = { from: number; to: number; start: number; end: number; text?: string };

const MIN = 1; // a subtitle stays at least a second
const MAX = 7; // and at most seven
const GAP = 0.08; // two frames between subtitles
const PAUSE = 1.5; // a silence this long ends a subtitle

export function textOf(p: Piece): string {
  if (p.kind === 'same') return p.text;
  return p.use === 'script' ? p.script : p.heard;
}

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
// A number heard as digits, as words ("21" → "twentyone", as `plain` leaves "twenty-one"); 0 to 100.
function spelled(word: string): string | null {
  if (!/^\d+$/.test(word)) return null;
  const n = Number(word);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ONES[n % 10] : '');
  return n === 100 ? 'onehundred' : null;
}

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(prev[j] + 1, next[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = next;
  }
  return prev[b.length];
}

// Whether a heard word is the script's word misheard or misspelled: the same number, or a few letters apart.
export function soundsLike(heard: string, script: string): boolean {
  const a = plain(heard), b = plain(script);
  if (!a || !b) return false;
  if ((spelled(a) ?? a) === b || (spelled(b) ?? b) === a) return true;
  if (Math.min(a.length, b.length) < 4) return false;
  return distance(a, b) <= Math.max(1, Math.floor(Math.max(a.length, b.length) / 4));
}

const SAME = 0, FIX = 1, SUB = 4, GAPCOST = 2; // costs, in halves: a reworded word costs as much as one left out and one added
const BAND = 300; // words either side of the diagonal the lining up looks at

// The video's words lined up with the script's, in order. `said`: each row's dialogue words, in row order.
// `spell` off: what was heard is kept even where it sounds like the script.
export function combine(said: { row: number; words: string[] }[], heard: Heard, spell = true): Piece[] {
  const a = said.flatMap((r) => r.words.map((word) => ({ word, row: r.row })));
  const n = a.length, m = heard.length;
  const pa = a.map((w) => plain(w.word)), pb = heard.map((h) => plain(h[0]));
  // Lined up within a band round the diagonal, so a long video doesn't need n × m cells.
  const lo = (i: number) => Math.max(0, Math.floor((i * m) / Math.max(1, n)) - BAND - Math.max(0, m - n));
  const hi = (i: number) => Math.min(m, Math.ceil((i * m) / Math.max(1, n)) + BAND + Math.max(0, m - n));
  const cost: Float64Array[] = [], step: Uint8Array[] = []; // step: 1 both, 2 script word only, 3 heard word only
  const at = (i: number, j: number) => (j < lo(i) || j > hi(i) ? Infinity : cost[i][j - lo(i)]);
  for (let i = 0; i <= n; i++) {
    const l = lo(i), h = hi(i);
    cost.push(new Float64Array(h - l + 1).fill(Infinity));
    step.push(new Uint8Array(h - l + 1));
    for (let j = l; j <= h; j++) {
      if (!i && !j) { cost[0][0] = 0; continue; }
      let best = Infinity, how = 0;
      if (i && j) {
        const c = pa[i - 1] && pa[i - 1] === pb[j - 1] ? SAME : soundsLike(heard[j - 1][0], a[i - 1].word) ? FIX : SUB;
        best = at(i - 1, j - 1) + c; how = 1;
      }
      if (i && at(i - 1, j) + GAPCOST < best) { best = at(i - 1, j) + GAPCOST; how = 2; }
      if (j && at(i, j - 1) + GAPCOST < best) { best = at(i, j - 1) + GAPCOST; how = 3; }
      cost[i][j - l] = best;
      step[i][j - l] = how;
    }
  }
  // Back from the end: pairs [script index | -1, heard index | -1], in order.
  const pairs: [number, number][] = [];
  for (let i = n, j = m; i || j; ) {
    const how = j >= lo(i) && j <= hi(i) ? step[i][j - lo(i)] : i ? 2 : 3;
    if (how === 1) pairs.push([--i, --j]);
    else if (how === 2) pairs.push([--i, -1]);
    else pairs.push([-1, --j]);
  }
  pairs.reverse();

  const pieces: Piece[] = [];
  const start = (j: number) => heard[j][1];
  const end = (j: number) => heard[j][2] ?? (j + 1 < m ? heard[j + 1][1] : heard[j][1] + 0.4);
  let row = a[0]?.row ?? 0;
  let open: { heard: number[]; script: number[] } | null = null; // the stretch of differences being gathered
  const close = () => {
    if (!open) return;
    const { heard: hs, script: ss } = open;
    const before = pieces.at(-1)?.end ?? 0;
    pieces.push({
      kind: 'diff', heard: hs.map((j) => heard[j][0]).join(' '), script: ss.map((i) => a[i].word).join(' '),
      start: hs.length ? start(hs[0]) : before, end: hs.length ? end(hs.at(-1)!) : before,
      row: ss.length ? a[ss[0]].row : row, use: 'heard',
    });
    open = null;
  };
  for (const [i, j] of pairs) {
    if (i >= 0) row = a[i].row;
    const exact = i >= 0 && j >= 0 && pa[i] && pa[i] === pb[j];
    const fix = i >= 0 && j >= 0 && !exact && soundsLike(heard[j][0], a[i].word);
    if (exact || fix) {
      // A row ends a stretch of differences, so it never crosses into the next row's subtitles.
      close();
      if (exact) pieces.push({ kind: 'same', text: a[i].word, start: start(j), end: end(j), row });
      else pieces.push({ kind: 'fix', heard: heard[j][0], script: a[i].word, start: start(j), end: end(j), row, use: spell ? 'script' : 'heard' });
      continue;
    }
    if (open && i >= 0 && open.script.length && a[open.script[0]].row !== a[i].row) close();
    open ??= { heard: [], script: [] };
    if (i >= 0) open.script.push(i);
    if (j >= 0) open.heard.push(j);
  }
  close();
  // A stretch not said takes its time from the next word said, if it comes before any.
  pieces.forEach((p, k) => {
    if (p.kind === 'diff' && !p.heard && k === 0 && pieces[1]) p.start = p.end = pieces[1].start;
  });
  return pieces;
}

// EX-5: the script's own words, timed like the timeline (heard takes, else estimated by letters). Nothing to fix.
export function fromTimeline(rows: { row: number; words: { word: string; start: number }[]; end: number }[]): Piece[] {
  return rows.flatMap((r) => r.words.map((w, k) => ({ kind: 'same' as const, text: w.word, start: w.start, end: r.words[k + 1]?.start ?? r.end, row: r.row })));
}

const ENDS = /[.?!…]["'”’)]*$/;
const PAUSES = /[,;:—–]["'”’)]*$/;
const SMALL = new Set(['a', 'an', 'the', 'of', 'to', 'and', 'or', 'in', 'on', 'at', 'for', 'with', 'by', 'from', 'but', 'that', 'is', 'as', 'it', 'its']);

export function cueText(pieces: Piece[], cue: Cue): string {
  return cue.text ?? pieces.slice(cue.from, cue.to + 1).map(textOf).filter(Boolean).join(' ');
}

// Cut into subtitles: never across two rows, at most `lines` × `perLine` letters and 7 s, ended by a long pause, and
// split at the end of a sentence or a comma where there is one, rather than mid-phrase.
export function cut(pieces: Piece[], how: Pick<How, 'lines' | 'perLine'>): Cue[] {
  const room = how.lines * how.perLine;
  const cues: Cue[] = [];
  let from = -1; // the cue being filled: pieces from..k-1
  const length = (f: number, t: number) => pieces.slice(f, t + 1).map(textOf).filter(Boolean).join(' ').length;
  const spoken = (k: number) => !!textOf(pieces[k]);
  const lastSpoken = (f: number, t: number) => {
    for (let k = t; k >= f; k--) if (spoken(k)) return k;
    return -1;
  };
  const push = (f: number, t: number) => cues.push({ from: f, to: t, start: 0, end: 0 });
  for (let k = 0; k < pieces.length; k++) {
    if (!spoken(k)) {
      if (from < 0) from = k; // a word left out goes with what's around it, for its chip
      continue;
    }
    if (from < 0) { from = k; continue; }
    const last = lastSpoken(from, k - 1);
    if (last < 0) continue;
    const p = pieces[k], q = pieces[last];
    const t = textOf(q);
    const over = length(from, k) > room || p.end - pieces[firstSpoken(from)].start > MAX;
    const ends = p.row !== q.row || p.start - q.end > PAUSE || (ENDS.test(t) && (length(from, last) > how.perLine * 0.6 || p.start - q.end > 0.3));
    if (ends) { push(from, k - 1); from = k; continue; }
    if (!over) continue;
    // Too long: break after the last sentence end, else comma, in the cue's latter part; else here.
    let at = -1;
    for (const mark of [ENDS, PAUSES]) {
      for (let b = k - 1; b > from && at < 0; b--) if (spoken(b) && mark.test(textOf(pieces[b])) && length(from, b) >= room * 0.4) at = b;
      if (at >= 0) break;
    }
    if (at < 0) at = k - 1;
    push(from, at);
    from = at + 1;
  }
  if (from >= 0 && from < pieces.length) {
    if (lastSpoken(from, pieces.length - 1) >= 0 || !cues.length) push(from, pieces.length - 1);
    else cues.at(-1)!.to = pieces.length - 1;
  }
  function firstSpoken(f: number) {
    for (let k = f; k < pieces.length; k++) if (spoken(k)) return k;
    return f;
  }
  return timed(pieces, cues.filter((c) => lastSpoken(c.from, c.to) >= 0));
}

// Each subtitle's times: from its first word to its last, kept at least a second (as room allows) and two frames
// clear of the next.
function timed(pieces: Piece[], cues: Cue[]): Cue[] {
  for (const c of cues) {
    const said = pieces.slice(c.from, c.to + 1).filter((p) => textOf(p));
    c.start = said[0].start;
    c.end = Math.max(...said.map((p) => p.end));
  }
  cues.forEach((c, k) => {
    const next = cues[k + 1]?.start ?? Infinity;
    if (c.end - c.start < MIN) c.end = c.start + MIN;
    c.end = Math.min(c.end, c.start + MAX, next - GAP);
    if (c.end <= c.start) c.end = c.start + Math.max(0.2, (next - c.start) / 2);
    c.start = round(c.start);
    c.end = round(c.end);
  });
  return cues;
}

// A subtitle's text in lines: one if it fits, else two at the best space (as even as can be, after a comma rather
// than mid-phrase, never ending the first line on "the" or "of").
export function toLines(text: string, how: Pick<How, 'lines' | 'perLine'>): string[] {
  if (text.includes('\n')) return text.split('\n'); // typed so
  if (text.length <= how.perLine || how.lines < 2) return [text];
  let best: string[] = [text], score = Infinity;
  for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) {
    const one = text.slice(0, i), two = text.slice(i + 1);
    const lastWord = plain(one.split(' ').at(-1)!);
    let s = Math.abs(one.length - two.length);
    if (one.length > how.perLine) s += 100 + one.length;
    if (two.length > how.perLine) s += 100 + two.length;
    if (ENDS.test(one)) s -= 12;
    else if (PAUSES.test(one)) s -= 8;
    if (SMALL.has(lastWord)) s += 10;
    if (s < score) { score = s; best = [one, two]; }
  }
  return best;
}

// Letters a second, to say a subtitle is shown too briefly to read.
export function speed(text: string, cue: Cue): number {
  return text.replace(/\s+/g, ' ').length / Math.max(0.1, cue.end - cue.start);
}


// The file: SubRip (.srt: YouTube, Resolve, Premiere) or WebVTT (.vtt: web players).
export function subtitleFile(cues: { start: number; end: number; lines: string[] }[], file: 'srt' | 'vtt'): string {
  const mark = file === 'srt' ? ',' : '.';
  const body = cues.map((c, i) => `${file === 'srt' ? `${i + 1}\n` : ''}${stamp(c.start, mark)} --> ${stamp(c.end, mark)}\n${c.lines.join('\n')}\n`).join('\n');
  return file === 'vtt' ? `WEBVTT\n\n${body}` : body;
}

const round = (n: number) => Math.round(n * 1000) / 1000;

// The subtitle file made from the script's own words timed like the timeline (EX-5), with nothing heard: what
// Export › Subtitles saves "from the script's timeline", for Published video (YT-1) too. Null with no subtitles.
export function timelineFile(rows: Parameters<typeof fromTimeline>[0], how: How): { text: string; count: number } | null {
  const pieces = fromTimeline(rows);
  const cues = cut(pieces, how).map((c) => ({ start: c.start, end: c.end, lines: toLines(cueText(pieces, c), how) }));
  return cues.length ? { text: subtitleFile(cues, how.file), count: cues.length } : null;
}
