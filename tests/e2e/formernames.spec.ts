import { expect, test } from './base';
import { APP_NAME, dbName } from '../../src/appname';

// Saved data under the app's earlier name is removed on start (AP-70); this name's and other apps' are kept.
test("the earlier name's saved data is removed on start", async ({ page }) => {
  await page.goto('./');
  const names = ['script-studio', 'script-studio-history', 'another-app', dbName('history')];
  await page.evaluate((names) => Promise.all(names.map((name) => new Promise((done) => {
    const open = indexedDB.open(name);
    open.onsuccess = () => (open.result.close(), done(null));
  }))), names);
  await page.reload();
  await expect.poll(() => page.evaluate(async (names) => (await indexedDB.databases()).map((d) => d.name).filter((n) => names.includes(n!)).sort(), names))
    .toEqual(['another-app', dbName('history')].sort());
});

test("the tab's title is the app's name, and its icon the logo", async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle(APP_NAME);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', /^data:image\/png;base64,/);
});
