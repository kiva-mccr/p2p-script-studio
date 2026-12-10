import { expect, test as base } from '@playwright/test';
import { FILES_SITE } from '../../src/lib/filesite';

// Every e2e test imports `test` from here (SE-1): a test fails if the page broke the Content Security Policy, so a
// feature that needs something the policy refuses is caught before it reaches people's browsers.
export * from '@playwright/test';

export const test = base.extend<{ policyWatch: void; refusalsExpected: boolean; noFilesSite: void }>({
  // BX-9: the speech models and the big example come from the files site. Tests never reach it: it answers 404, as the
  // test build's own server did before (no model files), and a test that wants files routes them itself (page.route
  // wins over this). On CI the real site answered, so "couldn't be downloaded" never came (main, 2026-12-10).
  noFilesSite: [
    async ({ context }, use) => {
      await context.route(`${FILES_SITE}**`, (r) => r.fulfill({ status: 404, body: '' }));
      await use();
    },
    { auto: true },
  ],
  refusalsExpected: [false, { option: true }], // only policy.spec's own check of the policy sets it
  policyWatch: [
    async ({ context, refusalsExpected }, use) => {
      const broken: string[] = [];
      context.on('console', (m) => {
        if (/Content Security Policy/i.test(m.text())) broken.push(m.text());
      });
      await use();
      if (!refusalsExpected) expect(broken, 'Content Security Policy refusals').toEqual([]);
    },
    { auto: true },
  ],
});
