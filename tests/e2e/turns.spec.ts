import { expect, test, type Page } from './base';
import { EXAMPLE, readFile, setUp } from './folder';

// Write and Review take turns (RF-1, issue #782, lib/turns.md): the step closes one tab. Turned on here only:
// the other specs type in Write on the example's text, which is in review.
const SCRIPT = 'Episode 03/script.md';
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('take-turns', '1')));

// A closed tab is aria-disabled, which Playwright won't click: a person still can, and gets the cue.
const press = (page: Page, name: 'Write' | 'Review') => tab(page, name).click({ force: true });
const tab = (page: Page, name: 'Write' | 'Review') => page.getByRole('navigation', { name: 'Mode' }).getByRole('button', { name: new RegExp(`^${name}`) }); // a tab's name can gain a count (RV-21)

test('in review, Write is closed: it opens on Review, a click on Write cues Send back, and sending back opens Write', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: EXAMPLE });
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Write')).toHaveAttribute('aria-disabled', 'true');
  await press(page, 'Write');
  const cue = page.getByRole('region', { name: 'Write is closed' });
  await expect(cue).toContainText('Write is closed while this is in review, so the version reviewed stays the version.');
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page'); // still on Review
  await expect(page.getByRole('button', { name: 'Send back to writer', exact: true })).toHaveClass(/pulse/);
  // Esc puts the cue away; History is still open to everyone.
  await page.keyboard.press('Escape');
  await expect(cue).toHaveCount(0);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await press(page, 'Write');
  // From the cue, its button opens Send back's panel, on Review.
  await cue.getByRole('button', { name: 'Send back to writer…' }).click();
  const back = page.getByRole('region', { name: 'Send back to writer' });
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await back.getByRole('button', { name: 'Send back to writer' }).click();
  // A draft: Write opens by itself, and Review is closed until it is sent again.
  await expect(tab(page, 'Write')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Write')).not.toHaveAttribute('aria-disabled');
  await expect(tab(page, 'Review')).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('status: draft\n');
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.type(' Typed.');
  await press(page, 'Review');
  const cue2 = page.getByRole('region', { name: 'Review is closed' });
  await expect(cue2).toContainText('Review opens once this is sent for review');
  await expect(tab(page, 'Write')).toHaveAttribute('aria-current', 'page');
  await cue2.getByRole('button', { name: 'Send for review…' }).click();
  await page.getByRole('region', { name: 'Send for review' }).getByRole('button', { name: 'Send for review' }).click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Write')).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Typed.');
});

test('approved: both tabs open', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: EXAMPLE.replace('status: in review', 'status: approved') });
  await expect(tab(page, 'Write')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Review')).not.toHaveAttribute('aria-disabled');
  await tab(page, 'Review').click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Write')).not.toHaveAttribute('aria-disabled');
});

test('the try-it example closes neither tab', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(tab(page, 'Write')).not.toHaveAttribute('aria-disabled');
  await tab(page, 'Write').click();
  await expect(tab(page, 'Write')).toHaveAttribute('aria-current', 'page');
  await tab(page, 'Review').click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
});

test('a quick fix opens Write during review for a typo: marked in Write, on the row in Review and in History (RF-1b)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: EXAMPLE.replace('status: in review', 'status: draft') });
  await expect(tab(page, 'Write')).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await page.getByRole('region', { name: 'Send for review' }).getByRole('button', { name: 'Send for review' }).click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await press(page, 'Write');
  await page.getByRole('region', { name: 'Write is closed' }).getByRole('button', { name: 'Make a quick fix' }).click();
  // Write opens, with the amber bar; its tab isn't locked while the fix lasts.
  await expect(tab(page, 'Write')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Write')).not.toHaveAttribute('aria-disabled');
  const bar = page.getByRole('note').filter({ hasText: 'Quick fix during review.' });
  await expect(bar).toBeVisible();
  await page.getByLabel('Dialogue, row 2').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Fixed.');
  await bar.getByRole('button', { name: 'Done' }).click();
  // Done: back on Review, Write closed again; the row is tagged for the reviewers, and History names the save.
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(tab(page, 'Write')).toHaveAttribute('aria-disabled', 'true');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Fixed.');
  const row = (n: number) => page.locator('.row[data-row]').filter({ has: page.getByLabel(`Dialogue, row ${n}`, { exact: true }) });
  await expect(row(2).getByText('Changed during review')).toBeVisible();
  await expect(row(1).getByText('Changed during review')).toHaveCount(0);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const versions = page.getByRole('navigation', { name: 'Versions' }).getByRole('button');
  await versions.first().click(); // "1 change since r1", folded
  await expect(versions.filter({ hasText: 'Quick fix during review: edited row 2' })).toHaveCount(1);
});
