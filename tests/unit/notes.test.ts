import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { addVersion } from '../../src/lib/history';
import { memFolder } from '../../src/lib/memfolder';
import { Notes } from '../../src/lib/notes.svelte';
import { parseScript } from '../../src/lib/script';
import type { Act } from '../../src/lib/steps';
import { TabNew } from '../../src/lib/tabnew.svelte';

// An open script's comments and flags, kept out of the Editor (CR-6): against a folder in memory.
async function open() {
  const dir = await memFolder('Episode');
  const said: string[] = [];
  const notes = new Notes({ script: null, dir, branch: '', name: 'Sam', notice: (m) => said.push(m) });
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
    const again = new Notes({ script: null, dir, branch: '', name: 'Lee', notice: () => {} });
    await again.load(dir);
    expect(again.list.map((n) => n.id)).toEqual(notes.list.map((n) => n.id));
  });

  it('a comment made in a branch names it, shows only there, and its reply needs no branch (HI-4d)', async () => {
    const { dir, notes: main } = await open();
    const cut = new Notes({ script: null, dir, branch: 'cut00001', name: 'Ana', notice: () => {} });
    await cut.add({ kind: 'comment', row: 'r1', field: 'dialogue', quote: '', text: 'In the cut' });
    await cut.add({ kind: 'reply', about: cut.list[0].id, text: 'Yes' });
    await main.add({ kind: 'comment', row: 'r1', field: 'dialogue', quote: '', text: 'On the working line' });
    expect(cut.list.map((n) => [n.kind, n.branch]).sort()).toEqual([['comment', 'cut00001'], ['reply', undefined]]); // (names keep seconds: no fixed order)
    expect('branch' in main.list[0]).toBe(false); // script.md's are written as they always were
    await cut.refresh(dir);
    await main.refresh(dir);
    expect([cut.list.map((n) => n.text).sort(), main.list.map((n) => n.text)]).toEqual([['In the cut', 'Yes'], ['On the working line']]);
  });

  it('the same comment again while it is open is not written twice; deleting one deletes its twins (CM-9, #778)', async () => {
    const { dir, notes } = await open();
    const same = { kind: 'comment' as const, row: 'r1', field: 'dialogue' as const, quote: 'leaf', text: 'Too fast' };
    expect(await notes.add(same)).toBe(true);
    expect(await notes.add(same)).toBe(true);
    expect(notes.list.length).toBe(1);
    // Twins already in the folder (written before this fix, or by a retry): one card, deleted together.
    const other = new Notes({ script: null, dir, branch: '', name: 'Sam', notice: () => {} });
    await other.load(null);
    await other.add(same);
    await notes.refresh(dir);
    expect([notes.list.length, notes.threads.length]).toEqual([2, 1]);
    await notes.add({ kind: 'delete', about: notes.threads[0].comment.id });
    expect(notes.list.filter((n) => n.kind === 'delete').length).toBe(2);
    expect(notes.threads.length).toBe(0);
    // On hold, then asked again: written, and the card is open.
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-17T09:00:00Z'));
      const held = { ...same, text: 'Held one' };
      await notes.add(held);
      await notes.add({ kind: 'hold', about: notes.threads.find((t) => t.comment.text === 'Held one')!.comment.id });
      vi.setSystemTime(new Date('2026-12-17T09:00:05Z'));
      await notes.add(held);
      expect(notes.open.map((t) => t.comment.text)).toEqual(['Held one']);
    } finally {
      vi.useRealTimers();
    }
    await notes.add({ kind: 'resolve', about: notes.open[0].comment.id });
    // Resolved, then asked again a moment later: written.
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
      await notes.add(same);
      await notes.add({ kind: 'resolve', about: notes.threads[0].comment.id });
      vi.setSystemTime(new Date('2026-12-17T10:00:05Z'));
      await notes.add(same);
      expect(notes.open.length).toBe(1);
    } finally {
      vi.useRealTimers();
    }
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
    const closed = new TabNew('Shared', ['Episode'], { script: null, dir, branch: '', name: 'Sam', status: 'draft', threads: [], seen: 0 });
    await closed.read();
    expect([closed.write, closed.review, closed.versions]).toEqual([0, 0, []]);
    closed.look('history'); // only Write and Review are marked seen
    closed.look('write');
    expect(closed.write).toBe(0);
  });

  it("keeps to the open branch's own versions, and still says which branch is out for review (HI-4d)", async () => {
    const dir = await memFolder('Episode');
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 9, 10, minute));
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'one' }, at(0));
    const split = await addVersion(dir, { parents: [first.id], who: 'Ana', kind: 'split', note: 'Split off', text: 'one', branch: 'cut00001' }, at(1));
    const sent = await addVersion(dir, { parents: [split.id], who: 'Ana', kind: 'review', note: 'Sent for review', text: 'one', branch: 'cut00001' }, at(2));
    const script = parseScript('## 1\n\nDialogue:\none\n');
    const tabs = (branch: string, status: string) => new TabNew('Shared', ['Episode'], { script, dir, branch, name: 'Sam', status, threads: [], seen: 0 });
    const [here, there] = [tabs('', 'draft'), tabs('cut00001', 'in review')];
    await Promise.all([here.read(), there.read()]);
    expect(here.versions.map((v) => v.id)).toEqual([first.id]);
    expect(there.versions.map((v) => v.id)).toEqual([split.id, sent.id]);
    expect([here.age, there.age?.title.startsWith('Sent for review by Ana')]).toEqual([null, true]);
    expect([here.out?.branch, there.out?.sent.id]).toEqual(['cut00001', sent.id]);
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
