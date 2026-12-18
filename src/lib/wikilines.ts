// A wiki page read line by line (AP-69): its front matter, its title, and the files it shows on lines of their own.
// Small and without marked, as the start-up reads titles and swaps files (lib/wiki.ts, lib/sources.svelte.ts);
// lib/wikitext.ts draws the page.

const EMBED = /^!\[\[([^\]\n/\\]+)\]\]$/; // a file name only, never a path
const PICTURE = /^!\[([^\]\n]*)\]\((?:assets\/)?([^)\s/\\]+)\)$/; // ![words](assets/name.png): the usual Markdown way

/** The file a line shows on its own (`![[name]]` or `![words](assets/name)`), else null. */
export function fileOf(line: string): { file: string; alt: string } | null {
  const t = line.trim();
  const embed = EMBED.exec(t);
  if (embed) return { file: embed[1].trim(), alt: '' };
  const picture = PICTURE.exec(t);
  return picture ? { file: picture[2], alt: picture[1] } : null;
}

/** The front matter (a source's fields) taken off. */
export function bodyOf(text: string): string {
  return text.replace(/\r\n?/g, '\n').replace(/^---\n[\s\S]*?\n---\n?/, '');
}

/** For each line, the file it shows on its own outside code (`![[name]]`, `![words](assets/name)`), else null: the one
 * reading `pageChunks`, `embedsOf` (lib/wikitext.ts) and `swapFile` share. */
export function filesOn(lines: string[]): ({ file: string; alt: string } | null)[] {
  let fence = ''; // the open code fence, closed only by one of its kind at least as long (CommonMark's rule, as marked)
  return lines.map((line) => {
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (f && (fence ? f[0] === fence[0] && f.length >= fence.length && !line.trim().slice(f.length) : !(f[0] === '`' && line.slice(line.indexOf(f) + f.length).includes('`')))) {
      fence = fence ? '' : f;
      return null;
    }
    return fence ? null : fileOf(line);
  });
}

/** A page's title: its first line's `# heading`, else its file's name (a page written outside the app). */
export function titleOf(text: string, name: string): string {
  return /^\s*#\s+(.+?)\s*#*\s*(?:\n|$)/.exec(bodyOf(text))?.[1].trim() || name;
}

/** The page with every line that shows the file `old` showing `next` instead (WK-1, Replace by swapping): only a
 * line of its own outside front matter and code, as the page shows files. Written the way it was, unless the new
 * name has a space (a copy's always has: "chart 2.png"), which `![words](assets/name)` can't hold: then `![[name]]`. */
export function swapFile(text: string, old: string, next: string): string {
  const lines = text.split('\n');
  const body = lines.length - bodyOf(text).split('\n').length; // the front matter's lines, never a file
  const shown = filesOn(lines);
  return lines.map((line, i) => {
    if (i < body || shown[i]?.file !== old) return line;
    const t = line.trim();
    const picture = PICTURE.exec(t);
    return line.replace(t, () => (picture && !/\s/.test(next) ? `![${picture[1]}](${t.includes('](assets/') ? 'assets/' : ''}${next})` : `![[${next}]]`));
  }).join('\n');
}
