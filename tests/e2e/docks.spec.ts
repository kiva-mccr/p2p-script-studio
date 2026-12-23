import { expect, test, type Locator, type Page } from './base';
import { EXAMPLE } from './folder';

// The side panels as tabs that dock left or right (DK-1): drag a tab or use its menu, each side folds, grows to the
// middle, and the tabs keep their order.

const middle = async (el: Locator) => {
  const box = (await el.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const panel = (page: Page, side: 'left' | 'right') => page.locator(`aside.panel.${side}`);
const tabs = (page: Page, side: 'left' | 'right') => panel(page, side).getByRole('group', { name: 'Panel' }).getByRole('button');

// Carries a tab to x, dropping it there; `during` runs with the tab in the air.
async function carry(page: Page, tab: Locator, x: number, during?: () => Promise<void>) {
  await expect(page.locator('[data-dnd-dragging], [data-dnd-placeholder]')).toHaveCount(0); // the last one has glided home (Lift.md)
  const from = await middle(tab);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 12, from.y + 12, { steps: 3 });
  await page.mouse.move(x, 420, { steps: 10 });
  await during?.();
  await page.mouse.up();
}

test('a tab dragged out docks on the left, stays in order, and is remembered', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  await expect(tabs(page, 'right')).toHaveText(['Planning', /Comments/, 'Wiki']);

  // Wiki first, then Planning: on the left they read Planning, Wiki all the same.
  await carry(page, tabs(page, 'right').filter({ hasText: 'Wiki' }), 150, async () => {
    await expect(page.locator('.half.left.over')).toHaveText('Dock on the left');
    await expect(page.locator('.half.right.over')).toHaveCount(0);
  });
  await expect(page.getByRole('complementary', { name: 'Wiki' })).toHaveClass(/left/);
  await expect(tabs(page, 'right')).toHaveText(['Planning', /Comments/]);
  await carry(page, tabs(page, 'right').filter({ hasText: 'Planning' }), 150);
  await expect(tabs(page, 'left')).toHaveText(['Planning', 'Wiki']);
  await expect(tabs(page, 'right')).toHaveText([/Comments/]);
  // The left panel is left of the script, the right one right of it.
  const script = (await page.locator('main').boundingBox())!;
  expect((await panel(page, 'left').boundingBox())!.x).toBe(0);
  expect((await panel(page, 'left').boundingBox())!.width).toBe(380);
  expect((await panel(page, 'right').boundingBox())!.x).toBeGreaterThanOrEqual(script.x + script.width - 1);

  await page.reload();
  await expect(tabs(page, 'left')).toHaveText(['Planning', 'Wiki']);
  await expect(tabs(page, 'right')).toHaveText([/Comments/]);

  // Dropped on its own side, or called off with Esc, a tab stays where it was.
  await carry(page, tabs(page, 'left').filter({ hasText: 'Wiki' }), 200);
  await expect(tabs(page, 'left')).toHaveText(['Planning', 'Wiki']);
  await carry(page, tabs(page, 'left').filter({ hasText: 'Wiki' }), 1100, () => page.keyboard.press('Escape'));
  await expect(tabs(page, 'left')).toHaveText(['Planning', 'Wiki']);
  // And back to the right.
  await carry(page, tabs(page, 'left').filter({ hasText: 'Wiki' }), 1100);
  await expect(tabs(page, 'right')).toHaveText([/Comments/, 'Wiki']);
  await expect(page.getByRole('complementary', { name: 'Wiki' })).toHaveClass(/right/);
});

test("a tab's right-click menu moves it, folded on the edge too; a click still opens it", async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: /^Open comments/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the left side' }).click();
  await expect(tabs(page, 'left')).toHaveText([/Comments/]);
  // The right side is still folded, with the two tabs it has left.
  await expect(page.locator('aside.edge.right').getByRole('button')).toHaveText([/Planning/, /Wiki/]);

  // Folded, the left side's tab sits on the left edge and opens with a click.
  await page.getByRole('button', { name: 'Close comments' }).click();
  const edge = page.locator('aside.edge.left').getByRole('button', { name: /^Open comments/ });
  expect((await edge.boundingBox())!.x).toBe(0);
  await edge.click();
  await expect(page.getByRole('complementary', { name: 'Comments' })).toHaveClass(/left/);

  // Sent to the right side, which is folded, it arrives folded (DK-2), in its place among the tabs there.
  await tabs(page, 'left').first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the right side' }).click();
  await expect(page.locator('aside.edge.right').getByRole('button')).toHaveText([/Planning/, /Comments/, /Wiki/]);
  await expect(page.locator('aside.left, aside.panel')).toHaveCount(0);
});

test('a carried tab takes on the state of the side it lands on: folded stays folded, open stays open', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open the wiki' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the left side' }).click(); // nothing there yet: it opens
  await page.getByRole('button', { name: 'Close wiki' }).click();
  await page.getByRole('button', { name: 'Open planning' }).click();

  // An open panel's tab dropped on the folded side folds with it; the panel it left shows its next tab.
  await carry(page, tabs(page, 'right').filter({ hasText: 'Planning' }), 150);
  await expect(page.locator('aside.edge.left').getByRole('button')).toHaveText([/Planning/, /Wiki/]);
  await expect(panel(page, 'left')).toHaveCount(0);
  await expect(page.getByRole('complementary', { name: 'Comments' })).toHaveClass(/right/);
  await page.reload();
  await expect(page.locator('aside.edge.left').getByRole('button')).toHaveText([/Planning/, /Wiki/]);

  // And the other way: a folded tab dropped on the open side is shown there.
  await carry(page, page.locator('aside.edge.left').getByRole('button', { name: 'Open the wiki' }), 1100);
  await expect(page.getByRole('complementary', { name: 'Wiki' })).toHaveClass(/right/);
  await expect(tabs(page, 'right')).toHaveText([/Comments/, 'Wiki']);
  await expect(page.locator('aside.edge.left').getByRole('button')).toHaveText([/Planning/]);
  // Put down on its own folded side, a folded tab stays folded.
  await carry(page, page.locator('aside.edge.left').getByRole('button', { name: 'Open planning' }), 200);
  await expect(panel(page, 'left')).toHaveCount(0);
});

test('a reply being typed in Comments is still there after the tab moves sides, by drag and by the menu, or folds', async ({ page, studio }) => {
  const row = EXAMPLE.match(/<!-- id: (\w+) -->/)![1];
  const note = { v: 1, id: 'ana00001', kind: 'comment', who: 'Ana', when: '2026-11-10T09:00:00Z', row, field: 'on_screen', quote: 'sunlit leaf', text: 'Could we shoot a real leaf?' };
  await studio.openExample({ 'Episode 03/.studio/comments/20261110T090000Z_ana00001.json': JSON.stringify(note) });
  await page.getByRole('button', { name: /^Open comments/ }).click();
  const card = page.locator('article[data-id="ana00001"]');
  await card.getByRole('button', { name: 'Reply' }).click();
  await card.getByLabel('Reply').fill('Half a thought');

  await carry(page, tabs(page, 'right').filter({ hasText: 'Comments' }), 150);
  await expect(page.getByRole('complementary', { name: 'Comments' })).toHaveClass(/left/);
  await expect(card.getByLabel('Reply')).toHaveText('Half a thought');
  await card.getByLabel('Reply').fill('Half a thought, and more');
  await tabs(page, 'left').first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the right side' }).click();
  await expect(card.getByLabel('Reply')).toHaveText('Half a thought, and more');
  await page.getByRole('button', { name: 'Close comments' }).click();
  await page.getByRole('button', { name: /^Open comments/ }).click();
  await expect(card.getByLabel('Reply')).toHaveText('Half a thought, and more');

  // Cancelled, nothing is kept: the next Reply starts as it always did.
  await card.getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Close comments' }).click();
  await page.getByRole('button', { name: /^Open comments/ }).click();
  await expect(card.getByLabel('Reply')).toHaveCount(0);
});

test('each side grows to the middle over the script; one on each side meet there', async ({ page, studio }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await studio.openExample();
  await page.getByRole('button', { name: /^Open comments/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the left side' }).click();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const before = (await page.locator('main').boundingBox())!;

  await page.getByRole('button', { name: 'Open comments wide' }).click();
  await page.getByRole('button', { name: 'Open planning wide' }).click();
  const left = (await panel(page, 'left').boundingBox())!, right = (await panel(page, 'right').boundingBox())!;
  expect(left.x).toBe(0);
  expect(Math.abs(left.x + left.width - right.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(right.x + right.width - 1600)).toBeLessThanOrEqual(1);
  // The script keeps its place under them.
  expect((await page.locator('main').boundingBox())!).toEqual(before);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Narrow comments' })).toBeVisible();
  await page.getByRole('button', { name: 'Narrow planning' }).click();
  expect((await panel(page, 'right').boundingBox())!.width).toBe(380);
  // Folded and opened again, a grown side is back at its own width.
  await page.getByRole('button', { name: 'Close comments' }).click();
  await page.getByRole('button', { name: /^Open comments/ }).click();
  expect((await panel(page, 'left').boundingBox())!.width).toBe(380);
});

test('beside open sides Write folds columns for now to fit, and nothing is remembered', async ({ page, studio }) => {
  await studio.openExample(); // 1280 wide
  await page.getByRole('button', { name: /^Open comments/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the left side' }).click();
  // One side open and the other folded to its edge leave 834 px: Images & files already folds (KP-111).
  await expect(page.getByRole('button', { name: 'Show Images & files' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show On screen' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open planning' }).click();
  // 488 px are left: Images & files and On screen fold, Dialogue stays, and the page doesn't scroll sideways.
  for (const name of ['Images & files', 'On screen']) await expect(page.getByRole('button', { name: `Show ${name}` })).toBeVisible();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('write-folded') ?? '')).toBe('');

  // One opened by hand stays open while squeezed.
  await page.getByRole('button', { name: 'Show On screen' }).click();
  await expect(page.getByLabel('On screen, row 1')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('write-folded') ?? '')).toBe('');

  // A wider window folds less; one side folded, every column is back.
  await page.setViewportSize({ width: 1500, height: 800 });
  await expect(page.getByRole('button', { name: 'Show Images & files' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show On screen' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Close planning' }).click();
  await expect(page.getByRole('button', { name: /^Show / })).toHaveCount(0);
});

test('one open side folds columns for now on a narrower window, and the Undo toast stays over the script (KP-111, KP-116)', async ({ page, studio }) => {
  await page.setViewportSize({ width: 1100, height: 800 });
  await studio.openExample();
  await page.getByRole('button', { name: /^Open comments/ }).click();
  // 1100 less the panel's 380 and the margins leave 688: Images & files folds, and the page doesn't scroll sideways.
  await expect(page.getByRole('button', { name: 'Show Images & files' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Show On screen' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: 'Turn row 1 into a section' }).click();
  const toast = (await page.locator('[data-undo]').boundingBox())!;
  expect(toast.x + toast.width).toBeLessThanOrEqual((await panel(page, 'right').boundingBox())!.x);
});

test('in Review the plan docks left too, and the timeline starts where the left side ends', async ({ page, studio }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Move to the left side' }).click();
  await expect(page.getByRole('complementary', { name: 'Planning' })).toHaveClass(/left/);
  const drawer = page.locator('.timeline');
  await expect.poll(async () => (await drawer.boundingBox())!.x).toBe(380);
  // Up to the right side's folded tabs.
  const edge = (await page.locator('aside.edge.right').boundingBox())!;
  expect(Math.abs((await drawer.boundingBox())!.x + (await drawer.boundingBox())!.width - edge.x)).toBeLessThanOrEqual(1);

  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', /./);
  await expect(page.getByRole('complementary', { name: 'Planning' })).toHaveClass(/left/);
  await expect(tabs(page, 'left')).toHaveText(['Planning']);
  await expect(page.locator('aside.right')).toHaveCount(0);
});
