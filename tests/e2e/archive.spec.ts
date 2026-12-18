import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readFile, readJsonFiles, setUp } from './folder';

// Archived (Kiva, 2026-12-17): ⋯ › Archive script puts a script away, read-only, with the status it had in History;
// the script list leaves it out of All and For me and lists it behind the little archive icon; Unarchive puts the
// status back.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const status = (text: string, to: string) => text.replace(/^status:.*$/m, `status: ${to}`);
const SCRIPT = 'Episode 03/script.md';
const files = () => ({
  [SCRIPT]: status(example, 'approved'),
  'Leaves/script.md': '---\ntitle: Why Leaves Change Colour\nstatus: draft\n---\n\n## 1 <!-- id: aaaa1 -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n',
});
const more = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'More', exact: true });
const statusOf = async (page: Page) => (await readFile(page, SCRIPT)).match(/^status: (.*)$/m)?.[1];

test('Archive script makes it read-only with History’s entry, and Unarchive puts back the status it had', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files());
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await more(page).click();
  await page.getByRole('menuitem', { name: 'Archive script' }).click();

  const bar = page.getByRole('note').filter({ hasText: 'This script is archived, so it can be read but not changed.' });
  await expect(bar).toBeVisible();
  await expect(page.getByRole('banner').getByText('Archived', { exact: true })).toBeVisible();
  await expect.poll(() => statusOf(page)).toBe('archived');
  const noted = async (note: string) => ((await readJsonFiles(page, 'Episode 03/.studio/versions')) as { note?: string; was?: string; official?: boolean }[]).find((v) => v.note === note);
  await expect.poll(async () => (await noted('Archived'))?.was).toBe('approved');

  // Read-only: typing changes nothing.
  const dialogue = page.getByLabel('Dialogue, row 1');
  const before = await dialogue.inputValue();
  await dialogue.click();
  await page.keyboard.type('Changed ');
  await expect(dialogue).toHaveValue(before);
  await expect(page.getByRole('button', { name: '+ Add row', exact: true })).toHaveCount(0);

  // ⋯ now says Unarchive; the bar's button does the same.
  await more(page).click();
  await expect(page.getByRole('menuitem', { name: 'Unarchive', exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Unarchive', exact: true })).toBeVisible();
  await more(page).click();
  await bar.getByRole('button', { name: 'Unarchive' }).click();
  await expect(bar).toHaveCount(0);
  await expect.poll(() => statusOf(page)).toBe('approved');
  await expect.poll(async () => !!(await noted('Unarchived'))).toBe(true);
  expect((await noted('Unarchived'))?.official).toBeFalsy(); // putting a status back makes no version
  await dialogue.click();
  await page.keyboard.type('Changed ');
  await expect(dialogue).not.toHaveValue(before);
});

test('the list leaves archived scripts out of All and For me; the little archive icon lists them', async ({ page }) => {
  await setUp(page, '', { ...files(), [SCRIPT]: status(example, 'archived') });
  const row = (title: RegExp) => page.getByRole('link', { name: title });
  await expect(row(/^Why Leaves Change Colour/)).toBeVisible();
  await expect(row(/^How Photosynthesis Works/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^All/ })).toContainText('1');

  const shelf = page.getByRole('button', { name: 'Archived scripts · 1' });
  await expect(shelf).toHaveAttribute('title', 'Archived scripts · 1');
  await shelf.click();
  await expect(shelf).toHaveAttribute('aria-pressed', 'true');
  await expect(row(/^How Photosynthesis Works/)).toContainText('Archived');
  await expect(row(/^Why Leaves Change Colour/)).toHaveCount(0);

  // All goes back to the scripts in use; For me never lists an archived one.
  await page.getByRole('button', { name: /^All/ }).click();
  await expect(row(/^How Photosynthesis Works/)).toHaveCount(0);
  await page.getByRole('button', { name: /^For me/ }).click();
  await expect(row(/^How Photosynthesis Works/)).toHaveCount(0);
  // "Show all" counts the scripts All lists, not the archived one (code audit 2026-12-17, KP-68).
  await expect(page.getByRole('button', { name: 'Show all 1', exact: true })).toBeVisible();
});

test('no archived scripts, no icon', async ({ page }) => {
  await setUp(page, '', files());
  await expect(page.getByRole('link', { name: /^How Photosynthesis Works/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Archived scripts/ })).toHaveCount(0);
});
