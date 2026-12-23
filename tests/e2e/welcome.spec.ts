import { expect, test, type Page } from './base';
import { exampleMenu, exampleTag } from './folder';

// HP-7: the first-open welcome (screens/Welcome.md), the one switch for every helper, and the welcome's return with
// Learning mode (lib/learning.md). Other tests start with the welcome answered (playwright.config.ts).
const knobs = [{ name: 'helpers-met', value: 'dots row-keys wheel-zoom row-hold grip pencils speaker-list join' }, { name: 'undo-for', value: '30000' }];
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: knobs }] } });

const welcome = (page: Page) => page.getByRole('region', { name: 'Welcome' });
const tour = (page: Page) => page.getByRole('dialog', { name: 'Tour' });
const today = () => Math.floor(Date.now() / 864e5);
const seen = (page: Page) => page.evaluate(() => localStorage.getItem('welcome-seen'));

test('the first open shows the welcome in the corner, blocking nothing; closed, it stays away', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await expect(welcome(page)).toContainText('Welcome to Script Studio');
  await expect(welcome(page).getByRole('button')).toHaveText(['', 'Take the tour', 'Meet the helpers', 'Turn helpers off']);
  // Bottom right, and the page under it works.
  const box = (await welcome(page).boundingBox())!;
  expect(Math.round(1280 - (box.x + box.width))).toBeLessThanOrEqual(32);
  expect(Math.round(800 - (box.y + box.height))).toBe(16);
  expect(await seen(page)).toBeNull();
  await welcome(page).getByRole('button', { name: 'Close' }).click();
  await expect(welcome(page)).toHaveCount(0);
  expect(await seen(page)).toBe('yes');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Open the example' })).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
  // Unanswered, opening the example answers it: it asks once, not on the example's list too (KP-77).
  await page.evaluate(() => localStorage.removeItem('welcome-seen'));
  await page.reload();
  await expect(welcome(page)).toBeVisible();
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(page.getByText('How Photosynthesis Works')).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
  expect(await seen(page)).toBe('yes');
});

test('Take the tour on the welcome opens the example at its script and plays the tour, from the first screen', async ({ page }) => {
  await page.goto('./');
  await welcome(page).getByRole('button', { name: 'Take the tour' }).click();
  await expect(tour(page)).toContainText('Write · 1 of');
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
  expect(await seen(page)).toBe('yes');
});

test('the example opens with no tour by itself: only Take the tour starts it (KP-114)', async ({ page }) => {
  await page.goto('./');
  await expect(welcome(page)).toBeVisible();
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.waitForTimeout(500); // a window: the tour would have started
  await expect(tour(page)).toHaveCount(0);
  await page.getByRole('button', { name: /^Review/ }).first().click();
  await page.waitForTimeout(500); // a window: Review's tour would have started
  await expect(tour(page)).toHaveCount(0);
  await exampleMenu(page, 'Take the tour');
  await expect(tour(page)).toContainText('Review · 1 of');
  // Taken: the other tabs' tours now play once by themselves as they open (tour.spec starts there); Esc skips them.
  expect(await page.evaluate(() => localStorage.getItem('tour-taken'))).toBe('yes');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => localStorage.getItem('tour-taken'))).toBe('');
});

test('Turn helpers off switches every sign off with Undo, and the tour waits; opening the example answers the welcome (KP-77)', async ({ page }) => {
  // With Take the tour pressed before and no tour seen yet, once.
  await page.addInitScript(() => sessionStorage.getItem('once') || (sessionStorage.setItem('once', '1'), localStorage.setItem('tour-taken', 'yes')));
  await page.goto('./');
  const root = page.locator('html');
  await welcome(page).getByRole('button', { name: 'Turn helpers off' }).click();
  await expect(welcome(page)).toHaveCount(0);
  await expect(root).toHaveClass(/no-pencils/);
  await expect(root).toHaveClass(/no-row-keys/);
  expect(await page.evaluate(() => [localStorage.getItem('helpers-all-off'), localStorage.getItem('helpers-off')])).toEqual(['yes', null]);
  const undo = page.locator('.undo').filter({ hasText: 'Helpers are off.' });
  await undo.getByRole('button', { name: 'Undo' }).click();
  await expect(undo).toHaveCount(0);
  await expect(root).not.toHaveClass(/no-pencils/);
  await page.evaluate(() => localStorage.setItem('helpers-all-off', 'yes'));

  // Off, opening the example plays no tour by itself (Take the tour still does), and the Example tag's menu keeps one tour link.
  await page.reload();
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await exampleTag(page).click();
  await expect(page.getByRole('menu', { name: 'Example' }).getByRole('menuitem')).toHaveText(['Take the tour', 'Start over', 'Open your scripts folder']);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500); // a window: Write's tour would have started
  await expect(tour(page)).toHaveCount(0);
  await exampleMenu(page, 'Take the tour');
  await expect(tour(page)).toContainText('Write · 1 of');
  await page.keyboard.press('Escape');
  const words = page.locator('.wheel-words');
  if (await page.getByRole('button', { name: 'Unfold' }).count()) await page.getByRole('button', { name: 'Unfold' }).click();
  await expect(words).toHaveCount(0);
  await page.evaluate(() => localStorage.removeItem('helpers-all-off'));
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(tour(page)).toHaveCount(0); // Esc skipped the tours
  await expect(words).toBeVisible();

  // Settings › Helpers starts with it: off, each helper goes grey and keeps its tick; on again, each is as it was.
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Helpers' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const all = settings.getByRole('checkbox', { name: /^Helpers on/ });
  const pencils = settings.getByRole('checkbox', { name: /^Pencils beside names/ });
  const speaker = settings.getByRole('checkbox', { name: /A ▾ on the speaker/ });
  await pencils.uncheck();
  await all.uncheck();
  await expect(settings.getByRole('checkbox', { name: /^Helpers off/ })).not.toBeChecked();
  await expect(pencils).toBeDisabled();
  await expect(pencils).not.toBeChecked();
  await expect(settings.getByRole('checkbox', { name: /^Learning mode/ })).toBeChecked();
  await expect(settings.getByRole('checkbox', { name: /^Learning mode/ })).toBeDisabled();
  await expect(speaker).not.toBeChecked(); // the one that starts off
  await expect(root).toHaveClass(/no-dots/);
  await expect(page.locator('.undo')).toHaveCount(0); // the switch is its own way back
  await settings.getByRole('checkbox', { name: /^Helpers off/ }).check();
  await expect(pencils).toBeEnabled();
  await expect(root).toHaveClass(/no-pencils/);
  await expect(root).not.toHaveClass(/no-dots/);
  await expect(root).toHaveClass(/no-speaker-list/);
});

// The user's numbers: back after 7 days away in the first week of use, 30 days after a few weeks, never after months.
for (const [name, usedFor, away, back] of [
  ['six days away in the first week: no', 3, 6, false],
  ['seven days away in the first week: back', 3, 7, true],
  ['29 days away after a few weeks: no', 20, 29, false],
  ['30 days away after a few weeks: back', 20, 30, true],
  ['a year away after months of use: never', 90, 365, false],
] as const) {
  test(`the welcome's return, ${name}`, async ({ page }) => {
    const day = today();
    await page.addInitScript(([first, last]) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      localStorage.setItem('welcome-seen', 'yes');
      localStorage.setItem('learning', JSON.stringify({ first, last, uses: {} }));
    }, [day - away - usedFor, day - away]);
    await page.goto('./');
    await expect(page.getByRole('button', { name: 'Open the example' })).toBeVisible();
    if (!back) return void (await expect(welcome(page)).toHaveCount(0));
    await expect(welcome(page)).toContainText('Welcome back');
    await expect(welcome(page)).toContainText('It has been a while.');
    // Opened again the same day, it is not a return any more.
    await page.reload();
    await expect(page.getByRole('button', { name: 'Open the example' })).toBeVisible();
    await expect(welcome(page)).toHaveCount(0);
  });
}

test('with Learning mode off the welcome never returns', async ({ page }) => {
  const day = today();
  await page.addInitScript((day) => {
    localStorage.setItem('welcome-seen', 'yes');
    localStorage.setItem('helpers-off', 'learning');
    localStorage.setItem('learning', JSON.stringify({ first: day - 10, last: day - 7, uses: {} }));
  }, day);
  await page.goto('./');
  await expect(page.getByRole('button', { name: 'Open the example' })).toBeVisible();
  await expect(welcome(page)).toHaveCount(0);
});
