import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// BX-7 started Deploy after a new release; since BX-9 the big example is on the files site (src/lib/filesite.md),
// which picks a new release up itself within the hour, so this workflow starts nothing and needs no Actions rights.
const yml = readFileSync('.github/workflows/bigexample.yml', 'utf8');

describe('Big example workflow', () => {
  it('starts no other workflow', () => {
    expect(yml).not.toMatch(/actions: write/);
    expect(yml).not.toMatch(/gh workflow run/);
  });

  it('makes its release only when none was there', () => {
    const steps = yml.split(/\n {6}- /);
    const making = steps.filter((s) => s.includes('gh release create'));
    expect(making).toHaveLength(1);
    expect(making[0]).toContain("if: steps.made.outputs.made == 'no'");
  });
});
