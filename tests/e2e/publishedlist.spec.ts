import { expect, test, type Page } from './base';
import { bmp, setUp, writeFile } from './folder';

// YT-1: published scripts on the list. The Published chip, the thumbnail and the video's title and date on the row;
// a Published view, a grid newest first; and the screen icon that opens the video in a new tab.
const script = (title: string, status: string) => `---\ntitle: ${title}\nstatus: ${status}\n---\n\n## 1 <!-- id: aaaa1 -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n- assets/leaf.jpg\n`;
const video = (title: string, when: string, link: string) => `---\ntitle: ${title}\nlink: ${link}\nthumbnail: assets/leaf.jpg\npublished: ${when}\n---\n\nAbout it.\n`;
const picture = 'base64:' + bmp(160, 90).toString('base64');
const files = {
  'Leaves/script.md': script('Why Leaves Change Colour', 'draft'),
  'Photosynthesis/script.md': script('How Photosynthesis Works', 'published'),
  'Photosynthesis/assets/leaf.jpg': picture,
  'Photosynthesis/video.md': video('How Photosynthesis Works, in 30 Seconds', '2026-12-10T10:00:00Z', 'https://videos.example/watch/abc'),
  'Rain/script.md': script('The Water Cycle', 'published'),
  'Rain/assets/leaf.jpg': picture,
  'Rain/video.md': video('Where Rain Comes From', '2026-11-28T10:00:00Z', 'javascript:window.pwned=1'),
};
const row = (page: Page, title: string) => page.getByRole('link', { name: new RegExp(`^${title}`) });

test('a published row has the chip, the thumbnail, the video’s title and date, and the icon that opens the video', async ({ page }) => {
  await setUp(page, '', files);
  const published = row(page, 'How Photosynthesis Works');
  await expect(published).toContainText('How Photosynthesis Works, in 30 Seconds · Dec 10');
  await expect(published).toContainText('Published');
  await expect(published.locator('img')).toBeVisible();
  // Only published rows are taller.
  const [tall, plain] = [await published.boundingBox(), await row(page, 'Why Leaves Change Colour').boundingBox()];
  expect(tall!.height).toBeGreaterThan(plain!.height);
  await expect(row(page, 'Why Leaves Change Colour').locator('img')).toHaveCount(0);

  // The icon: no words, the tip "Watch the video", a new tab at the pasted link. A link that isn't http(s) gets none.
  const watch = page.getByRole('link', { name: 'Watch the video' });
  await expect(watch).toHaveCount(1);
  await expect(watch).toHaveAttribute('href', 'https://videos.example/watch/abc');
  await expect(watch).toHaveAttribute('target', '_blank');
  await expect(watch).toHaveAttribute('title', 'Watch the video');
  await expect(watch).toHaveText('');
  // It sits in the thumbnail's top corner.
  const [icon, thumb] = [await watch.boundingBox(), await published.locator('img').boundingBox()];
  expect(icon!.x + icon!.width).toBeLessThanOrEqual(thumb!.x + thumb!.width);
  expect(icon!.y).toBeGreaterThanOrEqual(thumb!.y);
  // The rest of the row still opens the script.
  await published.getByText('How Photosynthesis Works, in 30 Seconds').click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('the Published view is a grid of the videos, newest first, and a card opens its script', async ({ page }) => {
  await setUp(page, '', files);
  await page.getByRole('button', { name: /^Published/ }).click();
  await expect(page.getByRole('button', { name: /^Published/ })).toHaveText('Published 2');
  const cards = page.locator('.card');
  await expect(cards).toHaveText([/How Photosynthesis Works, in 30 Seconds\s*Dec 10/, /Where Rain Comes From\s*Nov 28/]);
  await expect(cards.first().locator('img')).toBeVisible();
  await expect(cards.first().getByRole('link', { name: 'Watch the video' })).toHaveAttribute('href', 'https://videos.example/watch/abc');
  await expect(cards.nth(1).getByRole('link', { name: 'Watch the video' })).toHaveCount(0);
  // The view is remembered, and a change to video.md shows at the next look.
  await page.reload();
  await expect(cards).toHaveCount(2);
  await writeFile(page, 'Rain/video.md', video('Where Rain Really Comes From', '2026-12-11T10:00:00Z', 'https://videos.example/watch/rain'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(cards.first()).toContainText('Where Rain Really Comes From');
  await cards.first().getByText('Where Rain Really Comes From').click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Hello.');
  await expect(page).toHaveURL(/#\/Rain$/);
});

test('with nothing published the view says how a script gets there', async ({ page }) => {
  await setUp(page, '', { 'Leaves/script.md': script('Why Leaves Change Colour', 'draft') });
  await page.getByRole('button', { name: 'Published' }).click();
  await expect(page.getByRole('heading', { name: 'No published videos yet' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all 1' }).click();
  await expect(row(page, 'Why Leaves Change Colour')).toBeVisible();
});
