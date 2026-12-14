import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { arrivedOnReview, arriveOnReview, branchFolder, branchName, closeBranch, land, landed, leaveRemoved, listBranches, removeBranch, removedLeft, renameBranch, reviewed, splitOff, stillEmpty, wasRemoved } from '../../src/lib/branches';
import { addVersion, listVersions, outForReview, putVersionBack, takeVersion, unchanged } from '../../src/lib/history';
import { readScript, writeScriptFile } from '../../src/lib/folder';
import { writeChange } from '../../src/lib/changefiles';

describe('branches (HI-4c)', () => {
  it('Split Off makes a working copy, a first version and a record', async () => {
    const dir = await memFolder('Episode 03');
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'the first text' });
    await addVersion(dir, { parents: [first.id], who: 'Sam', kind: 'edit', text: 'the newest text' });
    const branch = await splitOff(dir, '  Shorter   cut ', 'Ana', first);
    expect(branch).toMatchObject({ name: 'Shorter cut', who: 'Ana', from: first.id });
    expect(await listBranches(dir)).toEqual([branch]);
    expect(await readScript((await branchFolder(dir, branch.id))!)).toBe('the first text');
    const versions = await listVersions(dir);
    expect(versions.find((v) => v.kind === 'split')).toMatchObject({ note: 'Split off', parents: [first.id], branch: branch.id, who: 'Ana', text: 'the first text' });
    expect(versions.filter((v) => !('branch' in v))).toHaveLength(2); // script.md's versions name no branch
  });

  it('a branch starts as a draft, whatever the version it starts from was (HI-4d)', async () => {
    const dir = await memFolder('Episode 03');
    const text = '---\ntitle: Status: in review\nstatus: in review\n---\n\n## 1\n\nstatus: in review\n';
    const sent = await addVersion(dir, { parents: [], who: 'Sam', kind: 'review', note: 'Sent for review', text });
    const branch = await splitOff(dir, 'Shorter cut', 'Ana', sent);
    const draft = '---\ntitle: Status: in review\nstatus: draft\n---\n\n## 1\n\nstatus: in review\n';
    expect(await readScript((await branchFolder(dir, branch.id))!)).toBe(draft);
    expect((await listVersions(dir)).find((v) => v.kind === 'split')!.text).toBe(draft);
  });

  it('names the branch out for review and the version its send made, and none once it is closed (HI-4d)', async () => {
    const dir = await memFolder('Episode 03');
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 9, 10, minute));
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'one' }, at(0));
    const out = async () => reviewed(dir, outForReview(await listVersions(dir)));
    expect(await out()).toBeNull();
    const r1 = await addVersion(dir, { parents: [first.id], who: 'Sam', kind: 'review', note: 'Sent for review', text: 'one', official: true, series: 'r' }, at(1));
    expect(await out()).toEqual({ branch: '', name: 'Working line', version: 'r1' });
    await addVersion(dir, { parents: [r1.id], who: 'Ana', kind: 'review', note: 'Sent back to writer', text: 'one' }, at(2));
    const branch = await splitOff(dir, 'Shorter cut', 'Ana', first, at(3));
    const two = await addVersion(dir, { parents: [first.id], who: 'Ana', kind: 'edit', text: 'two', branch: branch.id }, at(4));
    await addVersion(dir, { parents: [two.id], who: 'Ana', kind: 'review', note: 'Sent for review', text: 'two', official: true, series: 'r', branch: branch.id }, at(5));
    expect(await out()).toEqual({ branch: branch.id, name: 'Shorter cut', version: 'r2' });
    await closeBranch(dir, branch, true, at(6));
    expect(await out()).toBeNull();
  });

  it('going into a branch to review it opens it on Review, once (HI-4d)', () => {
    expect(arrivedOnReview()).toBe(false);
    arriveOnReview();
    expect(arrivedOnReview()).toBe(true);
    expect(arrivedOnReview()).toBe(false);
  });

  it('a script with no branches lists none, and a branch not in the folder has no working copy', async () => {
    const dir = await memFolder('Episode 03');
    expect(await listBranches(dir)).toEqual([]);
    expect(await branchFolder(dir, 'nothere1')).toBeNull();
  });

  it('closing is one more record, the newest counts, and opening again is another', async () => {
    const dir = await memFolder('Episode 03');
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'text' });
    const branch = await splitOff(dir, 'Shorter cut', 'Ana', first, new Date('2026-12-09T10:00:00Z'));
    await closeBranch(dir, branch, true, new Date('2026-12-09T10:05:00Z'));
    const [closed] = await listBranches(dir);
    expect(closed).toEqual({ ...branch, closed: '2026-12-09T10:05:00.000Z' });
    await closeBranch(dir, closed, false, new Date('2026-12-09T10:06:00Z'));
    expect(await listBranches(dir)).toEqual([branch]);
    expect(await branchFolder(dir, branch.id)).not.toBeNull(); // its working copy stays
  });

  it('a join waiting to land is handed over once, and only to its branch', () => {
    const join = { branch: 'cut00001', text: 'joined', from: ['a'], close: [] };
    land(join);
    expect(landed('other001')).toBeNull();
    expect(landed('cut00001')).toBeNull(); // asked for by another branch first: dropped, never made in the wrong one
    land(join);
    expect(landed('cut00001')).toEqual(join);
    expect(landed('cut00001')).toBeNull();
  });

  it('keeps a name short and tidy', () => {
    expect(branchName('  a   b ')).toBe('a b');
    expect(branchName('x'.repeat(60))).toHaveLength(40);
    expect(branchName('   ')).toBe('');
  });

  it('a rename is one more record, the newest counts; an empty, unchanged or closed one writes nothing', async () => {
    const dir = await memFolder('Episode 03');
    const at = (minute: number) => new Date(Date.UTC(2026, 11, 10, 10, minute));
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'one' }, at(0));
    const branch = await splitOff(dir, 'Shorter cut', 'Sam', first, at(1));
    const after = await renameBranch(dir, branch, ' 60-second   cut ', 'Ana', at(2));
    expect(after).toMatchObject({ id: branch.id, name: '60-second cut', who: 'Sam', from: first.id, renamed: { by: 'Ana', was: 'Shorter cut' } });
    expect(await listBranches(dir)).toEqual([after]);
    expect(await renameBranch(dir, after!, '  ', 'Ana', at(3))).toBeNull();
    expect(await renameBranch(dir, after!, '60-second cut', 'Ana', at(3))).toBeNull();
    await closeBranch(dir, after!, true, at(4));
    const [closed] = await listBranches(dir);
    expect(closed.renamed).toBeUndefined(); // a close isn't a rename
    expect(await renameBranch(dir, closed, 'Reopened?', 'Ana', at(5))).toBeNull();
    expect((await listBranches(dir))[0].closed).toBeDefined();
  });
});

describe('deleting what has nothing of its own (HI-9)', () => {
  const at = (minute: number) => new Date(`2026-12-14T10:${String(minute).padStart(2, '0')}:00Z`);

  it('only a version with no change of its own, nothing built on it and no status change can go', async () => {
    const dir = await memFolder('Episode 03');
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'one' }, at(1));
    const edit = await addVersion(dir, { parents: [first.id], who: 'Sam', kind: 'edit', text: 'two' }, at(2));
    const w1 = await addVersion(dir, { parents: [edit.id], who: 'Sam', kind: 'official', note: 'Named', series: 'w', text: 'two' }, at(3));
    const sent = await addVersion(dir, { parents: [w1.id], who: 'Sam', kind: 'review', note: 'Sent for review', official: true, series: 'r', text: 'two' }, at(4));
    let all = await listVersions(dir);
    expect(unchanged(all, edit, [])).toBe(false); // changed something
    expect(unchanged(all, sent, [])).toBe(false); // a status change
    expect(unchanged(all, w1, [])).toBe(false); // the send is built on it
    expect(unchanged(all, first, [])).toBe(false); // a start
    const w2 = await addVersion(dir, { parents: [sent.id], who: 'Sam', kind: 'restore', note: 'Restored', text: 'two' }, at(5));
    all = await listVersions(dir);
    expect(unchanged(all, w2, [])).toBe(true);
    expect(unchanged(all, w2, [w2.id])).toBe(false); // a branch starts from it
    // A join that took nothing new may have closed branches: it stays.
    const join = await addVersion(dir, { parents: [w2.id, first.id], who: 'Sam', kind: 'merge', note: 'Joined lines', text: 'two' }, at(5));
    expect(unchanged(await listVersions(dir), join, [])).toBe(false);
    // A split is its base with the status put back to draft: still nothing of its own.
    const branch = await splitOff(dir, 'Oops', 'Sam', { ...edit, text: '---\nstatus: in review\n---\ntwo' }, at(6));
    all = await listVersions(dir);
    expect(unchanged(all, all.find((v) => v.branch === branch.id)!, [])).toBe(true);
  });

  it("a deleted version's file goes and Undo writes it back as it was; a deleted branch is left out of the list", async () => {
    const dir = await memFolder('Episode 03');
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'one' }, at(1));
    const branch = await splitOff(dir, 'Oops', 'Sam', first, at(2));
    const split = (await listVersions(dir)).find((v) => v.kind === 'split')!;
    expect(await stillEmpty(dir, branch, split, 'Sam')).toBe(true);
    await removeBranch(dir, branch, true, at(3));
    const taken = (await takeVersion(dir, split.id))!;
    expect(await listBranches(dir)).toEqual([]);
    expect(await wasRemoved(dir, branch.id)).toBe(true);
    expect(await wasRemoved(dir, 'nothere1')).toBe(false);
    expect((await listVersions(dir)).map((v) => v.id)).toEqual([first.id]);
    expect(await takeVersion(dir, split.id)).toBeNull();
    await putVersionBack(dir, taken);
    await removeBranch(dir, branch, false, at(4));
    expect((await listVersions(dir)).map((v) => v.id)).toEqual([first.id, split.id]);
    expect(await listBranches(dir)).toEqual([branch]);
    expect(await wasRemoved(dir, branch.id)).toBe(false);
  });

  it('a branch with typing in its working copy, or someone else in it, is not empty', async () => {
    const dir = await memFolder('Episode 03');
    const first = await addVersion(dir, { parents: [], who: 'Sam', kind: 'restart', text: 'one' }, at(1));
    const branch = await splitOff(dir, 'Oops', 'Sam', first, at(2));
    const split = (await listVersions(dir)).find((v) => v.kind === 'split')!;
    const copy = (await branchFolder(dir, branch.id))!;
    await writeChange(copy, 'Sam', { rows: {} });
    expect(await stillEmpty(dir, branch, split, 'Sam')).toBe(false);
    const other = await splitOff(dir, 'Other', 'Sam', first, at(3));
    await writeScriptFile((await branchFolder(dir, other.id))!, 'typed');
    expect(await stillEmpty(dir, other, (await listVersions(dir)).find((v) => v.branch === other.id)!, 'Sam')).toBe(false);
  });

  it('a branch deleted while open is handed to the next opening once', () => {
    expect(removedLeft()).toBeNull();
    const branch = { v: 1 as const, id: 'k3f9a1b2', name: 'Oops', who: 'Sam', when: '', from: 'a' };
    leaveRemoved({ branch, split: { name: 'n.json', version: {} as never } });
    expect(removedLeft()?.branch).toBe(branch);
    expect(removedLeft()).toBeNull();
  });
});
