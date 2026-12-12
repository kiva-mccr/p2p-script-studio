import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { diskFolder } from '../../scripts/bigexample/diskfolder';

let made = '';
afterEach(() => made && rmSync(made, { recursive: true, force: true }));

const write = async (dir: FileSystemDirectoryHandle, text: string, keep?: boolean) => {
  const out = await (await dir.getFileHandle('script.md', { create: true })).createWritable(keep ? { keepExistingData: true } : undefined);
  await out.write(text);
  await out.close();
};

describe('diskFolder (KP-22)', () => {
  it('a shorter text written over a longer one leaves only the shorter one, as in the browser', async () => {
    made = mkdtempSync(join(tmpdir(), 'disk-'));
    const dir = diskFolder(made);
    await write(dir, 'row 1\nrow 2\nrow 3\n');
    await write(dir, 'row 1\n');
    expect(readFileSync(join(made, 'script.md'), 'utf8')).toBe('row 1\n');
  });

  it('keepExistingData starts from the old bytes', async () => {
    made = mkdtempSync(join(tmpdir(), 'disk-'));
    const dir = diskFolder(made);
    await write(dir, 'abcdef');
    await write(dir, 'XY', true);
    expect(readFileSync(join(made, 'script.md'), 'utf8')).toBe('XYcdef');
  });
});
