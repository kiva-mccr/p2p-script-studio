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

  it('serves the models and the big example to the app', () => {
    const models = readFileSync('src/lib/models.ts', 'utf8');
    expect(models).toContain("env.remoteHost = __SEALED__ ? 'sealed:/none/' : FILES_SITE;");
    expect(models).toContain('env.remotePathTemplate = `models/${revision}/{model}/`;');
    expect(readFileSync('src/lib/bigexample.ts', 'utf8').match(/FILES_SITE/g)?.length).toBeGreaterThanOrEqual(3);
  });
});
