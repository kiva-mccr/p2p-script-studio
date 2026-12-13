// A wiki page's Markdown shown as HTML (AP-69): headings, paragraphs, lists, tick boxes, quotes, code, the field marks
// of lib/format.ts, links between pages ([[Page]], [[Page#Heading]], [[Page|words]]) and embedded files on a line of
// their own (![[picture.png]], ![[calculator.html]]). Everything else is escaped: wiki files are untrusted (SE-3).
// Pictures and embeds come out as their own pieces (`pageChunks`), which the page fills from the folder.

import { toHtml } from './format';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const LINK = /\[\[([^\]\n|#]+)(?:#([^\]\n|]+))?(?:\|([^\]\n]+))?\]\]/g;
const EMBED = /^!\[\[([^\]\n/\\]+)\]\]$/; // a file name only, never a path
const PICTURE = /^!\[([^\]\n]*)\]\((?:assets\/)?([^)\s/\\]+)\)$/; // ![words](assets/name.png): the usual Markdown way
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

/** The front matter (a source's fields) taken off. */
function bodyOf(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---\n?/, '');
}

/** The files a page embeds or shows, by name (for "runs" and the asset browser). */
export function embedsOf(text: string): string[] {
  return bodyOf(text).split('\n').map((l) => l.trim()).flatMap((l) => {
    const m = EMBED.exec(l) ?? PICTURE.exec(l);
    return m ? [EMBED.test(l) ? m[1].trim() : m[2]] : [];
  });
}

// A page in pieces: HTML, or a file the page shows (a picture, or a calculator that runs), filled from the folder.
export type Chunk = { html: string } | { file: string; alt: string };

/** The whole page, in pieces. */
export function pageChunks(text: string): Chunk[] {
  const lines = bodyOf(text).split('\n');
  const chunks: Chunk[] = [];
  let out: string[] = [];
  let para: string[] = [];
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null;
  let quote: string[] = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    if (list) out.push(`<${list.tag}>${list.items.join('')}</${list.tag}>`);
    if (quote.length) out.push(`<blockquote>${quote.map(inline).join('<br>')}</blockquote>`);
    para = [];
    list = null;
    quote = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (/^```/.test(t)) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) code.push(lines[i]);
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    if (!t) { flush(); continue; }
    const heading = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(t);
    if (heading) {
      flush();
      const level = Math.min(heading[1].length + 1, 6); // the page's title is the panel's h2
      out.push(`<h${level} data-heading="${esc(heading[2])}">${inline(heading[2])}</h${level}>`);
      continue;
    }
    const embed = EMBED.exec(t);
    const picture = PICTURE.exec(t);
    if (embed || picture) {
      flush();
      const name = embed ? embed[1].trim() : picture![2];
      const alt = picture ? picture[1] : '';
      if (out.length) chunks.push({ html: out.join('\n') });
      out = [];
      chunks.push({ file: name, alt });
      continue;
    }
    if (/^>\s?/.test(t)) {
      if (para.length || list) flush();
      quote.push(t.replace(/^>\s?/, ''));
      continue;
    }
    const item = /^(?:([-*])|(\d+)[.)])\s+(.*)$/.exec(t);
    if (item) {
      if (para.length || quote.length) flush();
      const tag = item[1] ? 'ul' : 'ol';
      if (list && list.tag !== tag) flush();
      list ??= { tag, items: [] };
      const tick = /^\[([ xX])\]\s+(.*)$/.exec(item[3]);
      list.items.push(tick
        ? `<li class="tick"><input type="checkbox" disabled${tick[1] !== ' ' ? ' checked' : ''} aria-label="${tick[1] !== ' ' ? 'Done' : 'To do'}"> ${inline(tick[2])}</li>`
        : `<li>${inline(item[3])}</li>`);
      continue;
    }
    if (list || quote.length) flush();
    para.push(t);
  }
  flush();
  if (out.length) chunks.push({ html: out.join('\n') });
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

/** A page's title: its first line's `# heading`, else its file's name (a page written outside the app). */
export function titleOf(text: string, name: string): string {
  return /^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/.exec(bodyOf(text))?.[1].trim() || name;
}

/** The page without a first "# Title" that only repeats its title (the panel shows the title already). */
export function withoutTitle(text: string, title: string): string {
  const body = bodyOf(text);
  const m = /^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/.exec(body);
  return m && m[1].trim().toLowerCase() === title.trim().toLowerCase() ? body.slice(m[0].length) : text;
}

/** The page with every line that shows the file `old` showing `next` instead (WK-1, Replace by swapping): only a
 * line of its own outside front matter and code, as the page shows files. Written the way it was, unless the new
 * name has a space (a copy's always has: "chart 2.png"), which `![words](assets/name)` can't hold: then `![[name]]`. */
export function swapFile(text: string, old: string, next: string): string {
  const lines = text.split('\n');
  const body = lines.length - bodyOf(text).split('\n').length; // the front matter's lines, never a file
  let code = false;
  return lines.map((line, i) => {
    const t = line.trim();
    if (i < body) return line;
    if (/^(```|~~~)/.test(t)) return (code = !code), line;
    if (code) return line;
    const shown = EMBED.exec(t)?.[1].trim() ?? PICTURE.exec(t)?.[2];
    if (shown !== old) return line;
    const picture = PICTURE.exec(t);
    return line.replace(t, () => (picture && !/\s/.test(next) ? `![${picture[1]}](${t.includes('](assets/') ? 'assets/' : ''}${next})` : `![[${next}]]`));
  }).join('\n');
}
