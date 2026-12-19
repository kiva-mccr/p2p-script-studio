import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { featureNames, PLACES } from '../../scripts/bigexample/features';

// BX-18d (Kiva, 2026-12-19: "we need to actually use every feature"): every entry of docs/features.md has a place in
// the big example (its content, the wiki's "Try everything" tick list, or named as the website's own). The example's
// own build checks the places against the built folder; this holds the two lists together on every pull request, so
// a new feature is given its place in the pull request that adds it.
describe('the big example and docs/features.md', () => {
  const names = featureNames(readFileSync('docs/features.md', 'utf8'));
  it('reads every entry of the list', () => {
    expect(names.length).toBeGreaterThan(70);
    expect(names).toContain('Three columns');
    expect(names).toContain('Licences');
  });
  it('gives every feature a place, and names none the list has dropped', () => {
    expect(names.filter((n) => !PLACES[n])).toEqual([]);
    expect(Object.keys(PLACES).filter((n) => !names.includes(n))).toEqual([]);
  });
  it('has a line on "Try everything" for each tool', () => {
    const page = readFileSync('scripts/bigexample/episode/wiki/Guides/Try everything.md', 'utf8');
    const tools = Object.entries(PLACES).filter(([, p]) => p.where === 'tool').map(([n]) => n);
    expect(tools.filter((n) => !page.includes(`**${n}**`))).toEqual([]);
  });
});
