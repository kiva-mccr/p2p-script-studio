// Citations (AP-8): a source is cited by a tag in a field, `[@how-leaves]`, after the words it backs; a wiki page by
// `[@wiki/Style guide]`. Sources are kept once for the whole team in the wiki (`wiki/sources/<key>.md`, see
// docs/wiki.md), so every script can reuse them. Pure: reading and writing the files is lib/sources.svelte.ts.

import { perRow } from './rowmemo';
import { rows, type Row, type Script } from './script';

export type Source = {
  key: string; // the file's name without .md: how scripts point to it
  title: string;
  author: string; // people, "Ana Lima and Sam Okafor"; an organisation goes in publisher
  publisher: string;
  link: string;
  date: string; // as typed: "2023", "2023-04-12"
  excerpt: string; // the words that back the claim
  picture: string; // an excerpt as a picture: a file beside the source in wiki/sources/, or ''
  note: string; // a page, a timecode, why it's trusted
  body: string; // anything else on the page (the wiki's own notes), kept as it is
};
export type WikiPage = { key: string; title: string; start: string }; // key: "wiki/Style guide"
export type Mark = 'number' | 'author-year';
export type Style = 'apa' | 'mla' | 'chicago' | 'plain';
export type CiteSettings = { mark: Mark; style: Style };
export const DEFAULT_SETTINGS: CiteSettings = { mark: 'number', style: 'apa' };
export const STYLES: { style: Style; name: string }[] = [
  { style: 'apa', name: 'APA 7' },
  { style: 'mla', name: 'MLA 9' },
  { style: 'chicago', name: 'Chicago' },
  { style: 'plain', name: 'Plain' },
];

// A tag with the space before it (the mark is drawn against the word: "factory.[1]").
const CITE = / ?\[@([^\]\n]+)\]/g;
export const tag = (key: string) => `[@${key}]`;
export const isPage = (key: string) => key.startsWith('wiki/');

// The text without its citations: what is read aloud, counted, timed and exported (never a citation).
export function uncite(text: string): string {
  return text.replace(CITE, '');
}

// The keys cited in a text, in order (repeats kept).
export function citedIn(text: string): string[] {
  return [...text.matchAll(CITE)].map((m) => m[1].trim());
}

// The keys a row cites, in order, kept with the row (CR-3, lib/rowmemo.ts).
const rowCited = perRow(
  (row: Row) => [row.dialogue, row.onScreen, ...row.files].flatMap(citedIn),
  (row) => [row.dialogue, row.onScreen, row.files.join('\n')],
);

// Every key the script cites, in order of first use: Dialogue, On screen, then Files, row by row.
export function citeOrder(script: Script, keep: (key: string) => boolean = () => true): string[] {
  const seen = new Set<string>();
  for (const row of rows(script)) for (const key of rowCited(row)) if (keep(key)) seen.add(key);
  return [...seen];
}

// Whether a row cites anything (clears its "Needs a source" flag).
export function rowCites(row: { dialogue: string; onScreen: string; files: string[] }): boolean {
  return [row.dialogue, row.onScreen, ...row.files].some((t) => citedIn(t).length > 0);
}

// The mark drawn for a key: "[1]" (its place in `order`), or "[Lima, 2023]". "[?]" for a key no longer in the wiki.
export function markFor(key: string, order: string[], settings: CiteSettings, find: (key: string) => Source | WikiPage | undefined): string {
  const found = find(key);
  if (settings.mark === 'number') {
    const n = order.indexOf(key);
    return found && n >= 0 ? `[${n + 1}]` : '[?]';
  }
  if (!found) return '[?]';
  if (!('author' in found)) return `[${found.title}]`;
  return `[${shortWho(found)}, ${year(found.date)}]`;
}

function shortWho(s: Source): string {
  const people = authors(s.author);
  if (!people.length) return s.publisher || s.title;
  const last = (p: Name) => p.last;
  if (people.length === 1) return last(people[0]);
  if (people.length === 2) return `${last(people[0])} and ${last(people[1])}`;
  return `${last(people[0])} et al.`;
}

export function year(date: string): string {
  return date.match(/\d{4}/)?.[0] ?? 'n.d.';
}

// --- People's names, for the styles: "Ana Lima and Sam Okafor", "Lima, Ana; Okafor, Sam". ---

type Name = { first: string; last: string };
export function authors(text: string): Name[] {
  return text
    .split(/\s*(?:;|&|\band\b)\s*/)
    .map((n) => n.trim())
    .filter(Boolean)
    .map((n) => {
      if (n.includes(',')) {
        const [last, ...first] = n.split(',');
        return { first: first.join(',').trim(), last: last.trim() };
      }
      const words = n.split(/\s+/);
      return { first: words.slice(0, -1).join(' '), last: words.at(-1)! };
    });
}
const initials = (first: string) => first.split(/[\s-]+/).filter(Boolean).map((w) => `${w[0].toUpperCase()}.`).join(' ');
const listed = (names: string[], and: string) =>
  names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')}${names.length > 2 ? ',' : ''} ${and} ${names.at(-1)}`;

// --- One entry of the Sources list, as HTML (escaped): the title in italics, the link a link. ---

export function entry(s: Source, style: Style): string {
  const people = authors(s.author);
  const title = `<i>${esc(s.title || s.key)}</i>`;
  const link = /^https?:\/\//i.test(s.link) ? `<a href="${esc(s.link)}" target="_blank" rel="noopener">${esc(s.link)}</a>` : esc(s.link);
  const y = year(s.date);
  const join = (parts: string[], sep: string) => parts.filter(Boolean).join(sep);
  // A full stop after a part unless it already ends in one (looked for inside a closing </i> or </a>).
  const dot = (t: string) => {
    let end = t;
    while (end.endsWith('</i>') || end.endsWith('</a>')) end = end.slice(0, -4);
    return t && !/[.?!]$/.test(end) ? `${t}.` : t;
  };
  if (style === 'apa') {
    const who = people.length
      ? esc(listed(people.slice(0, 20).map((p) => (p.first ? `${p.last}, ${initials(p.first)}` : p.last)), '&'))
      : esc(s.publisher);
    return join([who && dot(who), `(${y}).`, dot(title), people.length && s.publisher ? dot(esc(s.publisher)) : '', link], ' ');
  }
  if (style === 'mla') {
    const who = people.length > 2 ? `${people[0].last}, ${people[0].first}, et al`
      : people.length === 2 ? `${people[0].last}, ${people[0].first}, and ${people[1].first} ${people[1].last}`.trim()
      : people.length ? join([people[0].last, people[0].first], ', ') : '';
    return join([who && dot(esc(who)), dot(title), dot(join([esc(s.publisher), esc(s.date), link], ', '))], ' ');
  }
  if (style === 'chicago') {
    const who = people.length
      ? listed(people.map((p, i) => (i === 0 ? join([p.last, p.first], ', ') : `${p.first} ${p.last}`.trim())), 'and')
      : s.publisher;
    return join([who && dot(esc(who)), `${y}.`, dot(title), people.length && s.publisher ? dot(esc(s.publisher)) : '', link && dot(link)], ' ');
  }
  return dot(join([esc(s.author), title, esc(s.publisher), esc(s.date), link], ', '));
}

// --- A source's file: front matter (one line each), the excerpt as a quote, then the page's own notes. ---

const FIELDS = ['title', 'author', 'publisher', 'link', 'date', 'note', 'picture'] as const;

export function readSource(key: string, text: string): Source {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const s: Source = { key, title: '', author: '', publisher: '', link: '', date: '', excerpt: '', picture: '', note: '', body: '' };
  let i = 0;
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end > 0) {
      for (const line of lines.slice(1, end)) {
        const m = /^([a-z]+):\s?(.*)$/.exec(line);
        if (m && (FIELDS as readonly string[]).includes(m[1])) s[m[1] as (typeof FIELDS)[number]] = unquote(m[2].trim());
      }
      i = end + 1;
    }
  }
  const rest = lines.slice(i);
  while (rest.length && !rest[0].trim()) rest.shift();
  const quote: string[] = [];
  while (rest.length && /^>/.test(rest[0])) quote.push(rest.shift()!.replace(/^> ?/, ''));
  s.excerpt = quote.join('\n').trim();
  s.body = rest.join('\n').trim();
  return s;
}

export function writeSource(s: Source): string {
  const front = FIELDS.filter((f) => s[f].trim()).map((f) => `${f}: ${oneLine(s[f])}`);
  const quote = s.excerpt.trim() ? s.excerpt.trim().split('\n').map((l) => `> ${l}`.trimEnd()).join('\n') : '';
  return [`---\n${front.join('\n')}\n---`, quote, s.body.trim()].filter(Boolean).join('\n\n') + '\n';
}

// A new source's key from its title: "How Leaves Make Food" → "how-leaves-make-food"; never one already used.
export function keyFor(title: string, used: Set<string>, none = 'source'): string {
  const base = title.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || none;
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}-${n}`;
  return key;
}

// The sources and pages a search finds: every word in the title, people, publisher or note (or a page's title and start).
export function search<T extends Source | WikiPage>(list: T[], query: string): T[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const text = (x: T) => ('author' in x ? [x.title, x.author, x.publisher, x.note, x.excerpt, x.key] : [x.title, x.start]).join(' ').toLowerCase();
  return list.filter((x) => words.every((w) => text(x).includes(w)));
}

const oneLine = (t: string) => t.replace(/\s*\n\s*/g, ' ').trim();
const unquote = (v: string) => v.replace(/^(["'])(.*)\1$/, '$2');
function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// What a field needs to show and add citations (Write; Review shows them without the editing).
export type CiteKit = {
  label: (key: string) => string | null; // the mark drawn for a key ("[1]")
  find: (key: string) => Source | WikiPage | undefined;
  root: FileSystemDirectoryHandle;
};
