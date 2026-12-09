import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The project's standing rules that a look at the files can hold (the rebuild's Finish step). Each names its rule in
// .claude/CLAUDE.md or .claude/rules/. A rule with its own test elsewhere (one player, one window, one file reader,
// one Undo, one record store, the app's name, pinned actions) is not repeated here.
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}
const all = walk('src').map((f) => f.replaceAll('\\', '/'));
const code = all.filter((f) => /\.(ts|svelte)$/.test(f) && !f.endsWith('.d.ts'));
const text = new Map(code.map((f) => [f, readFileSync(f, 'utf8')]));
// Without script comments (this only reads the files to look for words; nothing made here is shown), so a rule's own explanation ("not an AudioWorklet: …") doesn't break it.
const bare = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const using = (pattern: RegExp, allowed: string[] = []) => code.filter((f) => !allowed.includes(f) && pattern.test(bare(text.get(f)!)));

describe('standing rules', () => {
  it('every code file has a note beside it (name.md), or is named in the heading of one', () => {
    const headings = all.filter((f) => f.endsWith('.md')).map((f) => readFileSync(f, 'utf8').split('\n', 1)[0]);
    const missing = code.filter((f) => {
      const base = f.replace(/\.(ts|svelte)$/, '');
      const beside = [base, base.replace(/\.svelte$/, ''), base.replace(/\.worker$/, '')].some((b) => existsSync(`${b}.md`));
      return !beside && !headings.some((h) => h.includes(f));
    });
    expect(missing, 'Write a short note beside each: its purpose, then "Rules and pitfalls"').toEqual([]);
  });

  it('an export never walks the script itself: rows and their numbers come from lib/exported.ts', () => {
    const exports = code.filter((f) => /\/(Export\w*\.svelte|Print\.svelte|Subtitles\.svelte|(fountain|fdx|editxml|videotext|voiceexport|voicejoin\.svelte|exportsession\.svelte)\.ts)$/.test(f));
    expect(exports.length).toBeGreaterThan(12);
    expect(exports.filter((f) => /script\.blocks|\brows\(/.test(bare(text.get(f)!)))).toEqual([]);
  });

  it('no browser dialogs: messages and checks are shown in the page', () => {
    expect(using(/(^|[^.\w])(window\.)?(alert|confirm|prompt)\(/m)).toEqual([]);
  });

  it('no AudioWorklet: the page’s policy refuses a script made in the page (lib/listen.md)', () => {
    expect(using(/AudioWorklet|audioWorklet/)).toEqual([]);
  });

  it('a worker never imports a .svelte.ts file, even through another: $state is not defined there (lib/wav.md)', () => {
    const reached = (file: string, seen = new Set<string>()): Set<string> => {
      for (const [, path] of bare(text.get(file) ?? '').matchAll(/^import (?!type )[^;]*?from '(\.[^']+)'/gm)) {
        const next = join(file, '..', path).replaceAll('\\', '/') + (path.endsWith('.ts') ? '' : '.ts');
        if (!seen.has(next)) (seen.add(next), reached(next, seen));
      }
      return seen;
    };
    const workers = code.filter((f) => f.endsWith('.worker.ts'));
    expect(workers.length).toBeGreaterThan(2);
    expect(workers.flatMap((w) => [...reached(w)].filter((f) => f.endsWith('.svelte.ts')).map((f) => `${w} > ${f}`))).toEqual([]);
  });

  it('a worker is made the one way the sealed file can build in (lib/sealed.md)', () => {
    const made = /new Worker\(/g;
    const right = /new Worker\(new URL\('\.\/[\w.]+\.worker\.ts', import\.meta\.url\), \{ type: 'module' \}\)/g;
    // preview.ts: pdf.js's own worker, handed over as a port in the sealed app only (lib/preview.md).
    const wrong = using(made, ['src/lib/preview.ts']).filter((f) => (bare(text.get(f)!).match(made) ?? []).length !== (bare(text.get(f)!).match(right) ?? []).length);
    expect(wrong).toEqual([]);
  });

  it('the calculators’ frame never gets allow-same-origin (lib/sandbox.md)', () => {
    expect(using(/allow-same-origin/)).toEqual([]);
    expect(readFileSync('public/sandbox.html', 'utf8')).not.toContain('allow-same-origin');
  });
});
