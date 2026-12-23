import { expect, test as base, type Page } from '@playwright/test';
import { FILES_SITE } from '../../src/lib/filesite';
import { checkRounds, EXAMPLE, readsDone, setUp } from './folder';

// Every e2e test imports `test` from here (SE-1): a test fails if the page broke the Content Security Policy, so a
// feature that needs something the policy refuses is caught before it reaches people's browsers.
export * from '@playwright/test';

// The common steps (AR-9), as Playwright fixtures: `async ({ page, studio }) => { await studio.open(files); … }`.
type Studio = {
  /** Picks a stand-in folder holding `files` and opens `script` (its folder's name) in it, its first row shown. */
  open(files: Record<string, string>, script?: string): Promise<void>;
  /** The same with the example's script as "Episode 03", and `more` files beside it. */
  openExample(more?: Record<string, string>): Promise<void>;
  /** The open script's takes and comments are read: `main` is no longer busy (rules/tests.md). */
  settled(): Promise<void>;
  /** Nothing read from the folder for a moment: opening is done (in place of a fixed wait). */
  readsDone(ms?: number): Promise<void>;
  /** `n` more rounds of the check started (2: one whole round ran after this call), in place of "a 5 s check". */
  checkRounds(n?: number, timeout?: number): Promise<void>;
};

export const test = base.extend<{ policyWatch: void; refusalsExpected: boolean; noFilesSite: void; studio: Studio }>({
  studio: async ({ page }, use) => {
    await use({
      async open(files, script = 'Episode 03') {
        await setUp(page, '#/' + encodeURIComponent(script), files);
        await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
      },
      openExample(more = {}) {
        return this.open({ 'Episode 03/script.md': EXAMPLE, ...more });
      },
      settled: () => expect(page.locator('main')).toHaveAttribute('aria-busy', 'false'),
      readsDone: (ms) => readsDone(page, ms),
      checkRounds: (n, timeout) => checkRounds(page, n, timeout),
    });
  },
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

/** TL-2c: the drawer only follows along; a row or clip is changed in Full, where its panel is. Goes there (the pick
 *  carries over) unless the timeline is there already. */
// TL-3: the switch is Drawer · Full · Storyboard; 'Big preview' is Full with its preview grown by ⤢ (and 'Full' small).
export async function pickLayout(page: Page, name: string) {
  const t = page.getByRole('region', { name: 'Timeline' });
  const pick = t.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: name === 'Big preview' ? 'Full' : name, exact: true });
  await pick.click();
  await expect(pick).toHaveAttribute('aria-pressed', 'true');
  if (name !== 'Full' && name !== 'Big preview') return;
  const want = name === 'Big preview', grow = t.locator('.preview.docked').getByRole('button', { name: /^Make the preview (big|small)$/ });
  if ((await grow.getAttribute('aria-label')) === (want ? 'Make the preview big' : 'Make the preview small')) await grow.click();
  await expect(grow).toHaveAttribute('aria-label', want ? 'Make the preview small' : 'Make the preview big');
}

export async function toFull(page: Page) {
  const full = page.getByRole('region', { name: 'Timeline' }).getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: 'Full', exact: true });
  if ((await full.getAttribute('aria-pressed')) !== 'true') await full.click();
  await expect(full).toHaveAttribute('aria-pressed', 'true');
}
