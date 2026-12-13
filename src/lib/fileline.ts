// One reader and writer for a row's Files line (CR-1, part 2): a path, a [name](link) or plain words, then its
// options, each in brackets after it: `- assets/drone.mp4 (edit: 0:03 to 0:12) [@okafor-leaf] (timeline)`.
// The options are one list, as a row's fields are (lib/fields.ts): reading a line, taking an option out and putting
// one in all loop over it, so a new option is one entry here.

export type FileRef = { kind: 'path' | 'link' | 'words'; label: string; target: string };

// `find` is how the option reads on a line (its value is the first group; none: it is there or not), `all` takes
// every one off, `before` is where an option earlier in the list is put (in front of this one), `write` is how it
// is written. The order here is the order on the line.
type OptionDef = { key: string; find: RegExp; all: RegExp; before: RegExp; write: (value: string) => string };
const def = <K extends string>(key: K, o: Omit<OptionDef, 'key'>) => ({ key, ...o });
export const FILE_OPTIONS = [
  // A video's edit (AS-5, lib/clipedit.ts), right after the file.
  def('edit', { find: / \(edit: ([^)\n]*)\)/, all: / \(edit: [^)\n]*\)/, before: / \(edit: [^)\n]*\)/, write: (v) => ` (edit: ${v})` }),
  // A picture's credit (AP-8): a citation's tag.
  def('credit', { find: / ?\[@([^\]\n]+)\]/, all: / ?\[@[^\]\n]+\]/g, before: / \[@[^\]\n]+\]/, write: (v) => ` [@${v}]` }),
  // A file added only for the storyboard timeline (SB-1): always last; Files shows it minimised.
  def('timeline', { find: /\s+\(timeline\)$/, all: /\s+\(timeline\)$/, before: / \(timeline\)$/, write: () => ' (timeline)' }),
] as const;
export type FileOption = (typeof FILE_OPTIONS)[number]['key'];
const OPTIONS: readonly OptionDef[] = FILE_OPTIONS;
const option = (key: FileOption) => OPTIONS.findIndex((o) => o.key === key);
const [EDIT, CREDIT, TIMELINE] = OPTIONS;

// An option this copy of the app doesn't know, from a newer one: "(word: anything)" at the end of a file's line.
const NEWER = /\s+\([a-z][a-z ]{0,30}: [^)\n]*\)$/;

// The line without its options: the file, link or words alone. Credits first, then " (timeline)" (it counts only at
// the end), then the edit: the order every copy of the app has read in.
function bare(line: string): string {
  const known = line.replace(CREDIT.all, '').replace(TIMELINE.all, '').replace(EDIT.all, '').trim();
  let rest = known;
  while (NEWER.test(rest)) rest = rest.replace(NEWER, '');
  // Only a file or a link has options: words that end in brackets stay as typed.
  return rest !== known && refOf(rest).kind !== 'words' ? rest : known;
}

function refOf(line: string): FileRef {
  // Only web addresses are links (SE-3): javascript:, data: and the like stay words, never a link that runs.
  const link = line.match(/^\[([^\]]*)\]\((https?:\/\/\S+)\)$/i);
  if (link) return { kind: 'link', label: link[1] || link[2], target: link[2] };
  if (/^https?:\/\//i.test(line)) return { kind: 'link', label: line, target: line };
  if (/^[^\s]+\.[A-Za-z0-9]{1,5}$/.test(line) || line.startsWith('assets/')) {
    return { kind: 'path', label: line.split('/').at(-1)!, target: line };
  }
  return { kind: 'words', label: line, target: '' };
}

export const readFileRef = (line: string): FileRef => refOf(bare(line));

// An option's value on a line: its text ('' for one with no value, like timeline), or null when it isn't there.
export function fileOption(line: string, key: FileOption): string | null {
  const o = OPTIONS[option(key)];
  const m = (o === TIMELINE ? line.replace(CREDIT.all, '') : line).match(o.find);
  return m ? m[1]?.trim() ?? '' : null;
}

// The line with an option set (null: taken off), everything else on it left as it is. It goes in its place: after
// the options before it in the list, in front of those after it.
export function setFileOption(line: string, key: FileOption, value: string | null): string {
  const i = option(key);
  const rest = line.replace(OPTIONS[i].all, '');
  if (value === null) return rest;
  const at = Math.min(...OPTIONS.slice(i + 1).map((o) => rest.search(o.before)).filter((n) => n >= 0), rest.length);
  return rest.slice(0, at) + OPTIONS[i].write(value) + rest.slice(at);
}

// Everything a line says, read once.
export function readFileLine(line: string): { ref: FileRef; edit: string | null; credit: string | null; timeline: boolean } {
  return { ref: readFileRef(line), edit: fileOption(line, 'edit'), credit: fileOption(line, 'credit'), timeline: timelineOnly(line) };
}

export const timelineOnly = (line: string): boolean => fileOption(line, 'timeline') !== null;
export const markTimelineOnly = (line: string): string => (timelineOnly(line) ? line : `${line} (timeline)`);

// A row's Files with `line` added, unless the row already has that file or link (AS-4: adding a file already in
// assets/ gives its line, which the row may have).
export function withLine(files: string[], line: string): string[] {
  const ref = readFileRef(line.trim());
  const same = (l: string) => { const r = readFileRef(l.trim()); return r.kind === ref.kind && r.kind !== 'words' && r.target === ref.target; };
  return files.some(same) ? files : [...files, line];
}

// AP-23: a link's line with a name (and, when given, a new address), its options kept: `[name](link)`, or the bare
// link when the name is empty. Brackets in a name become round ones, so the line still reads as a link.
export function namedLink(line: string, name: string, link?: string): string {
  const ref = readFileRef(line.trim());
  if (ref.kind !== 'link') return line;
  const target = link && /^https?:\/\/\S+$/i.test(link.trim()) ? link.trim() : ref.target;
  const clean = name.replace(/\s+/g, ' ').replace(/\[/g, '(').replace(/\]/g, ')').trim();
  const own = bare(line.trim());
  const rest = line.trim().startsWith(own) ? line.trim().slice(own.length) : '';
  return (clean ? `[${clean}](${target})` : target) + rest;
}

// A placeholder's line with new words, its options kept (a credit, " (timeline)"). Empty words change nothing: × removes.
export function namedWords(line: string, words: string): string {
  if (readFileRef(line.trim()).kind !== 'words') return line;
  const clean = words.replace(/\s+/g, ' ').trim();
  if (!clean) return line;
  const own = bare(line.trim());
  const rest = line.trim().startsWith(own) ? line.trim().slice(own.length) : '';
  return clean + rest;
}

// AP-23: the site a link goes to, without "www.", and a link with no name as shown: no https:// or www., site first.
export function linkSite(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./i, '');
  } catch {
    return link;
  }
}
export const shortLink = (link: string): string => link.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');

// WK-1: a Files line that shows assets/`old`, showing assets/`next` in its place with its options kept; null for any
// other line.
export function swapOnLine(line: string, old: string, next: string): string | null {
  const ref = readFileRef(line.trim());
  if (ref.kind !== 'path' || ref.target !== `assets/${old}`) return null;
  return line.replace(ref.target, () => `assets/${next}`);
}
