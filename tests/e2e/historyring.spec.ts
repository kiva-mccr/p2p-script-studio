import { expect, test, type Locator, type Page } from './base';
import { readFile, readJsonFiles } from './folder';

// The History ring is you (Kiva, 2026-12-17, src/screens/History.md): dragged onto a line's newest save you work
// there; dragged onto an older save, Write, Review and Assets show it read-only.
const SCRIPT = 'Episode 03/script.md';
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const status = (page: Page) => page.getByRole('status');

async function drag(page: Page, from: Locator, to: Locator) {
  const [a, b] = [(await from.boundingBox())!, (await to.boundingBox())!];
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
}

// The example with a save on the working line, then a second pass split off from it and saved on.
async function twoPasses(page: Page, studio: { openExample: () => Promise<void> }) {
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Pass one text.');
  await expect(status(page)).toHaveText('Saved');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await timeline(page).getByRole('button', { name: 'Split Off', exact: true }).click();
  const form = page.getByRole('form', { name: 'Split Off' });
  await form.getByLabel('Name the new branch').fill('Pass 2');
  await form.getByLabel('Name the new branch').press('Enter');
  await expect(page.getByRole('banner')).toContainText('Pass 2');
  await page.getByLabel('On screen, row 1').fill('Pass two text.');
  await expect(status(page)).toHaveText('Saved');
}

test('the ring dragged onto another line\'s newest save takes you there, on History, and Write shows that line', async ({ page, studio }) => {
  await twoPasses(page, studio);
  // Typing not yet saved is kept on the line left: it is saved before History shows.
  await page.getByLabel('Dialogue, row 1').fill('Typed just before moving.');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const line = timeline(page);
  const here = line.locator('[data-dot][aria-current="true"]');
  await expect(line.getByRole('heading')).toHaveText('You are at the newest save');
  const working = line.getByRole('button', { name: 'Version: Edited row 1' }).first(); // Working line's newest (dots run oldest first)
  await drag(page, here, working);
  // The script opened again in Working line, still on History, the ring and "You are here" on that save.
  await expect(page.getByRole('banner')).not.toContainText('Pass 2');
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(line.getByRole('heading')).toHaveText('You are at the newest save');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass one text.');
  // Pass 2 kept what was typed in it.
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await line.getByRole('button', { name: 'Work in Pass 2' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass two text.');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Typed just before moving.');
});

test('the ring dragged onto an older save shows it read-only, with Split Off from here and Go to newest', async ({ page, studio }) => {
  await twoPasses(page, studio);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const line = timeline(page);
  const dots = line.locator('[data-dot]');
  const saves = 4; // History starts here, the working line's save, the split, Pass 2's save
  await expect(page.getByRole('navigation', { name: 'Versions' }).getByRole('button')).toHaveCount(saves);
  // Only the yellow ring is carried: the base's own dot stays, without its ring, while it moves.
  const base = line.locator('[data-dot][aria-current="true"]');
  const [a, b] = [(await base.boundingBox())!, (await dots.first().boundingBox())!];
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
  await expect(line.locator('.carried')).toBeVisible();
  expect(await base.locator('.mark').evaluate((m) => getComputedStyle(m).boxShadow)).not.toMatch(/9px/);
  await page.mouse.up();
  await expect(line.getByRole('heading')).toContainText('You are at');
  await expect(line).toContainText('An older save: read-only in Write and Review.');
  // "You are here" moved with the ring.
  const pin = line.getByText('You are here');
  const [p, d] = [(await pin.boundingBox())!, (await dots.first().boundingBox())!];
  expect(Math.abs(p.y - d.y)).toBeLessThan(80);
  // History's own steps still work there: Restore puts it back on the line worked in.
  await expect(page.getByRole('button', { name: /^Restore/ })).toBeVisible();

  // Write shows that save, read-only, and nothing typed reaches the line.
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  const bar = page.getByRole('note').filter({ hasText: 'An older save of' });
  await expect(bar).toContainText('Working line');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect(page.getByLabel('On screen, row 1')).not.toBeEditable();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(bar).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  await expect(bar).toBeVisible();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Versions' }).getByRole('button')).toHaveCount(saves);
  // Pass 2, the line worked in, kept its own text: the older save was never written over it.
  const [record] = await readJsonFiles<{ id: string }>(page, 'Episode 03/.studio/branches');
  expect(await readFile(page, `Episode 03/.studio/branches/${record.id}/script.md`)).toContain('Pass two text.');

  // Go to newest: the newest of that line (Working line), worked in.
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await bar.getByRole('button', { name: 'Go to newest' }).click();
  await expect(page.getByRole('banner')).not.toContainText('Pass 2');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass one text.');
  await expect(page.getByLabel('On screen, row 1')).toBeEditable();
  await expect(bar).toHaveCount(0);
  expect(await readFile(page, SCRIPT)).toContain('Pass one text.');
});

test('Split Off from here opens History on the older save with the name box, and Back to my newest save leaves it', async ({ page, studio }) => {
  await twoPasses(page, studio);
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const line = timeline(page);
  const dots = line.locator('[data-dot]');
  await drag(page, line.locator('[data-dot][aria-current="true"]'), dots.first());
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByRole('note').filter({ hasText: 'An older save of' }).getByRole('button', { name: 'Split Off from here' }).click();
  const form = page.getByRole('form', { name: 'Split Off' });
  await expect(form).toBeVisible();
  await expect(dots.first()).toHaveAttribute('aria-current', 'true');
  await form.getByRole('button', { name: 'Cancel' }).click();
  // Back to my newest save: Pass 2's newest, and Write can be typed in again.
  await line.getByRole('button', { name: 'Back to my newest save' }).click();
  await expect(line.getByRole('heading')).toHaveText('You are at the newest save');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByRole('note').filter({ hasText: 'An older save of' })).toHaveCount(0);
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass two text.');
  await expect(page.getByLabel('On screen, row 1')).toBeEditable();
});

test('an archived script stays locked with the ring on an older save: Restore and Delete keep it archived', async ({ page, studio }) => {
  // Code audit 2026-12-17 (KP-68): the lock was read from the save looked at, not from the line.
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Pass one text.');
  await expect(status(page)).toHaveText('Saved');
  await page.getByRole('banner').getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Archive script' }).click();
  await expect.poll(async () => (await readFile(page, SCRIPT)).match(/^status: (.*)$/m)?.[1]).toBe('archived');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const line = timeline(page);
  await drag(page, line.locator('[data-dot][aria-current="true"]'), line.locator('[data-dot]').first());
  await expect(line).toContainText('An older save: read-only in Write and Review.');
  await expect(page.getByRole('button', { name: /^Delete this/ })).toHaveCount(0);
  const restore = page.getByRole('button', { name: 'Restore this version' });
  if (await restore.count()) {
    await restore.click();
    await expect(page.getByText('This script is archived, so it is read-only.').first()).toBeVisible();
  }
  expect((await readFile(page, SCRIPT)).match(/^status: (.*)$/m)?.[1]).toBe('archived');
  expect(await readFile(page, SCRIPT)).toContain('Pass one text.');
});
