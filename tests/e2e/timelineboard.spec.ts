import { expect, pickLayout, test, type Page } from './base';

// BD-2 (Kiva's picks 2026-12-18): Storyboard is the timeline's fourth layout. It fills the window with Export /
// Share's storyboard; the frame under the playhead is outlined; a click moves the playhead to a frame, a double click
// goes there (back to the drawer, the row picked in Write); Esc comes back. Its settings are Export's.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const layoutButton = (page: Page, name: string) => timeline(page).getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name, exact: true });
const board = (page: Page) => timeline(page).getByTestId('storyboard');
const frame = (page: Page, n: number) => board(page).getByRole('figure', { name: `Frame ${n}`, exact: true });
// Under the board the tracks are hidden, the playhead's dot with them: read by its label, not its role.
const playhead = (page: Page) => timeline(page).locator('button[aria-label^="Playhead at"]');

async function openBoard(page: Page) {
  await expect(timeline(page).getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await layoutButton(page, 'Storyboard').click();
  await expect(layoutButton(page, 'Storyboard')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => board(page).getByRole('figure').count()).toBeGreaterThanOrEqual(6);
}

test('Storyboard fills the window with the frames; the playhead\'s frame is outlined; Esc comes back', async ({ page, studio }) => {
  await studio.openExample();
  await openBoard(page);
  const t = (await timeline(page).boundingBox())!, v = page.viewportSize()!;
  expect(Math.abs(t.width - v.width) < 1 && Math.abs(t.height - v.height) < 1).toBe(true);
  // The tracks stay under it, unseen; zoom and View are off the bar.
  await expect(timeline(page).getByRole('button', { name: /^Row 1 · / })).toBeHidden();
  await expect(timeline(page).getByRole('group', { name: 'Zoom' })).toHaveCount(0);
  await expect(frame(page, 1)).toHaveClass(/\bnow\b/);
  await expect(board(page).locator('.frame.now')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(board(page)).toHaveCount(0);
  await expect(timeline(page).getByRole('button', { name: /^Row 1 · / })).toBeVisible();
});

test('a click on a frame moves the playhead there and keeps the board; a double click goes to its row', async ({ page, studio }) => {
  await studio.openExample();
  await openBoard(page);
  const last = await board(page).getByRole('figure').count();
  // The last frame: its time is read off its own line.
  const when = (await frame(page, last).locator('.when b').textContent())!;
  await frame(page, last).getByRole('button').click();
  await expect(frame(page, last)).toHaveClass(/\bnow\b/);
  await expect(frame(page, 1)).not.toHaveClass(/\bnow\b/);
  await expect(layoutButton(page, 'Storyboard')).toHaveAttribute('aria-pressed', 'true');
  await expect(playhead(page)).toHaveAttribute('aria-label', new RegExp(`^Playhead at ${when.replace(/\.\d$/, '')}`));

  // A double click: back to the drawer, its row (named on the frame) picked and in view.
  const row = Number((await frame(page, last).locator('.where').textContent())!.match(/Row (\d+)/)![1]);
  await frame(page, last).getByRole('button').dblclick();
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(timeline(page).getByRole('button', { name: new RegExp(`^Row ${row} · `) })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel(`Dialogue, row ${row}`)).toBeInViewport();
});

test('Enter on a frame goes there; the ` key steps from Big preview to Storyboard', async ({ page, studio }) => {
  await studio.openExample();
  await expect(timeline(page).getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await pickLayout(page, 'Big preview'); // TL-3: Full grown; ` goes on to Storyboard
  await page.keyboard.press('Backquote');
  await expect(layoutButton(page, 'Storyboard')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => board(page).getByRole('figure').count()).toBeGreaterThanOrEqual(6);
  await frame(page, 2).getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(layoutButton(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
});

test('the board\'s ticks and size are Export / Share\'s, and Print… prints it', async ({ page, studio }) => {
  await page.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => void (window as unknown as { printed: number }).printed++;
  });
  await studio.openExample();
  await openBoard(page);
  const bar = timeline(page);
  await bar.getByRole('group', { name: 'Under each frame' }).getByLabel('On screen').check();
  await expect(board(page).locator('.screen').first()).toBeVisible();
  await bar.getByRole('group', { name: 'Frame size' }).getByRole('button', { name: 'L', exact: true }).click();
  await expect(board(page).locator('.line').first().getByRole('figure')).toHaveCount(3);

  await bar.getByRole('button', { name: 'Print…' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Storyboard…' }).click();
  await expect(page.getByRole('checkbox', { name: 'On screen' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'L' })).toBeChecked();
});

// TL-2a (Kiva's pick 2026-12-21, "Bigger frames"): on a wide window the frames reach both sides of the page; the count
// to a line stays the size's (M = 4).
test('on a wide window the board spans the whole width, the same frames to a line', async ({ page, studio }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await studio.openExample();
  await openBoard(page);
  const line = board(page).locator('.line').first();
  await expect(line.getByRole('figure')).toHaveCount(4);
  const edges = await board(page).evaluate((b) => {
    const page = b.parentElement!.getBoundingClientRect(), style = getComputedStyle(b.parentElement!);
    const figures = [...b.querySelector('.line')!.querySelectorAll('figure')].map((f) => f.getBoundingClientRect());
    return { room: page.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth),
      board: b.getBoundingClientRect().width, right: page.right - figures.at(-1)!.right };
  });
  expect(Math.abs(edges.board - edges.room)).toBeLessThan(20); // the page's own scroll bar at most
  expect(edges.right).toBeLessThan(40);
});
