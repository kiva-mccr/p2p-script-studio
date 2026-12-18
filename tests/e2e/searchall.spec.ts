import { expect, test } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

// IM-2: the script list's search box finds words in every script; a found row opens Write there, Find holding them.
const water = `---
title: The Water Cycle
status: in review
---

# Up

## 1 <!-- id: aa111 -->
Dialogue:
The sun warms the sea, and water rises as vapour. This is evaporation.

On screen:
Heat shimmer over the ocean.

# Down

## 2 <!-- id: bb222 -->
Dialogue:
Rain falls on the hills.

On screen:
Rain over a valley.

## 3 <!-- id: cc333 -->
Dialogue:
Rivers carry the water back to the sea, ready for evaporation again.

On screen:
Drone shot of a river.
`;
const files = {
  'Water/script.md': water,
  'Episode 03/script.md': readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8'),
  'Trailer/script.md': '---\ntitle: Trailer · Season 1\n---\n',
};

test('a word typed on the list shows the scripts and rows that say it; a row opens Write there, the word found', async ({ page }) => {
  await setUp(page, '', files);
  await expect(page.locator('a.row')).toHaveCount(3);
  const box = page.getByRole('searchbox', { name: 'Search every script' });
  await box.fill('evaportion'); // one letter left out: still found
  await expect(page.locator('a.row')).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: 'script' })).toHaveText('1 script · 2 rows');
  const hits = page.locator('a.hit');
  await expect(hits).toHaveText([/^Row 1 · Up · Dialogue.*This is evaporation\.$/, /^Row 3 · Down · Dialogue.*for evaporation again\.$/]);
  await expect(hits.nth(1).locator('mark')).toHaveText('evaporation');

  await hits.nth(1).click();
  await expect(page.getByRole('button', { name: 'Write', exact: true })).toHaveAttribute('aria-current', 'page');
  const find = page.getByRole('search', { name: 'Find and replace' });
  await expect(find.getByRole('textbox', { name: 'Find' })).toHaveValue('evaporation');
  await expect(find.getByRole('status')).toHaveText('2 of 2'); // on row 3's match, not the first in the script
  await expect(page.getByLabel('Dialogue, row 3')).toBeInViewport();
  await expect(page).not.toHaveURL(/find=/); // the mark is dropped once read, as ?review is
});

test('the box narrows by name too, and says plainly when nothing is found', async ({ page }) => {
  await setUp(page, '', files);
  const box = page.getByRole('searchbox', { name: 'Search every script' });
  await box.fill('trailer');
  await expect(page.locator('a.row')).toHaveCount(1);
  await expect(page.locator('a.row mark')).toHaveText('Trailer');
  await expect(page.locator('a.hit')).toHaveCount(0);

  await box.fill('chloroplast sunlit');
  await expect(page.getByRole('heading', { name: 'No script says “chloroplast sunlit”' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear the search' }).click();
  await expect(page.locator('a.row')).toHaveCount(3);

  await box.fill('leaf');
  await expect(page.locator('a.row')).toHaveCount(1);
  await expect(page.locator('a.hit')).toHaveCount(2); // rows 1 and 3; row 1's file names say it too, still one row
  await box.press('Escape');
  await expect(box).toHaveValue('');
  await expect(page.locator('a.row')).toHaveCount(3);
});

test('a search stays in its views and is used once: Published, Ctrl+F after, rows with no id', async ({ page }) => {
  await setUp(page, '', { ...files, 'Loose/script.md': '---\ntitle: Loose\n---\n\n## 1\nDialogue:\nA heron waits.\n\n## 2\nDialogue:\nThe heron eats.\n' });
  const box = page.getByRole('searchbox', { name: 'Search every script' });
  await box.fill('zzzq');
  await expect(page.getByRole('heading', { name: 'No script says “zzzq”' })).toBeVisible();
  await page.getByRole('button', { name: /^Published/ }).click();
  await expect(page.getByRole('heading', { name: 'No published videos yet' })).toBeVisible();
  await expect(page.getByRole('heading', { name: /No script says/ })).toHaveCount(0);
  await page.getByRole('button', { name: /^All/ }).click();

  await page.getByRole('searchbox', { name: 'Search every script' }).fill('heron'); // rows with no ids (KP-23)
  await expect(page.locator('a.hit')).toHaveCount(2);

  await page.getByRole('searchbox', { name: 'Search every script' }).fill('evaporation');
  await page.locator('a.hit').first().click();
  const find = page.getByRole('search', { name: 'Find and replace' });
  await expect(find.getByRole('textbox', { name: 'Find' })).toHaveValue('evaporation');
  await find.getByRole('button', { name: 'Close find' }).click();
  await page.getByLabel('Dialogue, row 2').click();
  await page.keyboard.press('Control+f');
  await expect(find.getByRole('textbox', { name: 'Find' })).toHaveValue(''); // the list's words were used once
});

test('the search\'s code failing to fetch says so, and the list stays whole', async ({ page }) => {
  // Whether a second try fetches again is the browser's choice (a failed module can stay failed until a reload):
  // CI's Chromium kept it failed, a local one fetched again, so only the message is held here.
  await page.route(/searchall[^/]*\.js/, (route) => route.abort());
  await setUp(page, '', files);
  await page.getByRole('searchbox', { name: 'Search every script' }).fill('water');
  await expect(page.getByRole('status').filter({ hasText: 'search' })).toHaveText("The search couldn't be fetched. Check the connection, then reload the page.");
  await expect(page.locator('a.row')).toHaveCount(3);
});
