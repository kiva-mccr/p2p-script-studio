import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readFile, setUp } from './folder';

// Citations (AP-8): sources kept once in the wiki, cited by a tag after the words, drawn as [1].
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const LEAVES = 'wiki/sources/how-leaves-make-food.md';
const leaves = `---
title: How Leaves Make Food
author: Ana Lima
publisher: Green Science Press
date: 2023
link: https://example.com/leaves
---

> Each leaf is a factory floor.
`;

async function open(page: Page, files: Record<string, string> = {}) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, ...files });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

async function select(page: Page, label: string, text: string) {
  const box = page.getByLabel(label);
  await box.click();
  await box.evaluate((el: HTMLTextAreaElement, text) => {
    const at = el.value.indexOf(text);
    el.setSelectionRange(at, at + text.length);
    el.dispatchEvent(new Event('select'));
  }, text);
}

test('select words, Cite, pick a source from the wiki: a tag in script.md, [1] in the row', async ({ page }) => {
  await open(page, { [LEAVES]: leaves, 'wiki/Style guide.md': '# Style guide\n\nWe say chloroplast, never plastid.\n' });
  await select(page, 'Dialogue, row 1', 'tiny factory');
  await page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Cite' }).click();
  const picker = page.getByRole('dialog', { name: 'Cite' });
  await expect(picker.getByText('Sources', { exact: true })).toBeVisible();
  await expect(picker.getByText('Wiki pages', { exact: true })).toBeVisible();
  await expect(picker.getByRole('button', { name: /Style guide/ })).toBeVisible();
  await picker.getByLabel(/Cite from the wiki/).fill('leaves');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Every leaf you have ever seen is running a tiny factory [@how-leaves-make-food].');
  await page.getByLabel('On screen, row 1').click();
  await expect(page.locator('sup.cite').first()).toHaveText('[1]'); // row 5 of the example cites it too
  await expect.poll(() => readFile(page, SCRIPT)).toContain('tiny factory [@how-leaves-make-food].');

  // The caret in the tag shows its card; Remove takes it out.
  const box = page.getByLabel('Dialogue, row 1');
  await box.click();
  await box.evaluate((el: HTMLTextAreaElement) => {
    const at = el.value.indexOf('@how') + 2;
    el.setSelectionRange(at, at);
    el.dispatchEvent(new KeyboardEvent('keyup'));
  });
  const card = page.getByRole('group', { name: 'Citation [1]' });
  await expect(card.getByText('How Leaves Make Food')).toBeVisible();
  await expect(card.getByText('“Each leaf is a factory floor.”')).toBeVisible();
  await expect(card.getByRole('link', { name: 'Open link' })).toHaveAttribute('href', 'https://example.com/leaves');
  await card.getByRole('button', { name: 'Remove citation' }).click();
  await expect(box).toHaveValue('Every leaf you have ever seen is running a tiny factory.');
});

test('a new source is saved to the wiki for every script, then cited', async ({ page }) => {
  await open(page);
  await select(page, 'On screen, row 1', 'sunlit leaf');
  await page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Cite' }).click();
  const picker = page.getByRole('dialog', { name: 'Cite' });
  await expect(picker.getByText('No sources in the wiki yet.')).toBeVisible();
  await picker.getByRole('button', { name: '+ New source' }).click();
  await picker.getByRole('button', { name: 'Save and cite' }).click();
  await expect(picker.getByRole('alert')).toHaveText('A source needs a title.');
  await picker.getByLabel('Title').fill('Sunlight and Plant Growth');
  await picker.getByLabel('Publisher').fill('Field Botany Society');
  await picker.getByLabel('Date').fill('2021');
  await picker.getByLabel(/^Excerpt/).fill('Leaves capture about one percent of sunlight.');
  await picker.getByRole('button', { name: 'Save and cite' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue(/sunlit leaf \[@sunlight-and-plant-growth\]/);
  const file = await readFile(page, 'wiki/sources/sunlight-and-plant-growth.md');
  expect(file).toContain('title: Sunlight and Plant Growth\npublisher: Field Botany Society\ndate: 2021');
  expect(file).toContain('> Leaves capture about one percent of sunlight.');
});

const cited = example.replace('running a tiny factory.', 'running a tiny factory [@how-leaves-make-food].')
  .replace('Slow push-in on a sunlit leaf.', 'Slow push-in on a sunlit leaf [@wiki/Style guide].');
const page2 = { 'wiki/Style guide.md': '# Style guide\n\nWe say chloroplast.\n' };

test('Review shows the marks; a click shows the card, without Write\'s buttons', async ({ page }) => {
  await setUp(page, '#/Episode%2003?review', { [SCRIPT]: cited, [LEAVES]: leaves, ...page2 });
  const mark = page.getByLabel('Dialogue, row 1').locator('sup.cite');
  await expect(mark).toHaveText('[1]');
  await expect(page.getByLabel('On screen, row 1').locator('sup.cite')).toHaveText('[2]');
  await mark.click();
  const card = page.getByRole('group', { name: 'Citation [1]' });
  await expect(card.getByText('Ana Lima · Green Science Press · 2023')).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
});

test('Settings: author and year for the whole team, kept in the wiki', async ({ page }) => {
  await open(page, { [SCRIPT]: cited, [LEAVES]: leaves, ...page2 });
  await expect(page.locator('sup.cite').first()).toHaveText('[1]');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await settings.getByLabel(/Author and year/).check();
  await settings.getByLabel('How the Sources list is written').selectOption('mla');
  await settings.getByRole('button', { name: 'Done' }).click();
  await expect(page.locator('sup.cite').first()).toHaveText('[Lima, 2023]');
  await expect(page.locator('sup.cite').nth(1)).toHaveText('[Style guide]');
  await expect.poll(() => readFile(page, 'wiki/citations.json').then(JSON.parse)).toEqual({ mark: 'author-year', style: 'mla' });
});

test('Print: marks and a Sources page, as options; plain wiki pages are left out', async ({ page }) => {
  await open(page, { [SCRIPT]: cited, [LEAVES]: leaves, ...page2 });
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Print…' }).click();
  const sheet = page.locator('.sheet');
  await expect(sheet.locator('sup.cite')).toHaveText(['[1]', '[1]']); // rows 1 and 5; the wiki page's mark is left out
  await expect(sheet.locator('.sources')).toContainText('Sources 1. Lima, A. (2023). How Leaves Make Food. Green Science Press. https://example.com/leaves');
  await page.getByLabel('Sources page at the end').uncheck();
  await expect(sheet.locator('.sources')).toHaveCount(0);
  await page.getByLabel('Citation marks in the text').uncheck();
  await expect(sheet.locator('sup.cite')).toHaveCount(0);
});

test('"Needs a source" clears itself once its row cites something', async ({ page }) => {
  const id = example.match(/<!-- id: (\w+) -->/)![1];
  await open(page, {
    [LEAVES]: leaves,
    [`Episode 03/.studio/comments/20261109T110000Z_kiva0flag.json`]:
      JSON.stringify({ v: 1, id: 'kiva0flag', kind: 'flag', who: 'Kiva', when: '2026-11-09T11:00:00Z', row: id, text: 'Needs a source' }),
  });
  await expect(page.getByRole('group', { name: 'Flags' })).toContainText('1 flagged');
  await select(page, 'Dialogue, row 1', 'tiny factory');
  await page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Cite' }).click();
  await page.getByRole('dialog', { name: 'Cite' }).getByRole('button', { name: /How Leaves Make Food/ }).click();
  await expect(page.getByRole('group', { name: 'Flags' })).toHaveCount(0);
});

test('a picture\'s credit: the quotes beside the file cite its source, then show a check; "Credit [1]" opens the card', async ({ page }) => {
  await open(page, { [LEAVES]: leaves });
  const row = page.locator('[data-row]').first();
  await row.hover();
  const add = row.getByRole('button', { name: /^Add a credit for / }).first();
  const name = (await add.getAttribute('aria-label'))!.replace('Add a credit for ', '');
  await expect(add.locator('.badge.x')).toHaveCount(1);
  await add.click();
  await page.getByRole('dialog', { name: 'Cite' }).getByRole('button', { name: /How Leaves Make Food/ }).click();
  await expect(row.getByRole('button', { name: 'Credit [1]' })).toBeVisible();
  await expect.poll(() => readFile(page, SCRIPT)).toMatch(/\n- [^\n]+ \[@how-leaves-make-food\]\n/);
  await row.hover();
  const done = row.getByRole('button', { name: `Credit for ${name}`, exact: true });
  await expect(done.locator('.badge.check')).toHaveCount(1);
  await done.click();
  await expect(page.getByRole('group', { name: 'Citation [1]' })).toBeVisible();
  await page.keyboard.press('Escape');
  await row.getByRole('button', { name: 'Credit [1]' }).click();
  await page.getByRole('group', { name: 'Citation [1]' }).getByRole('button', { name: 'Remove citation' }).click();
  await expect(row.getByRole('button', { name: 'Credit [1]' })).toHaveCount(0);
  await expect(row.getByRole('button', { name: `Add a credit for ${name}`, exact: true })).toBeVisible();
});
