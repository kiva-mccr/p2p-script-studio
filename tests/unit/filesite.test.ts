import { describe, expect, it } from 'vitest';
import { FILES_SITE, wanted } from '../../src/lib/filesite';
import { POLICY } from '../../src/lib/csp';
import { modelsTag, type ModelsLock } from '../../src/lib/modelfiles';
import lock from '../../src/lib/models.lock.json';
import { readFileSync } from 'node:fs';

// BX-9: the speech models and the big example come from a site of their own, so the app's deploy stays small.
describe('the files site', () => {
  it('is the one place beyond the app that the page may reach', () => {
    expect(FILES_SITE).toMatch(/^https:\/\/[a-z0-9.-]+\/$/);
    expect(POLICY['connect-src'].filter((s) => /^https:/.test(s))).toEqual([FILES_SITE.slice(0, -1)]);
  });

  it('must hold the pinned models and the newest big example', () => {
    expect(wanted(lock as ModelsLock, 'big-example-abc')).toEqual({ models: modelsTag(lock as ModelsLock), bigExample: 'big-example-abc' });
  });

  it("isn't carried by the app's deploy any more, which checks it is ready before publishing", () => {
    const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
    expect(deploy).not.toMatch(/bigexample\/serve\.ts/);
    expect(deploy).not.toMatch(/scripts\/models\.ts\s*$/m); // the models go to .models-out, not dist
    expect(deploy.indexOf('filesite.ts ready')).toBeGreaterThan(0);
    expect(deploy.indexOf('filesite.ts ready')).toBeLessThan(deploy.indexOf('upload-pages-artifact'));
  });

  it("starts the files site's Publish on every deploy, and waits for a new pin (KP-8)", () => {
    const deploy = readFileSync('.github/workflows/deploy.yml', 'utf8');
    const files = deploy.slice(deploy.indexOf('\n  files:'), deploy.indexOf('\n  build:'));
    expect(files).toContain("GH_TOKEN: '${{ secrets.FILES_PUBLISH_TOKEN }}'");
    expect(files).toContain('gh workflow run publish.yml -R kiva-mccr/p2p-script-studio-files -f ref=main');
    expect(files).toContain('permissions: {}');
    expect(files).toMatch(/-z "\$GH_TOKEN".*\n.*::warning::.*\n\s*exit 0/); // no secret: a warning, not a failed deploy
    expect(files).not.toContain('needs:'); // beside the build, so the build's ready step can wait for it
    expect(deploy).toMatch(/filesite\.ts ready\n\s*env: \{ FILES_WAIT: '\d+' \}/);
    expect(readFileSync('scripts/filesite.ts', 'utf8')).toContain('process.env.FILES_WAIT');
  });

  it('serves the models and the big example to the app', () => {
    expect(readFileSync('src/lib/models.ts', 'utf8')).toContain('${FILES_SITE}models/${revision}/');
    expect(readFileSync('src/lib/bigexample.ts', 'utf8').match(/FILES_SITE/g)?.length).toBeGreaterThanOrEqual(3);
  });
});
