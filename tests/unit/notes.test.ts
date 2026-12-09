import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { Notes } from '../../src/lib/notes.svelte';
import type { Act } from '../../src/lib/steps';
import { TabNew } from '../../src/lib/tabnew.svelte';

// An open script's comments and flags, kept out of the Editor (CR-6): against a folder in memory.
async function open() {
  const dir = await memFolder('Episode');
  const said: string[] = [];
  const notes = new Notes({ script: null, dir, name: 'Sam', notice: (m) => said.push(m) });
  return { dir, notes, said };
}

describe('Notes', () => {
  it('a new comment is on the screen at once, in this person’s name, and in the folder', async () => {
    const { dir, notes } = await open();
    await notes.load(dir);
    expect(notes.read).toBe(true);
    expect(await notes.add({ kind: 'comment', row: 'r1', field: 'dialogue', quote: '', text: 'Hello' })).toBe(true);
    expect(notes.list.map((n) => [n.who, n.text])).toEqual([['Sam', 'Hello']]);
    expect(notes.open.length).toBe(1);
    const again = new Notes({ script: null, dir, name: 'Lee', notice: () => {} });
    await again.load(dir);
    expect(again.list.map((n) => n.id)).toEqual(notes.list.map((n) => n.id));
  });

  it('a check that finds nothing new keeps the same list, so nothing is redrawn', async () => {
    const { dir, notes } = await open();
    await notes.add({ kind: 'comment', row: 'r1', field: 'dialogue', quote: '', text: 'Hello' });
    const before = notes.list;
    await notes.refresh(dir);
    expect(notes.list).toBe(before);
  });

  it('a flag is a step: back puts the flag as it was, again sets it once more', async () => {
    const { notes } = await open();
    const steps: Act[] = [];
    await notes.flag('r1', 'Check this', (step) => steps.push(step));
    expect(steps.length).toBe(1);
    const kinds = () => notes.list.map((n) => n.kind).sort(); // (names keep seconds: these are in no fixed order)
    await steps[0].back();
    expect(kinds()).toEqual(['flag', 'unflag']);
    await steps[0].again();
    expect(kinds()).toEqual(['flag', 'flag', 'unflag']);
  });
});

describe('TabNew', () => {
  it('reads nothing without a script, and counts nothing new in an empty History', async () => {
    const dir = await memFolder('Episode');
    const closed = new TabNew('Shared', ['Episode'], { script: null, dir, name: 'Sam', status: 'draft', threads: [], seen: 0 });
    await closed.read();
    expect([closed.write, closed.review, closed.versions]).toEqual([0, 0, []]);
    closed.look('history'); // only Write and Review are marked seen
    closed.look('write');
    expect(closed.write).toBe(0);
  });
});

// The Editor shows the script; these jobs are done in their own files (CR-6).
describe('Editor.svelte', () => {
  const editor = readFileSync('src/screens/Editor.svelte', 'utf8');
  it.each([['addNote', 'lib/notes.svelte.ts'], ['listNotes', 'lib/notes.svelte.ts'], ['new Player(', 'lib/playing.svelte.ts'], ['new VoiceOver(', 'lib/playing.svelte.ts'],
    ['writeCount(', 'lib/tabnew.svelte.ts'], ['reviewCount(', 'lib/tabnew.svelte.ts']])('leaves %s to %s', (word) => {
    expect(editor.includes(word), `Editor.svelte uses ${word} itself`).toBe(false);
  });
});
