import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// BX-7: a new big-example release starts Deploy itself, and only a new one (scripts/bigexample/build.md).
const yml = readFileSync('.github/workflows/bigexample.yml', 'utf8');

describe('Big example workflow', () => {
  it('may start another workflow', () => {
    expect(yml).toMatch(/^permissions:[\s\S]*?^ {2}actions: write/m);
  });

  it('starts Deploy right after it makes a release, in the step that runs only when none was there', () => {
    const steps = yml.split(/\n {6}- /);
    const starting = steps.filter((s) => s.includes('gh workflow run'));
    expect(starting).toHaveLength(1);
    expect(starting[0]).toContain("if: steps.made.outputs.made == 'no'");
    expect(starting[0]).toMatch(/gh release create[^\n]*\n\s*gh workflow run deploy\.yml --ref main/);
  });
});
