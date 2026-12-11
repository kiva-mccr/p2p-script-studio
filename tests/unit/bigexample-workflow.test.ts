import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// BX-7 started Deploy after a new release; since BX-9 the big example is on the files site (src/lib/filesite.md), and
// a new release starts that site's Publish (KP-8) with the files repo's own token, so this workflow needs no Actions rights.
const yml = readFileSync('.github/workflows/bigexample.yml', 'utf8');

describe('Big example workflow', () => {
  it("starts only the files site's Publish, and only after making a release", () => {
    expect(yml).not.toMatch(/actions: write/);
    const steps = yml.split(/\n {6}- /).filter((s) => s.includes('gh workflow run'));
    expect(steps).toHaveLength(1);
    expect(steps[0]).toContain("if: steps.made.outputs.made == 'no'");
    expect(steps[0]).toContain('secrets.FILES_PUBLISH_TOKEN');
    expect(steps[0]).toContain('gh workflow run publish.yml -R kiva-mccr/p2p-script-studio-files');
    expect(yml.indexOf('gh workflow run')).toBeGreaterThan(yml.indexOf('gh release create'));
  });

  it('makes its release only when none was there', () => {
    const steps = yml.split(/\n {6}- /);
    const making = steps.filter((s) => s.includes('gh release create'));
    expect(making).toHaveLength(1);
    expect(making[0]).toContain("if: steps.made.outputs.made == 'no'");
  });
});
