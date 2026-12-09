import { describe, expect, it } from 'vitest';
import { inTurn } from '../../src/lib/inturn';

describe('inTurn', () => {
  it('starts each piece once the one before has finished, in order, even after a failure', async () => {
    const queue = inTurn();
    const done: string[] = [];
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const slow = queue(async () => (await wait(20), done.push('slow')));
    const failed = queue(async () => { done.push('failed'); throw new Error('no'); });
    const quick = queue(async () => done.push('quick'));
    await expect(failed).rejects.toThrow('no');
    await Promise.all([slow, quick]);
    expect(done).toEqual(['slow', 'failed', 'quick']);
  });
});
