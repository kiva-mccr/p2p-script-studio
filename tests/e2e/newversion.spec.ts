import { expect, test, type Page } from './base';
import { readFile } from './folder';

// A tab left open across a deploy (KP-11). GitHub Pages swaps the whole site, so every file the open page was built
// with is gone: here each of them answers 404 from a moment on, as after a real deploy (the new build's files have
// other names, which the old page never asks for).
const deploy = (page: Page) => page.route(/\/assets\//, (r) => r.fulfill({ status: 404, body: '' }));
const notice = (page: Page) => page.getByRole('status', { name: 'New version' });
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('a part of the app fetched after a deploy (the voice-over\'s worker) brings the "New version" notice', async ({ page, studio }) => {
  await studio.openExample();
  await deploy(page);
  await expect(notice(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Voice-over (.mp3, .wav)' }).click();
  await expect(notice(page)).toContainText('A new version of the studio is live');
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('coming back to the tab after a deploy brings the notice; Reload saves the typing first, then loads the new version', async ({ page, studio }) => {
  await studio.openExample();
  await deploy(page);
  await page.getByLabel('Dialogue, row 1').fill('Typed just before the reload.');
  await comeBack(page);
  await expect(notice(page)).toBeVisible();
  await page.unrouteAll({ behavior: 'ignoreErrors' }); // the new version is there to load
  const loaded = page.waitForEvent('load');
  await notice(page).getByRole('button', { name: 'Reload' }).click();
  await loaded;
  expect(await readFile(page, 'Episode 03/script.md')).toContain('Typed just before the reload.');
  await expect(notice(page)).toHaveCount(0);
});

test('a lazy part of the app fetched after a deploy (planning\'s live Markdown) brings the notice too', async ({ page, studio }) => {
  await studio.openExample();
  await deploy(page);
  await page.getByRole('button', { name: 'Open planning' }).click();
  await expect(notice(page)).toBeVisible();
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

const asked = (page: Page) => page.waitForResponse((r) => r.request().method() === 'HEAD' && /\/assets\/index-/.test(r.url()));

test('coming back with no deploy brings no notice, and the next minute\'s returns ask nothing', async ({ page, studio }) => {
  await studio.openExample();
  const answer = asked(page);
  await comeBack(page);
  expect((await answer).status()).toBe(200);
  let more = 0;
  page.on('request', (r) => r.method() === 'HEAD' && more++);
  // Only the entry file goes: a lazy part still being fetched (PixiJS's own chunks) failing would rightly ask, and did
  // under load (CI, one run in eight here).
  await page.route(/\/assets\/index-[^/]*\.js/, (r) => r.fulfill({ status: 404, body: '' }));
  await comeBack(page);
  await page.waitForTimeout(500); // nothing is asked, so nothing can be waited on
  expect(more).toBe(0);
  await expect(notice(page)).toHaveCount(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});

test('coming back with the site out of reach brings no notice', async ({ page, studio }) => {
  await studio.openExample();
  await page.route(/\/assets\//, (r) => r.abort('internetdisconnected'));
  const failed = page.waitForEvent('requestfailed', (r) => r.method() === 'HEAD');
  await comeBack(page);
  await failed;
  await page.waitForTimeout(200); // the check's answer handled (no event says "nothing shown")
  await expect(notice(page)).toHaveCount(0);
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});
