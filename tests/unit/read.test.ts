import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileOf, filesRead, readFile, readText } from '../../src/lib/read';
import { memFolder } from '../../src/lib/memfolder';

describe('the file reader', () => {
  it('reads a file by name, its text, and by handle, and counts each', async () => {
    const dir = await memFolder('x');
    const w = await (await dir.getFileHandle('a.txt', { create: true })).createWritable();
    await w.write('hello');
    await w.close();
    const before = filesRead();
    expect(await (await readFile(dir, 'a.txt')).text()).toBe('hello');
    expect(await readText(dir, 'a.txt')).toBe('hello');
    expect((await fileOf(await dir.getFileHandle('a.txt'))).size).toBe(5);
    expect(filesRead() - before).toBe(3);
  });

  it('throws when the file is not there, and counts nothing', async () => {
    const before = filesRead();
    await expect(readFile(await memFolder('x'), 'none.txt')).rejects.toThrow();
    expect(filesRead()).toBe(before);
  });

  it('is the only place a file is read from a folder', () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : [`${dir}/${f.name}`]));
    const bad = files('src').filter(
      (f) => /\.(ts|svelte)$/.test(f) && !/lib\/(read|memfolder)\.ts$/.test(f) && /\.getFile\b/.test(readFileSync(f, 'utf8')),
    );
    expect(bad, 'read a file with readFile, readText or fileOf (lib/read.ts)').toEqual([]);
  });
});
