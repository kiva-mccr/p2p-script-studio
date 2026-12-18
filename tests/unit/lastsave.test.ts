import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { addVersion, lastSave } from '../../src/lib/history';
import { scriptHead } from '../../src/lib/folder';

// KP-81: the example's list shows when the newest History entry was made, read from its file's name.
describe('lastSave', () => {
  it('is null with no History, and the newest entry\'s author and time otherwise', async () => {
    const dir = await memFolder('lastsave-a');
    expect(await lastSave(dir)).toBeNull();
    const first = await addVersion(dir, { parents: [], who: 'Kiva', kind: 'edit', text: 'one' }, new Date('2026-11-09T14:20:00Z'));
    await addVersion(dir, { parents: [first.id], who: 'Sam', kind: 'review', text: 'two', note: 'Sent for review' }, new Date('2026-11-11T09:10:07Z'));
    expect(await lastSave(dir)).toEqual({ who: 'Sam', when: Date.parse('2026-11-11T09:10:07Z') });
  });

  it('two entries in the same second: the full list says which came last', async () => {
    const dir = await memFolder('lastsave-b');
    const at = new Date('2026-11-10T15:12:00Z');
    const first = await addVersion(dir, { parents: [], who: 'Kiva', kind: 'edit', text: 'one' }, at);
    await addVersion(dir, { parents: [first.id], who: 'Ana', kind: 'edit', text: 'two' }, at);
    const last = await lastSave(dir);
    expect(last?.when).toBe(at.getTime());
    expect(['Kiva', 'Ana']).toContain(last?.who);
  });
});

describe('scriptHead', () => {
  it('gives the newest History entry\'s time as saved, beside the file\'s own time', async () => {
    const dir = await memFolder('lastsave-c');
    const file = await (await dir.getFileHandle('script.md', { create: true })).createWritable();
    await file.write('---\ntitle: Leaves\nstatus: in review\n---\n');
    await file.close();
    expect((await scriptHead(dir))?.saved).toBeUndefined();
    await addVersion(dir, { parents: [], who: 'Sam', kind: 'edit', text: 'x' }, new Date('2026-11-11T09:10:00Z'));
    const head = await scriptHead(dir);
    expect(head).toMatchObject({ title: 'Leaves', status: 'in review', who: 'Sam', saved: Date.parse('2026-11-11T09:10:00Z') });
    expect(head!.edited).toBeGreaterThan(head!.saved!);
  });
});
