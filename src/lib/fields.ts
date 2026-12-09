// The one definition of a row's fields (the core rebuild, stage 1). Reading and writing script.md (lib/script.ts),
// change files (lib/changes.ts), merging (lib/merge.ts), Ctrl+Z (lib/steps.ts) and History's comparison
// (lib/history.ts) all loop over ROW_FIELDS: a new field is one entry at the end of this list.

// text: any number of lines, under its label. line: one line, beside its label. list: one item a line, `- item`.
export type FieldKind = 'text' | 'line' | 'list';

export type FieldDef = {
  key: string; // the name in a Row object
  label: string; // the line that starts it in script.md
  name: string; // what people see: a conflict, History's list of changes
  kind: FieldKind;
  always?: boolean; // written even when empty (the three columns); else left out of the file while it is empty
  base?: boolean; // one of the first five: has its own key in a change file. A later field travels in `more`
  tail?: boolean; // comes after the free-text columns: from here on, a label this copy doesn't know is kept as it is
  comment?: 'dialogue' | 'on_screen' | 'files'; // the name comments know the column by (lib/comments.ts)
  read?: (value: string) => string; // tidies a `line` as it is read (the default joins its lines with a space)
};

export const ROW_FIELDS = [
  { key: 'speaker', label: 'Speaker:', name: 'Speaker', kind: 'line', base: true, read: (value) => value.replace(/\s+/g, ' ').trim() },
  { key: 'dialogue', label: 'Dialogue:', name: 'Dialogue', kind: 'text', always: true, base: true, comment: 'dialogue' },
  { key: 'onScreen', label: 'On screen:', name: 'On screen', kind: 'text', always: true, base: true, comment: 'on_screen' },
  { key: 'files', label: 'Files:', name: 'Images & files', kind: 'list', always: true, base: true, tail: true, comment: 'files' },
  { key: 'timeline', label: 'Timeline:', name: 'Timeline', kind: 'line', base: true, tail: true },
] as const satisfies readonly FieldDef[];

type Def = (typeof ROW_FIELDS)[number];
export type FieldKey = Def['key'];
// A row's fields as the list above gives them: a `list` is string[], the others a string.
export type RowFields = { [F in Def as F['key']]: F['kind'] extends 'list' ? string[] : string };

// What a row holds besides its fields: `note` is the text before its first label, `more` the lines after its last
// field that start with a label this copy of the app doesn't know (a newer copy's field), kept as they are.
export const MORE = { key: 'more', name: 'Other lines' } as const;
export type Compared = FieldKey | 'more';
// What a conflict and History compare, in the file's order: [key, the name people see].
export const COMPARED: readonly (readonly [Compared, string])[] = [...ROW_FIELDS.map((f) => [f.key, f.name] as const), [MORE.key, MORE.name]];
// Every part of a row that can change, for Ctrl+Z and "are these two rows the same".
export const ROW_PARTS: readonly (Compared | 'note')[] = [...ROW_FIELDS.map((f) => f.key), 'note', 'more'];

export const empty = (def: FieldDef): string | string[] => (def.kind === 'list' ? [] : '');

// The fields of a row with nothing in them: what a file that leaves a field out reads as.
export function blank<T = RowFields>(fields: readonly FieldDef[] = ROW_FIELDS): T {
  return Object.fromEntries(fields.map((f) => [f.key, empty(f)])) as T;
}

type Held = Record<string, string | string[] | undefined>;
// A field as one text (a list's items one a line), and back: how two versions of a row are compared and combined.
export function fieldText(row: object, key: string): string {
  const value = (row as Held)[key];
  return Array.isArray(value) ? value.join('\n') : (value ?? '');
}

export function setFieldText(row: object, key: string, value: string): void {
  (row as Held)[key] = Array.isArray((row as Held)[key]) ? (value ? value.split('\n') : []) : value;
}

export const sameParts = (a: object, b: object, parts: readonly string[] = ROW_PARTS): boolean => parts.every((p) => fieldText(a, p) === fieldText(b, p));
