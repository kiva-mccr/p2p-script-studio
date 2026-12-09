// Reads script.md into rows and writes it back (docs/script-format.md). What the format does not describe is kept
// as a note and written back as it was. The row's fields come from one list (lib/fields.ts): nothing here names one.
import { sensed } from './sense';
import { randomId } from './files';
import { blank, empty, ROW_FIELDS, type FieldDef, type RowFields } from './fields';

// note: text before the row's first label. more: lines after its last field under a label this copy doesn't know.
export type Row = { type: 'row'; id: string; note: string; more: string } & RowFields;
export type Section = { type: 'section'; title: string; note: string };
export type Block = Row | Section;
export type Script = {
  front: string | null; // the lines between the --- lines, kept as typed
  intro: string; // text before the first section or row
  blocks: Block[];
};
// A row as a change file holds it (lib/changes.ts): the first five fields and the note under their own keys, and any
// later field, with the lines this copy doesn't know, as they'd stand in script.md, in `more` (left out when empty).
export type RowData = Omit<Row, 'type' | 'id' | 'more'> & { more?: string };

const ROW = /^## (?!#)/;
const SECTION = /^# (?!#)/;
const ID = /<!--\s*id:\s*([a-z0-9]+)\s*-->/;
// A label this copy doesn't know: one to three words, the first with a capital, then a colon. Only looked for after
// the free-text columns (a field marked `tail`), where every line the app writes starts with a label or "- ".
const ANY_LABEL = '[A-Z][A-Za-z]*(?: [A-Za-z]+){0,2}:(?=\\s|$)';
const UNKNOWN = new RegExp(`^${ANY_LABEL}`);
const ESCAPED_ANY = new RegExp(`^\\\\(?=${ANY_LABEL}|#)`); // a backslash before any label or a heading
const TO_ESCAPE_ANY = new RegExp(`^(?=${ANY_LABEL})`, 'gm');
const MORE = 'more';
const quoted = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

type Loose = Record<string, string | string[]>; // a row while it is read or written, whatever its fields

// Reading and writing for a list of fields. The app uses one (below, ROW_FIELDS); tests make others, to show that a
// new field needs only its entry.
export function scriptFormat(fields: readonly FieldDef[]) {
  const labels = fields.map((f) => quoted(f.label)).join('|');
  const byLabel = new Map(fields.map((f) => [f.label, f]));
  const LABEL = new RegExp(`^(${labels})[ \\t]?(.*)$`);
  const ESCAPED = new RegExp(`^\\\\(${labels}|#)`);
  const TO_ESCAPE = new RegExp(`^(${labels}|#)`, 'gm');
  const later = fields.filter((f) => !f.base);

  // The lines of a row under its heading, into `row`. `from` is where reading starts: null for a row in script.md (its
  // note comes first), MORE for a change file's `more` (already past the first five fields).
  function readBody(row: Loose, lines: string[], from: null | typeof MORE): void {
    let field: FieldDef | typeof MORE | null = from;
    let text: string[] = [];
    const flush = () => {
      const value = tidy(text);
      text = [];
      if (field === null) row.note = value;
      else if (field === MORE) row.more = [row.more as string, value].filter(Boolean).join('\n\n');
      else if (field.kind === 'list') row[field.key] = listLines(value);
      else if (field.kind === 'line') row[field.key] = field.read ? field.read(value) : value.replace(/\s*\n\s*/g, ' ');
      else row[field.key] = value;
    };
    for (const line of lines) {
      const label = line.match(LABEL);
      if (label) {
        flush();
        field = byLabel.get(label[1])!;
        text = label[2] ? [label[2]] : [];
      } else if (field === MORE) text.push(line);
      else if (field?.tail && UNKNOWN.test(line)) {
        flush();
        field = MORE;
        text = [line];
      } else text.push(field?.tail && field.kind === 'text' ? line.replace(ESCAPED_ANY, '') : line.replace(ESCAPED, '$1'));
    }
    flush();
  }

  // A field as it stands in the file, or null when it is empty and left out.
  function fieldLines(row: Loose, def: FieldDef): string | null {
    const value = row[def.key] ?? empty(def);
    if (!def.always && value.length === 0) return null;
    if (def.kind === 'list') return [def.label, ...(value as string[]).map((item) => `- ${item}`)].join('\n');
    if (def.kind === 'line') return `${def.label} ${value}`;
    // A line that would read as a label or a heading gets a backslash in front (after the columns: any label at all).
    const text = (value as string).replace(TO_ESCAPE, '\\$1');
    return `${def.label}\n${def.tail ? text.replace(TO_ESCAPE_ANY, '\\') : text}`.trimEnd();
  }

  const body = (row: Loose, which: readonly FieldDef[], note: boolean): string =>
    [note ? row.note : '', ...which.map((def) => fieldLines(row, def)), row.more].filter(Boolean).join('\n\n');

  const newRow = (id: string): Row => ({ type: 'row', id, note: '', more: '', ...blank<RowFields>(fields) });

  function parse(source: string): Script {
    const lines = source.replace(/\r\n?/g, '\n').split('\n');
    let front: string | null = null;
    let i = 0;
    if (lines[0] === '---') {
      const end = lines.indexOf('---', 1);
      if (end > 0) {
        front = lines.slice(1, end).join('\n');
        i = end + 1;
      }
    }
    const script: Script = { front, intro: '', blocks: [] };
    let block: Block | null = null;
    let text: string[] = []; // the lines under the heading being read
    const flush = () => {
      if (block?.type === 'row') readBody(block as unknown as Loose, text, null);
      else {
        const value = tidy(text.map((line) => line.replace(ESCAPED, '$1')));
        if (block) block.note = value;
        else script.intro = value;
      }
      text = [];
    };
    for (; i < lines.length; i++) {
      const line = lines[i];
      if (ROW.test(line) || SECTION.test(line)) {
        flush();
        block = ROW.test(line) ? newRow(line.match(ID)?.[1] ?? '') : { type: 'section', title: line.slice(2).trim(), note: '' };
        script.blocks.push(block);
      } else text.push(line);
    }
    flush();
    return script;
  }

  function write(script: Script): string {
    const used = new Set(rows(script).map((row) => row.id).filter(Boolean));
    const parts: string[] = [];
    if (script.front !== null) parts.push(`---\n${script.front}\n---`);
    if (script.intro) parts.push(script.intro);
    let n = 0;
    for (const block of script.blocks) {
      if (block.type === 'section') {
        parts.push(`# ${block.title}`);
        if (block.note) parts.push(block.note);
        continue;
      }
      if (!block.id) used.add((block.id = newId(used)));
      parts.push(`## ${++n} <!-- id: ${block.id} -->\n${body(block as unknown as Loose, fields, true)}`);
    }
    return parts.join('\n\n') + '\n';
  }

  // A row for a change file, and back. A key the file leaves out reads as that field's empty value (a change file
  // from before the field existed), so nothing has to know which fields are new.
  function toData(row: Row): RowData {
    const loose = row as unknown as Loose;
    const more = body(loose, later, false);
    const data: Loose = Object.fromEntries(fields.filter((f) => f.base).map((f) => [f.key, copy(loose[f.key] ?? empty(f))]));
    data.note = row.note;
    if (more) data.more = more;
    return data as unknown as RowData;
  }

  function fromData(id: string, data: RowData): Row {
    const row = newRow(id) as unknown as Loose;
    const held = data as unknown as Partial<Loose>;
    for (const f of fields) if (f.base && held[f.key] !== undefined) row[f.key] = copy(held[f.key]!);
    row.note = data.note ?? '';
    if (data.more) readBody(row, data.more.split('\n'), MORE);
    return row as unknown as Row;
  }

  return { parse, write, toData, fromData, newRow };
}

const FORMAT = scriptFormat(ROW_FIELDS);
export const parseScript = sensed('parseScript', FORMAT.parse, (text) => ({ chars: text.length }));
export const writeScript = sensed('writeScript', FORMAT.write, (script) => ({ blocks: script.blocks.length }));
export const rowData = FORMAT.toData;
export const rowFrom = FORMAT.fromData;
// A row with nothing in it; with no id, it gets one when the script is written.
export const blankRow = (id = ''): Row => FORMAT.newRow(id);

export function rows(script: Script): Row[] {
  return script.blocks.filter((block): block is Row => block.type === 'row');
}

export function emptyRow(script: Script): Row {
  return blankRow(newId(new Set(rows(script).map((row) => row.id))));
}

const copy = (value: string | string[]) => (Array.isArray(value) ? [...value] : value);

// The paragraphs of pasted text, one per line, blank lines and spaces around them dropped (AP-13: a draft from
// Word comes as one line per paragraph, sometimes with blank lines between).
export function paragraphs(text: string): string[] {
  return text.split(/\r\n|\r|\n|\u2029/).map((line) => line.trim()).filter(Boolean);
}

// Five lower-case letters and digits, unique in the script.
export function newId(used: Set<string>): string {
  for (;;) {
    const id = randomId(5);
    if (!used.has(id)) return id;
  }
}

// --- Front matter: a few `key: value` lines. Only the keys the app uses are read; the rest stay as typed. ---

export function frontValue(front: string | null, key: string): string {
  const line = (front ?? '').split('\n').find((l) => l.startsWith(key + ':'));
  return line ? unquote(line.slice(key.length + 1).trim()) : '';
}

export function setFrontValue(front: string | null, key: string, value: string): string {
  const lines = front === null || front === '' ? [] : front.split('\n');
  const at = lines.findIndex((l) => l.startsWith(key + ':'));
  const line = `${key}: ${value}`;
  if (at >= 0) lines[at] = line;
  else lines.push(line);
  return lines.join('\n');
}

export function frontList(front: string | null, key: string): string[] {
  const value = frontValue(front, key).replace(/^\[|\]$/g, '');
  return value.split(',').map((v) => unquote(v.trim())).filter(Boolean);
}

// Adds a name to `authors` if it is not there yet.
export function withAuthor(script: Script, name: string): Script {
  const authors = frontList(script.front, 'authors');
  if (!name || authors.includes(name)) return script;
  return { ...script, front: setFrontValue(script.front, 'authors', `[${[...authors, name].join(', ')}]`) };
}

// --- A row's Files lines: a path, a [name](link), or plain words. ---

export type FileRef = { kind: 'path' | 'link' | 'words'; label: string; target: string };

// A file added only for the storyboard timeline (SB-1) ends " (timeline)"; Files shows it minimised.
const TIMELINE_ONLY = /\s+\(timeline\)$/;
// A picture's credit (AP-8): a citation's tag after the file, before " (timeline)": `- assets/leaf.jpg [@okafor-leaf]`.
const CREDIT = / ?\[@[^\]\n]+\]/g;
const EDIT = / \(edit: [^)\n]*\)/; // a video's edit (AS-5, lib/clipedit.ts)
export const timelineOnly = (line: string): boolean => TIMELINE_ONLY.test(line.replace(CREDIT, ''));
export const markTimelineOnly = (line: string): string => (timelineOnly(line) ? line : `${line} (timeline)`);

// A row's Files with `line` added, unless the row already has that file or link (AS-4: adding a file already in
// assets/ gives its line, which the row may have).
export function withLine(files: string[], line: string): string[] {
  const ref = readFileRef(line.trim());
  const same = (l: string) => { const r = readFileRef(l.trim()); return r.kind === ref.kind && r.kind !== 'words' && r.target === ref.target; };
  return files.some(same) ? files : [...files, line];
}

export function readFileRef(line: string): FileRef {
  line = line.replace(CREDIT, '').replace(TIMELINE_ONLY, '').replace(EDIT, '').trim();
  // Only web addresses are links (SE-3): javascript:, data: and the like stay words, never a link that runs.
  const link = line.match(/^\[([^\]]*)\]\((https?:\/\/\S+)\)$/i);
  if (link) return { kind: 'link', label: link[1] || link[2], target: link[2] };
  if (/^https?:\/\//i.test(line)) return { kind: 'link', label: line, target: line };
  if (/^[^\s]+\.[A-Za-z0-9]{1,5}$/.test(line) || line.startsWith('assets/')) {
    return { kind: 'path', label: line.split('/').at(-1)!, target: line };
  }
  return { kind: 'words', label: line, target: '' };
}

function listLines(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.replace(/^\s*[-*]\s+/, '').trim())
    .filter(Boolean);
}

// Drops blank lines at both ends.
function tidy(lines: string[]): string {
  return lines.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
}

function unquote(value: string): string {
  return value.replace(/^(["'])(.*)\1$/, '$2');
}
