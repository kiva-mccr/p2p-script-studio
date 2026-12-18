// A wiki page's Markdown shown as HTML (AP-69). marked (SM-3) reads the page's blocks: headings, paragraphs, lists
// (nested too), tick boxes, quotes, code, tables, rules. The words in them are ours: the field marks of lib/format.ts
// and links between pages ([[Page]], [[Page#Heading]], [[Page|words]]), so the wiki reads like a script's cells.
// marked never writes HTML here: we draw its blocks ourselves and escape everything else, as wiki files are untrusted
// (SE-3). A file on a line of its own (![[picture.png]], ![[calculator.html]]) is its own piece (`pageChunks`),
// which the page fills from the folder. Reading titles and files is lib/wikilines.ts, kept free of marked.

import { Marked, type Token, type Tokens } from 'marked';
import { toHtml } from './format';
import { bodyOf, filesOn } from './wikilines';

export { swapFile, titleOf } from './wikilines';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const LINK = /\[\[([^\]\n|#]+)(?:#([^\]\n|]+))?(?:\|([^\]\n]+))?\]\]/g;
export const RUNS = /\.html?$/i;

/** One line's words: the field marks, and links to other pages. */
function inline(text: string): string {
  let out = '';
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, page, heading, words] = m;
    out += toHtml(text.slice(last, m.index));
    const title = page.trim();
    const shown = words?.trim() || (heading ? `${title} › ${heading.trim()}` : title);
    out += `<a href="#" class="page" data-page="${esc(title)}"${heading ? ` data-heading="${esc(heading.trim())}"` : ''}>${esc(shown)}</a>`;
    last = m.index + whole.length;
  }
  return out + toHtml(text.slice(last));
}

/** Lines of words, a line break between them. */
const lineByLine = (text: string) => text.split('\n').map((l) => inline(l.trim())).join('<br>');

// Text indented four spaces is words, as before SM-3 (pasted notes are often indented), not code: only ``` is code.
const md = new Marked({ gfm: true, tokenizer: { code: (src) => (/^ {4}|^\t/.test(src) ? undefined : false) } });

// Deeper than this, a page is shown as plain lines: marked reads nesting by recursion, so a stranger's page of
// thousands of `>` or list levels would run out of stack or take seconds (found by the fresh-eyes review).
const DEEP = /^(?:[ \t]{48}|\s*(?:(?:>|[-*+]|\d+[.)])[ \t]*){12})/m;

/** marked's blocks drawn by us: every word through `inline` or `esc`, never marked's own HTML. */
function draw(tokens: Token[]): string {
  return tokens.map((t) => {
    switch (t.type) {
      case 'heading': { // the page's title is the panel's h2, so headings drop a level
        const level = Math.min(t.depth + 1, 6);
        return `<h${level} data-heading="${esc(t.text)}">${inline(t.text)}</h${level}>`;
      }
      case 'code': return `<pre><code>${esc(t.text)}</code></pre>`;
      case 'blockquote': {
        const q = t as Tokens.Blockquote;
        return `<blockquote>${q.tokens.length === 1 && q.tokens[0].type === 'paragraph' ? lineByLine(q.tokens[0].text) : draw(q.tokens)}</blockquote>`;
      }
      case 'list': {
        const l = t as Tokens.List;
        const tag = l.ordered ? 'ol' : 'ul';
        const start = l.ordered && l.start !== '' && l.start !== 1 ? ` start="${Number(l.start)}"` : '';
        return `<${tag}${start}>${l.items.map(item).join('')}</${tag}>`;
      }
      case 'table': {
        const tb = t as Tokens.Table;
        const cell = (c: Tokens.TableCell, tag: string) => `<${tag}${c.align ? ` align="${c.align}"` : ''}>${inline(c.text)}</${tag}>`;
        return `<table><thead><tr>${tb.header.map((c) => cell(c, 'th')).join('')}</tr></thead>`
          + `<tbody>${tb.rows.map((r) => `<tr>${r.map((c) => cell(c, 'td')).join('')}</tr>`).join('')}</tbody></table>`;
      }
      case 'hr': return '<hr>';
      case 'text': return lineByLine(t.text); // a tight list item's words
      case 'space': case 'checkbox': return '';
      case 'paragraph': return `<p>${lineByLine(t.text)}</p>`; // text, not raw: a loose tick item's raw keeps its [ ]
      default: return `<p>${lineByLine(t.raw.trim())}</p>`; // HTML or a link's definition: as words
    }
  }).filter(Boolean).join('\n');
}

function item(i: Tokens.ListItem): string {
  // A loose tick item's first words are a paragraph that still starts "[ ] ": drawn as a tight item's words instead.
  const first = i.tokens.findIndex((t) => t.type === 'paragraph' || t.type === 'text');
  const body = draw(i.task && first >= 0
    ? i.tokens.map((t, n) => (n === first ? { type: 'text', raw: t.raw, text: (t as Tokens.Text).text.replace(/^\[[ xX]\][ \t]*/, '') } : t))
    : i.tokens);
  return i.task
    ? `<li class="tick"><input type="checkbox" disabled${i.checked ? ' checked' : ''} aria-label="${i.checked ? 'Done' : 'To do'}"> ${body}</li>`
    : `<li>${body}</li>`;
}

/** The files a page embeds or shows, by name (for "runs" and the asset browser). */
export function embedsOf(text: string): string[] {
  return filesOn(bodyOf(text).split('\n')).flatMap((f) => (f ? [f.file] : []));
}

// A page in pieces: HTML, or a file the page shows (a picture, or a calculator that runs), filled from the folder.
export type Chunk = { html: string } | { file: string; alt: string };

/** The whole page, in pieces: the words between files are read by marked on their own, so a file always ends the
 * list, quote or paragraph above it, as it did before SM-3. */
export function pageChunks(text: string): Chunk[] {
  const lines = bodyOf(text).split('\n');
  const chunks: Chunk[] = [];
  let from = 0;
  const words = (to: number) => {
    const part = lines.slice(from, to).join('\n');
    const html = DEEP.test(part) ? part.split(/\n\s*\n/).filter((p) => p.trim()).map((p) => `<p>${lineByLine(p.trim())}</p>`).join('\n') : draw(md.lexer(part));
    if (html) chunks.push({ html });
  };
  filesOn(lines).forEach((f, i) => {
    if (!f) return;
    words(i);
    chunks.push(f);
    from = i + 1;
  });
  words(lines.length);
  return chunks;
}

/** Words to search a page by: its text without marks. */
export function searchText(text: string): string {
  return bodyOf(text).replace(/[#*_~`>[\]|!]/g, ' ').replace(/\s+/g, ' ').toLowerCase();
}

/** The pages a page links to, by the title or path written in its [[ ]]. */
export function linksOf(text: string): string[] {
  return [...new Set([...bodyOf(text).matchAll(LINK)].map((m) => m[1].trim()))];
}

/** The page without a first "# Title" that only repeats its title (the panel shows the title already). */
export function withoutTitle(text: string, title: string): string {
  const body = bodyOf(text);
  const m = /^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/.exec(body);
  return m && m[1].trim().toLowerCase() === title.trim().toLowerCase() ? body.slice(m[0].length) : text;
}
