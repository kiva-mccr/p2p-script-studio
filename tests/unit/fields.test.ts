import { describe, expect, it } from 'vitest';
import { blank, COMPARED, ROW_FIELDS, ROW_PARTS, type FieldDef } from '../../src/lib/fields';
import { diff, fold } from '../../src/lib/changes';
import { merge } from '../../src/lib/merge';
import { parseScript, rowData, rowFrom, rows, scriptFormat, writeScript } from '../../src/lib/script';

// A copy of the app from the future: the same fields and two more at the end, each one entry.
const MUSIC: FieldDef = { key: 'music', label: 'Music:', name: 'Music', kind: 'text', tail: true };
const MOOD: FieldDef = { key: 'mood', label: 'Mood:', name: 'Mood', kind: 'line', tail: true };
const newer = scriptFormat([...ROW_FIELDS, MUSIC, MOOD]);
type Future = { music: string; mood: string };
const future = (row: unknown) => row as Future;

const OLD = '## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\nA leaf.\n\nFiles:\n- assets/leaf.jpg\n';
const NEW = '## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\nA leaf.\n\nFiles:\n- assets/leaf.jpg\n\nTimeline: hold 2\n\nMusic:\nSoft piano,\nthen strings.\n\nMood: calm\n';

describe('the one list of fields', () => {
  it('names every field once: comparing, undoing and reading all follow it', () => {
    expect(ROW_FIELDS.map((f) => f.key)).toEqual(['speaker', 'dialogue', 'onScreen', 'files', 'timeline']);
    expect(COMPARED.map(([key]) => key)).toEqual(['speaker', 'dialogue', 'onScreen', 'files', 'timeline', 'more']);
    expect(ROW_PARTS).toEqual(['speaker', 'dialogue', 'onScreen', 'files', 'timeline', 'note', 'more']);
    expect(blank()).toEqual({ speaker: '', dialogue: '', onScreen: '', files: [], timeline: '' });
  });

  it('a new field is one entry: it is written, read back, and left out while empty', () => {
    const script = newer.parse(OLD);
    const row = rows(script)[0];
    expect(future(row)).toMatchObject({ music: '', mood: '' }); // missing in the file: the field's empty value
    expect(newer.write(script)).toBe(OLD); // and nothing is written for it, so an older script is saved as it was
    future(row).music = 'Soft piano,\nthen strings.';
    future(row).mood = 'calm';
    row.timeline = 'hold 2';
    expect(newer.write(script)).toBe(NEW);
    expect(future(rows(newer.parse(NEW))[0])).toMatchObject({ music: 'Soft piano,\nthen strings.', mood: 'calm' });
    expect(newer.write(newer.parse(NEW))).toBe(NEW);
  });

  it("this copy keeps a newer copy's fields as they are, and saves them back byte for byte", () => {
    const script = parseScript(NEW);
    const row = rows(script)[0];
    expect(row.more).toBe('Music:\nSoft piano,\nthen strings.\n\nMood: calm');
    expect(row).toMatchObject({ dialogue: 'Hello.', files: ['assets/leaf.jpg'], timeline: 'hold 2' });
    expect(writeScript(script)).toBe(NEW);
    row.dialogue = 'Hello again.'; // edited here: the lines it doesn't know stay
    expect(writeScript(script)).toBe(NEW.replace('Hello.', 'Hello again.'));
  });

  it('a label-like line inside a later text field is kept as text, by both copies', () => {
    const script = newer.parse(OLD);
    future(rows(script)[0]).music = 'Strings.\nTempo: slow\nDialogue: none\n# loud';
    const text = newer.write(script);
    expect(text).toContain('Music:\nStrings.\n\\Tempo: slow\n\\Dialogue: none\n\\# loud\n');
    expect(future(rows(newer.parse(text))[0]).music).toBe('Strings.\nTempo: slow\nDialogue: none\n# loud');
    expect(writeScript(parseScript(text))).toBe(text);
  });

  it('a label this copy does not know is only looked for after the columns', () => {
    const text = '## 1 <!-- id: aaaaa -->\nTODO: check timing\n\nDialogue:\nNarrator: hello.\nMusic: none\n\nOn screen:\nCaption: a leaf\n\nFiles:\n- Stock shot: a forest (to find)\n';
    const row = rows(parseScript(text))[0];
    expect(row).toMatchObject({ note: 'TODO: check timing', dialogue: 'Narrator: hello.\nMusic: none', onScreen: 'Caption: a leaf', files: ['Stock shot: a forest (to find)'], more: '' });
    expect(writeScript(parseScript(text))).toBe(text);
  });
});

describe('change files and fields', () => {
  it('a change file has no key for what is empty and new, so it is written as before', () => {
    const delta = diff(OLD, OLD.replace('Hello.', 'Hi.'))!;
    expect(Object.keys(delta.rows.aaaaa[1]!)).toEqual(['speaker', 'dialogue', 'onScreen', 'files', 'timeline', 'note']);
  });

  it('a change file from before a field existed reads that field as empty', () => {
    const row = rowFrom('aaaaa', { dialogue: 'Hi.', onScreen: '', files: ['a.jpg'], note: '' } as never);
    expect(row).toEqual({ type: 'row', id: 'aaaaa', speaker: '', dialogue: 'Hi.', onScreen: '', files: ['a.jpg'], timeline: '', note: '', more: '' });
  });

  it("a newer copy's fields travel in `more`, so this copy folds them in and a newer one reads them back", () => {
    const data = newer.toData(rows(newer.parse(NEW))[0]);
    expect(data.more).toBe('Music:\nSoft piano,\nthen strings.\n\nMood: calm');
    expect(data).not.toHaveProperty('music');
    expect(rowFrom('aaaaa', data).more).toBe(data.more); // this copy
    expect(future(newer.fromData('aaaaa', data))).toMatchObject({ music: 'Soft piano,\nthen strings.', mood: 'calm', more: '' }); // a newer one
    expect(rowData(rowFrom('aaaaa', data))).toEqual(data);
    // Someone on a newer copy adds music while this copy changes the dialogue: both are in the result.
    const theirs = diff(OLD, NEW)!;
    expect(fold(theirs, OLD.replace('Hello.', 'Hi.')).text({})).toBe(NEW.replace('Hello.', 'Hi.'));
  });

  it('lines this copy does not know are combined like a field: one side wins, or it is a clash to pick', () => {
    const one = merge(NEW, NEW.replace('Hello.', 'Hi.'), NEW.replace('calm', 'bright'));
    expect(one.clashes).toEqual([]);
    expect(one.text({})).toBe(NEW.replace('Hello.', 'Hi.').replace('calm', 'bright'));
    const both = merge(NEW, NEW.replace('calm', 'tense'), NEW.replace('calm', 'bright'));
    expect(both.clashes.map((c) => c.where)).toEqual(['Row 1 · Other lines']);
    expect(both.text({ 'aaaaa:more': 'theirs' })).toBe(NEW.replace('calm', 'bright'));
  });
});
