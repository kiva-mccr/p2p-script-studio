import { expect, test, type Page } from './base';
import { bmp, setUp } from './folder';

// Pictures made once and shared (lib/madepics.ts, Kiva 2026-12-21: "the reloading of assets between views seems
// unoptimized"): coming back to Write from Review, Assets or History, or opening the Storyboard again, shows the
// same pictures (the same blob URLs), none made again.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1'));
  const row = (n: number) => `## ${n} <!-- id: r${n} -->\nDialogue:\nRow ${n} says a few words here.\n\nFiles:\n- assets/p${n}.bmp\n`;
  const files: Record<string, string> = { 'Pics/script.md': `# Pics\n\n${[1, 2, 3].map(row).join('\n')}` };
  for (const n of [1, 2, 3]) files[`Pics/assets/p${n}.bmp`] = 'base64:' + bmp(200 + 40 * n, 150).toString('base64');
  await setUp(page, '#/Pics', files);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

// The blob pictures shown in `where`, once their number stops growing.
async function pictures(page: Page, where = page.locator('body')) {
  const read = () => where.locator('img[src^="blob:"]').evaluateAll((all) => all.map((i) => (i as HTMLImageElement).src));
  let last = -1, now: string[] = [];
  await expect.poll(async () => {
    now = await read();
    const steady = now.length > 0 && now.length === last;
    last = now.length;
    return steady;
  }, { intervals: [300] }).toBe(true);
  return now;
}

test('Write shows the same pictures after Review, Assets and History, none made again', async ({ page }) => {
  const first = new Set(await pictures(page));
  for (const tab of ['Review', 'Assets', 'History']) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await page.getByRole('button', { name: 'Write', exact: true }).click();
    const again = await pictures(page);
    expect(again.filter((src) => !first.has(src)), `new pictures after ${tab}`).toEqual([]);
  }
});

test('the Storyboard opened again shows the same frames, none made again', async ({ page }) => {
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const layout = (name: string) => timeline.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name, exact: true });
  const board = timeline.getByTestId('storyboard');
  await expect(timeline.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await layout('Storyboard').click();
  const first = await pictures(page, board);
  await page.keyboard.press('Escape');
  await expect(board).toHaveCount(0);
  await layout('Storyboard').click();
  expect(await pictures(page, board)).toEqual(first);
});

test('Assets shows the same pictures when opened again', async ({ page }) => {
  const assets = page.getByRole('button', { name: 'Assets', exact: true });
  await assets.click();
  const first = new Set(await pictures(page, page.getByRole('region', { name: 'Assets' })));
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await assets.click();
  const again = await pictures(page, page.getByRole('region', { name: 'Assets' }));
  expect(again.filter((src) => !first.has(src))).toEqual([]);
});
