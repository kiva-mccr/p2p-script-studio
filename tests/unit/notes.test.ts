import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { addVersion } from '../../src/lib/history';
import { memFolder } from '../../src/lib/memfolder';
import { Notes } from '../../src/lib/notes.svelte';
import { parseScript, rows } from '../../src/lib/script';
import { threads } from '../../src/lib/comments';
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

  it('the same words much later, or after the card was edited, are a new comment (KP-60)', async () => {
    const { notes } = await open();
    const same = { kind: 'comment' as const, row: 'r1', field: 'dialogue' as const, quote: 'leaf', text: 'Too long' };
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date('2026-12-17T09:00:00Z'));
      await notes.add(same);
      vi.setSystemTime(new Date('2026-12-17T09:09:00Z'));
      await notes.add(same); // within 10 minutes: a twin, not written
      expect(notes.list.length).toBe(1);
      vi.setSystemTime(new Date('2026-12-17T11:00:00Z'));
      await notes.add(same); // hours later: its own card
      expect(notes.open.length).toBe(2);
      // Edited, then the first words written again a moment later: written (the card no longer says them).
      await notes.add({ kind: 'comment', row: 'r2', field: 'dialogue', quote: 'stem', text: 'Too short' });
      const card = notes.open.find((t) => t.comment.row === 'r2')!;
      await notes.add({ kind: 'edit', about: card.comment.id, text: 'A bit short' });
      vi.setSystemTime(new Date('2026-12-17T11:00:05Z'));
      await notes.add({ kind: 'comment', row: 'r2', field: 'dialogue', quote: 'stem', text: 'A bit short' }); // the card's words now
      expect(notes.list.filter((n) => n.kind === 'comment' && n.row === 'r2').length).toBe(1);
      // Its first words again: a new card beside the edited one, never its twin (which would hide the edit).
      await notes.add({ kind: 'comment', row: 'r2', field: 'dialogue', quote: 'stem', text: 'Too short' });
      expect(notes.open.filter((t) => t.comment.row === 'r2').map((t) => t.comment.text).sort()).toEqual(['A bit short', 'Too short']);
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

  it('a comment keeps its line, and a hand Resolve writes how the line changed since (CM-3)', async () => {
    const dir = await memFolder('Episode');
    let script = parseScript('## 1 <!-- id: k3f9a -->\n\nDialogue:\nRunning a tiny factory.\n');
    const notes = new Notes({ get script() { return script; }, dir, branch: '', name: 'Kiva', notice: () => {} });
    const row = rows(script)[0].id;
    await notes.add({ kind: 'comment', row, field: 'dialogue', quote: 'tiny factory', text: 'Too cute' });
    const comment = notes.list[0];
    expect(comment.line).toBe('Running a tiny factory.');
    script = parseScript('## 1 <!-- id: k3f9a -->\n\nDialogue:\nRunning a food factory.\n');
    await notes.add({ kind: 'resolve', about: comment.id });
    const resolve = notes.list.find((n) => n.kind === 'resolve')!;
    expect([resolve.was, resolve.now, resolve.why]).toEqual(['Running a tiny factory.', 'Running a food factory.', undefined]);
    expect(threads(notes.list)[0].change).toEqual({ was: 'Running a tiny factory.', now: 'Running a food factory.' });
    expect(threads(notes.list)[0].gone).toBeUndefined();
    // A reopen clears it (a few ms later: notes in the same millisecond have no order); a comment from before (no
    // line) resolves with nothing kept, as before. (Notes sort by file name, seconds then a random id: found by id.)
    await new Promise((r) => setTimeout(r, 5));
    await notes.add({ kind: 'reopen', about: comment.id });
    expect(threads(notes.list)[0].change).toBeUndefined();
    const old = new Notes({ script: null, dir, branch: '', name: 'Kiva', notice: () => {} });
    await old.add({ kind: 'comment', row, field: 'dialogue', quote: 'tiny', text: 'Older' });
    // A whole-row comment names no one cell: no line.
    await notes.add({ kind: 'comment', row, field: 'dialogue', quote: '', text: 'The whole row' });
    expect('line' in notes.list.find((n) => n.text === 'The whole row')!).toBe(false);
    const older = old.list[0];
    expect('line' in older).toBe(false);
    await old.add({ kind: 'resolve', about: older.id });
    expect('was' in old.list.find((n) => n.kind === 'resolve' && n.about === older.id)!).toBe(false);
  });

  it('a whole-row comment keeps its row, and a hand Resolve writes the columns that changed (CM-12)', async () => {
    const dir = await memFolder('Episode');
    const at = (dialogue: string, files: string) => parseScript(`## 1 <!-- id: k3f9a -->\n\nSpeaker: Maya\n\nDialogue:\n${dialogue}\n\nOn screen:\nA leaf.\n\nFiles:\n${files}`);
    let script = at('Running a tiny factory.', '');
    const notes = new Notes({ get script() { return script; }, dir, branch: '', name: 'Kiva', notice: () => {} });
    const row = rows(script)[0].id;
    await notes.add({ kind: 'comment', row, field: 'dialogue', quote: '', text: 'Slow down' });
    await notes.add({ kind: 'comment', row, field: 'dialogue', quote: '', on: 'timeline', text: 'On the timeline' });
    const [whole, timeline] = ['Slow down', 'On the timeline'].map((text) => notes.list.find((n) => n.text === text)!);
    expect(whole.cells).toEqual({ speaker: 'Maya', dialogue: 'Running a tiny factory.', on_screen: 'A leaf.', files: '' });
    expect('cells' in timeline).toBe(false); // a timeline comment keeps nothing
    script = at('Running a food factory.', '- leaf.mp4\n');
    await notes.add({ kind: 'resolve', about: whole.id });
    await notes.add({ kind: 'resolve', about: timeline.id });
    const resolveOf = (id: string) => notes.list.find((n) => n.kind === 'resolve' && n.about === id)!;
    expect(resolveOf(whole.id).changed).toEqual({ dialogue: ['Running a tiny factory.', 'Running a food factory.'], files: ['', 'leaf.mp4'] });
    expect('changed' in resolveOf(timeline.id)).toBe(false);
    expect(threads(notes.list).find((t) => t.comment.id === whole.id)!.rowChange?.map((c) => c.name)).toEqual(['Dialogue', 'Images & files']);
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
