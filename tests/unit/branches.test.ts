import { describe, expect, it } from 'vitest';
import { memFolder } from '../../src/lib/memfolder';
import { branchFolder, branchName, listBranches, splitOff } from '../../src/lib/branches';
import { addVersion, listVersions } from '../../src/lib/history';
import { readScript } from '../../src/lib/folder';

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

  it('a script with no branches lists none, and a branch not in the folder has no working copy', async () => {
    const dir = await memFolder('Episode 03');
    expect(await listBranches(dir)).toEqual([]);
    expect(await branchFolder(dir, 'nothere1')).toBeNull();
  });

  it('keeps a name short and tidy', () => {
    expect(branchName('  a   b ')).toBe('a b');
    expect(branchName('x'.repeat(60))).toHaveLength(40);
    expect(branchName('   ')).toBe('');
  });
});
