// Reads script.md into rows and writes it back (docs/script-format.md). What the format does not describe is kept
// as a note and written back as it was. The row's fields come from one list (lib/fields.ts): nothing here names one.
import { sensed } from './sense';
import { randomId } from './files';
import { nowNamed } from './renamed';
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
    const { front, after } = frontLines(lines);
    let i = after;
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

// Gives an id to every row with none, and a new one to a row whose id an earlier row has (KP-22: a row copied by
// hand, or a file with a row twice, blanked Write: its lists are keyed by row id). Ids are given when a script is
// loaded, never when it is written. A repeated id's new one comes from the id and which copy it is, so every
// computer that opens the file gives the same one: a comment or take on it before anyone saves stays on it.
// `repeatsOnly` leaves a row with no id as it is: a new id is random, so versions read one by one (History's Join)
// would each give the same row a different one.
export const giveIds = sensed('giveIds', (script: Script, repeatsOnly = false): Script => {
  const list = rows(script);
  mendIds(list.map((row) => row.id), repeatsOnly).forEach((id, i) => (list[i].id = id));
  return script;
}, (script) => ({ blocks: script.blocks.length }));

// The rows' ids in order, as `giveIds` mends them: for a reader that keeps rows by id without parsing them whole
// (lib/historycomments.ts), so it pairs rows the way every other reader does (KP-30).
export function mendIds(ids: string[], repeatsOnly = true): string[] {
  const used = new Set(ids.filter(Boolean));
  const seen = new Map<string, number>();
  return ids.map((id) => {
    if (!id) {
      if (!repeatsOnly) used.add((id = newId(used)));
      return id;
    }
    if (seen.has(id)) {
      const copy = seen.get(id)! + 1;
      seen.set(id, copy);
      used.add((id = copyId(id, copy, used)));
    }
    seen.set(id, seen.get(id) ?? 0);
    return id;
  });
}

// `fresh` with each block that reads the same as one in `old` swapped for that one (KP-24): Write keys its rows by
// the block itself, so a fold of someone's change, which parses the whole script again, made every row anew and the
// box being typed in lost its cursor. A row is matched with its own id in it; same sections in order.
export function keepSame(old: Block[] | undefined, fresh: Block[]): Block[] {
  if (!old?.length) return fresh;
  const kept = new Map<string, Block[]>();
  for (const block of old) {
    const key = JSON.stringify(block);
    kept.set(key, [...(kept.get(key) ?? []), block]);
  }
  return fresh.map((block) => kept.get(JSON.stringify(block))?.shift() ?? block);
}

// A saved version of a script, read for comparing (KP-30): parsed and its repeated row ids mended as Write mends
// them when it opens the file, so a version holding a row twice matches rows by id like the page does. A row with no
// id keeps none (`giveIds(script, true)`). Every reader of an old version, or of text from the folder, uses this.
export const parseVersion = (text: string): Script => giveIds(parseScript(text), true);

// Five letters and digits from a repeated id and its copy number (FNV-1a), the next try when that one is taken.
function copyId(id: string, copy: number, used: Set<string>): string {
  for (let k = 0; ; k++) {
    let h = 0x811c9dc5;
    for (const c of `${id}#${copy}#${k}`) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
    const made = (h % 36 ** 5).toString(36).padStart(5, '0');
    if (!used.has(made)) return made;
  }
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

// The front matter of these lines, and the line after it (0 when there is none): the one place it is found.
function frontLines(lines: string[]): { front: string | null; after: number } {
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  return end > 0 ? { front: lines.slice(1, end).join('\n'), after: end + 1 } : { front: null, after: 0 };
}

// The front matter from the start of script.md, without reading its rows (AR-10g: People only wants the credits).
// Null when the text holds none, or when `head` stops before its closing line: a line cut short is never read.
export function frontOf(head: string): string | null {
  const lines = head.replace(/\r\n?/g, '\n').split('\n');
  return frontLines(lines.slice(0, -1)).front;
}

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

// Adds a name to `authors` if it is not there yet. An earlier name of theirs (ME-1, lib/renamed.md) becomes this
// one in its place, so a renamed author is never listed twice.
export function withAuthor(script: Script, typed: string): Script {
  const authors = frontList(script.front, 'authors');
  const name = nowNamed(typed); // a tab still open under the earlier name adds the name of today
  if (!name || authors.includes(name)) return script;
  const named = [...new Set(authors.map((a) => (nowNamed(a) === name ? name : a)))];
  return { ...script, front: setFrontValue(script.front, 'authors', `[${(named.includes(name) ? named : [...named, name]).join(', ')}]`) };
}

// --- A row's Files lines: read and written in lib/fileline.ts (CR-1, part 2). ---
export { markTimelineOnly, readFileRef, timelineOnly, withLine, type FileRef } from './fileline';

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
