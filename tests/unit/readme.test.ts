// The README (and docs/features.md, its long version): every picture and link in this repo is there, and it calls
// Script Studio a website, never an app (Kiva, 2026-12-11).
import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const FILES = ['README.md', 'docs/features.md', 'docs/developers.md'];
const local = (file: string) => [...readFileSync(file, 'utf8').matchAll(/\]\(([^)#\s]+)[^)]*\)|src="([^"]+)"/g)]
  .map((m) => m[1] ?? m[2]).filter((to) => !/^[a-z]+:/.test(to));

describe('README', () => {
  it.each(FILES)('%s links only to files that are there', (file) => {
    const missing = local(file).filter((to) => !existsSync(join(dirname(file), to)));
    expect(missing).toEqual([]);
  });

  it('shows its pictures', () => {
    expect(local('README.md').filter((to) => to.startsWith('docs/readme/'))).toContain('docs/readme/demo.webp');
  });

  it('calls Script Studio a website, never an app', () => {
    expect(readFileSync('README.md', 'utf8')).not.toMatch(/\bapps?\b/i);
  });
});
