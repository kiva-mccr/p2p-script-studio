import { expect, test, type Page, toFull } from './base';
import { readFile, setUp } from './folder';

// SB-30: a row's length set by hand from its voice-over box, and the script's length for every silent row.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="#b5651d"/></svg>`;
const quiet = `# Quiet\n\n## 1 <!-- id: q1 -->\nDialogue:\nOne two three four five.\n\n## 2 <!-- id: q2 -->\nFiles:\n- assets/sun.svg\n\n## 3 <!-- id: q3 -->\nFiles:\n- assets/sun.svg\n`;
const files = { 'Quiet/script.md': quiet, 'Quiet/assets/sun.svg': svg };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const box = (page: Page, n: number) => timeline(page).getByRole('button', { name: new RegExp(`^Row ${n} lasts `) });
const script = (page: Page) => expect.poll(() => readFile(page, 'Quiet/script.md'), { timeout: 15000 });

test('a row length opens only from its voice-over box: − / + step half seconds, a typed length, Esc closes (SB-30)', async ({ page }) => {
  await setUp(page, '#/Quiet', files);
  const t = timeline(page);
  // A tile click picks the row and opens no length editor.
  await t.getByRole('button', { name: /^Row 2 · 3 s$/ }).click();
  await expect(t.getByRole('group', { name: 'Row length' })).toHaveCount(0);
  await box(page, 2).click();
  const pace = t.getByRole('group', { name: 'Row length' });
  await expect(pace).toBeVisible();
  await expect(t.getByRole('button', { name: /^Drag to change the row's length/ })).toBeVisible();
  await pace.getByRole('button', { name: 'Longer by half a second' }).click();
  await expect(t.getByRole('button', { name: /^Row 2 · 3\.5 s$/ })).toBeVisible();
  await script(page).toContain('Timeline: lasts 3.5 s');
  // Double-click the number to type any length; Enter sets it.
  await pace.getByRole('button', { name: /press Enter to type a length/ }).dblclick();
  await pace.getByRole('textbox', { name: 'Row length in seconds' }).fill('7.2');
  await page.keyboard.press('Enter');
  await script(page).toContain('Timeline: lasts 7.2 s');
  await expect(t.getByRole('button', { name: /^Row 2 · 7\.2 s$/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pace).toHaveCount(0);
  await expect(t.getByRole('button', { name: /^Drag to change the row's length/ })).toHaveCount(0);
});

test('the drag edge sets a length in half seconds; the arrow keys step it (SB-30)', async ({ page }) => {
  await setUp(page, '#/Quiet', files);
  const t = timeline(page);
  await box(page, 3).click();
  const edge = t.getByRole('button', { name: /^Drag to change the row's length/ });
  const at = (await edge.boundingBox())!;
  const before = (await box(page, 3).boundingBox())!.width;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 + before / 2, at.y + at.height / 2, { steps: 5 });
  await page.mouse.up();
  // Half again as long as 3 s, snapped to half a second.
  await script(page).toMatch(/## 3 [\s\S]*Timeline: lasts (4|4\.5|5) s/);
  await edge.focus();
  const was = Number((await readFile(page, 'Quiet/script.md')).match(/lasts ([\d.]+) s/)![1]);
  await page.keyboard.press('ArrowRight');
  await script(page).toContain(`lasts ${was + 0.5} s`);
});

test('a length on any row warns when it overrides the read time; Back to undoes it (SB-30)', async ({ page }) => {
  await setUp(page, '#/Quiet', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 1 · 2 s/ }).click();
  await box(page, 1).click();
  const pace = t.getByRole('group', { name: 'Row length' });
  await pace.getByRole('button', { name: 'Longer by half a second' }).click();
  await pace.getByRole('button', { name: 'Longer by half a second' }).click();
  await expect(box(page, 1)).toHaveAccessibleName(/1 s longer than the read time/);
  await toFull(page);
  await expect(t.locator('.panel')).toContainText('1 s longer than the read time');
  await t.locator('.panel').getByRole('button', { name: 'Back to its read time' }).click();
  await script(page).not.toContain('lasts');
  await expect(box(page, 1)).not.toHaveAccessibleName(/longer/);
});

test('"Use N s for every silent row" sets the script default in its front matter (SB-30)', async ({ page }) => {
  await setUp(page, '#/Quiet', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · 3 s$/ }).click();
  await box(page, 2).click();
  await t.getByRole('group', { name: 'Row length' }).getByRole('button', { name: 'Longer by half a second' }).click();
  await t.getByRole('group', { name: 'Row length' }).getByRole('button', { name: 'Longer by half a second' }).click();
  await toFull(page);
  await t.locator('.panel').getByRole('button', { name: 'Use 4 s for every silent row' }).click();
  await script(page).toContain('silent rows: 4 s');
  // Row 2's own length is now the default, so it is dropped; row 3 follows the default.
  await script(page).not.toContain('lasts');
  await expect(t.getByRole('button', { name: /^Row 3 · 4 s$/ })).toBeVisible();
  await expect(t.getByRole('button', { name: /^Row 2 · 4 s$/ })).toBeVisible();
});

test('the pencil helper shows in place of the length on hover, and not when switched off (SB-30)', async ({ page }) => {
  await setUp(page, '#/Quiet', files);
  await box(page, 2).hover();
  await expect(box(page, 2).locator('.pen')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('helpers-off', 'row-length'));
  await page.reload();
  await box(page, 2).hover();
  await expect(box(page, 2).locator('.pen')).toBeHidden();
});
