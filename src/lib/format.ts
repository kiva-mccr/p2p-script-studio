import { escapeHtml } from './escape';
import { drawTex, loadKatex } from './equations';
// Formatting in a field (docs/script-format.md): plain marks in script.md, shown as formatting.
// **bold**, *italic*, <u>underline</u>, ~~strikethrough~~, [link](https://…) and $equation$ (LaTeX).

export type Mark = 'bold' | 'italic' | 'underline' | 'strike' | 'link' | 'equation';

// A citation's mark (AP-8, lib/cite.ts): the label `cite` gives for its key, or nothing (taken out) without one.
type CiteLabel = (key: string) => string | null;

const patterns = (cite?: CiteLabel): [RegExp, (m: RegExpExecArray) => string][] => [
  [/\*\*(.+?)\*\*(?!\*)/s, (m) => `<strong>${toHtml(m[1], cite)}</strong>`],
  [/~~(.+?)~~/s, (m) => `<s>${toHtml(m[1], cite)}</s>`],
  [/<u>(.+?)<\/u>/s, (m) => `<u>${toHtml(m[1], cite)}</u>`],
  [/ ?\[@([^\]\n]+)\]/, (m) => {
    const label = cite?.(m[1].trim());
    return label ? `<sup class="cite" data-cite="${escapeHtml(m[1].trim())}">${escapeHtml(label)}</sup>` : '';
  }],
  [/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/, (m) => `<a href="${escapeHtml(m[2])}" target="_blank" rel="noopener">${toHtml(m[1], cite)}</a>`],
  [/\$([^$\n]+)\$/, (m) => `<span class="math" data-tex="${escapeHtml(m[1])}">${escapeHtml(m[1])}</span>`],
  [/\*([^*\n]+)\*/, (m) => `<em>${toHtml(m[1], cite)}</em>`],
];
const PLAIN = patterns();
// Where each pattern's inner words start in its match (bold's `**`, a link's `[`…), so `equationSpans` can look inside;
// 0: none (a citation), -1: the equation itself.
const INNER = [2, 2, 3, 0, 1, -1, 1];

// Where a field's equations are (their code, inside the dollars), found exactly as `toHtml` finds them: a `$` that a
// bold, a link or a citation took first isn't one (EQ-1: the caret's equation, the strip, a click on a drawn one).
export function equationSpans(text: string, base = 0): { start: number; end: number }[] {
  const found: { start: number; end: number }[] = [];
  let rest = text;
  let at = base;
  for (;;) {
    let best: { m: RegExpExecArray; i: number } | null = null;
    PLAIN.forEach(([re], i) => {
      const m = re.exec(rest);
      if (m && (!best || m.index < best.m.index)) best = { m, i };
    });
    if (!best) return found;
    const { m, i } = best as { m: RegExpExecArray; i: number };
    if (INNER[i] < 0) found.push({ start: at + m.index + 1, end: at + m.index + 1 + m[1].length });
    else if (INNER[i] > 0) found.push(...equationSpans(m[1], at + m.index + INNER[i]));
    at += m.index + m[0].length;
    rest = rest.slice(m.index + m[0].length);
  }
}

// Which equation (its number in the field) holds the stretch [from, to], or -1.
export function equationAt(text: string, from: number, to = from): number {
  return equationSpans(text).findIndex((q) => from >= q.start && to <= q.end);
}

// The field as HTML: everything else escaped. Equations are placeholders that `renderMath` fills in. Citations show
// as `cite` labels them, else not at all (the teleprompter, History, exports).
export function toHtml(text: string, cite?: CiteLabel): string {
  const list = cite ? patterns(cite) : PLAIN;
  let out = '';
  let rest = text;
  for (;;) {
    let best: { m: RegExpExecArray; make: (m: RegExpExecArray) => string } | null = null;
    for (const [re, make] of list) {
      const m = re.exec(rest);
      if (m && (!best || m.index < best.m.index)) best = { m, make };
    }
    if (!best) return out + escapeHtml(rest);
    out += escapeHtml(rest.slice(0, best.m.index)) + best.make(best.m);
    rest = rest.slice(best.m.index + best.m[0].length);
  }
}

// The text as it reads, marks taken out (what a selection in the formatted text gives).
export function plain(text: string): string {
  const div = document.createElement('div');
  div.innerHTML = toHtml(text);
  return div.textContent ?? '';
}

// Takes every mark out of `text`; a link keeps its words. Citations go too (what is read, counted and exported),
// unless `keepCites` (Clear formatting in a field).
export function clearMarks(text: string, keepCites = false): string {
  const kept: string[] = [];
  const out = text
    .replace(/ ?\[@[^\]\n]+\]/g, (m) => (keepCites ? `\u0000${kept.push(m) - 1}\u0000` : ''))
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1')
    .replace(/<\/?u>/g, '')
    .replace(/\*\*|~~|\$/g, '')
    .replace(/\*/g, '');
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);
}

// A selection [start, end) with a mark put on, or taken off when it already has it. Returns the new text and selection.
export function toggle(text: string, start: number, end: number, mark: Mark): { text: string; start: number; end: number } {
  const sel = text.slice(start, end);
  if (mark === 'link') {
    const before = text.slice(0, start) + `[${sel || 'link'}](`;
    return { text: before + 'https://' + ')' + text.slice(end), start: before.length, end: before.length + 8 };
  }
  const [open, close] = { bold: ['**', '**'], italic: ['*', '*'], underline: ['<u>', '</u>'], strike: ['~~', '~~'], equation: ['$', '$'] }[mark];
  let has = text.slice(start - open.length, start) === open && text.slice(end, end + close.length) === close;
  if (mark === 'bold' || mark === 'italic') {
    // Stars on both sides: 1 or 3 is italic, 2 or 3 is bold.
    const n = Math.min(text.slice(0, start).match(/\**$/)![0].length, text.slice(end).match(/^\**/)![0].length);
    has = mark === 'bold' ? n >= 2 : n === 1 || n === 3;
  }
  if (has) {
    return { text: text.slice(0, start - open.length) + sel + text.slice(end + close.length), start: start - open.length, end: end - open.length };
  }
  return { text: text.slice(0, start) + open + sel + close + text.slice(end), start: start + open.length, end: end + open.length };
}

// Fills in the equations under `el` (KaTeX with chemistry, loaded the first time one is needed, lib/equations.ts).
// One that can't be read keeps its code with a red wavy line, and says why (EQ-1).
export async function renderMath(el: HTMLElement) {
  const spots = [...el.querySelectorAll<HTMLElement>('.math:not([data-done])')];
  if (!spots.length) return;
  const katex = await loadKatex();
  for (const spot of spots) {
    drawTex(katex, spot.dataset.tex ?? '', spot);
    spot.dataset.done = '';
  }
}

// `use:math={text}`: fills in the equations under the element now and again whenever `text` (what it shows) changes.
export function math(node: HTMLElement, _shown: unknown) {
  renderMath(node);
  return { update: () => renderMath(node) };
}

// A Range over the first place `quote` reads in `el`'s text, across any formatting; null if it isn't there.
export function rangeOf(el: HTMLElement, quote: string): Range | null {
  const at = (el.textContent ?? '').indexOf(quote);
  if (at < 0 || !quote) return null;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let seen = 0;
  let started = false;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const len = node.textContent!.length;
    if (!started && at < seen + len) (range.setStart(node, at - seen), (started = true));
    if (started && at + quote.length <= seen + len) {
      range.setEnd(node, at + quote.length - seen);
      return range;
    }
    seen += len;
  }
  return null;
}


// Lists in the planning panel (AP-24): plain Markdown line starts, "- " bullets, "1. " numbers and "- [ ] " /
// "- [x] " tick boxes.
export type List = 'bullet' | 'number' | 'tick';
const LIST_START = /^(- \[[ xX]\] |- |\d+\. )/;

// The text as it is shown: a bullet, tick box or number in place of its marks.
export function showLists(text: string): string {
  return text.replace(/^- \[ \] /gm, '☐ ').replace(/^- \[[xX]\] /gm, '☑ ').replace(/^- /gm, '• ');
}

// The lines a selection touches made into a list, or taken out of it if they all are one already. A tick box on a
// line that has one is ticked or unticked instead.
export function toggleList(text: string, start: number, end: number, kind: List): { text: string; start: number; end: number } {
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const next = text.indexOf('\n', end > start && text[end - 1] === '\n' ? end - 1 : end);
  const to = next === -1 ? text.length : next;
  const lines = text.slice(from, to).split('\n');
  const is = (line: string) =>
    kind === 'tick' ? /^- \[[ xX]\] /.test(line) : kind === 'number' ? /^\d+\. /.test(line) : /^- (?!\[[ xX]\] )/.test(line);
  const all = lines.every(is);
  const changed = lines.map((line, i) => {
    if (kind === 'tick' && all) return line.replace(/^- \[([ xX])\] /, (_, mark) => (mark === ' ' ? '- [x] ' : '- [ ] '));
    const bare = line.replace(LIST_START, '');
    if (all) return bare;
    return (kind === 'tick' ? '- [ ] ' : kind === 'number' ? `${i + 1}. ` : '- ') + bare;
  }).join('\n');
  // A selection stays on the lines; a caret goes to the end of its line, ready to type.
  const after = from + changed.length;
  return { text: renumber(text.slice(0, from) + changed + text.slice(to)), start: start === end ? after : from, end: after };
}

// Numbered lines that touch are one list, counted on from its first line's number (AP-29). A blank or plain line
// ends it. Run after every change, so no number is ever fixed by hand.
export function renumber(text: string): string {
  let next = -1;
  return text.split('\n').map((line) => {
    const m = /^(\d+)\. /.exec(line);
    if (!m) return ((next = -1), line);
    if (next < 0) next = Number(m[1]);
    return `${next++}. ${line.slice(m[0].length)}`;
  }).join('\n');
}

// Enter on a list line starts the next item; in the middle of the line it splits it in two (AP-29). An empty item
// ends the list. Null: an ordinary Enter.
export function continueList(text: string, at: number): { text: string; at: number } | null {
  const from = text.lastIndexOf('\n', at - 1) + 1;
  const end = text.indexOf('\n', at);
  const line = text.slice(from, end === -1 ? text.length : end);
  const m = LIST_START.exec(line);
  if (!m || at < from + m[0].length) return null;
  if (line === m[0]) return { text: renumber(text.slice(0, from) + text.slice(at)), at: from };
  const number = /^(\d+)\. /.exec(m[0]);
  const start = number ? `${Number(number[1]) + 1}. ` : m[0].startsWith('- [') ? '- [ ] ' : '- ';
  const rest = text.slice(at).replace(/^ +/, '');
  return { text: renumber(text.slice(0, at) + '\n' + start + rest), at: at + 1 + start.length };
}

// Backspace just after a line's list mark takes the mark off, and the list renumbers (AP-29). Null: an ordinary
// Backspace.
export function unlist(text: string, at: number): { text: string; at: number } | null {
  const from = text.lastIndexOf('\n', at - 1) + 1;
  const m = LIST_START.exec(text.slice(from));
  if (!m || at !== from + m[0].length) return null;
  return { text: renumber(text.slice(0, from) + text.slice(at)), at: from };
}

// The smallest stretch that differs between two texts: from `start`, `old` characters became `added` ones.
export function changed(before: string, after: string): { start: number; old: number; added: string } {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let tail = 0;
  while (tail < before.length - start && tail < after.length - start && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  return { start, old: before.length - start - tail, added: after.slice(start, after.length - tail) };
}

/** A table's row as the same row however its columns are lined up (the wiki's grid pads every row, LM-4): what
 *  two saves are compared by (`combinePlans`), and how the box tells a table only lined up from one typed in. */
export function sameRow(line: string): string {
  if (!/^\s*\|/.test(line)) return line;
  const row = line.replace(/\s*\|\s*/g, '|').trim();
  return /^[|:-]+$/.test(row) ? row.replace(/-+/g, '-') : row; // the line under the heads: any number of dashes
}

/** The text with its tables' rows as `sameRow` reads them and no blank lines: equal when only tables were tidied. */
export const tidyKey = (text: string) => text.split('\n').filter((l) => l.trim()).map(sameRow).join('\n');
