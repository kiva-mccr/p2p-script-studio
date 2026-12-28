import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { changeFile, listFiles, readFile, setUp, writeChange, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';

async function openExample(page: Page) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, 'Episode 03/assets/leaf-closeup.jpg': 'jpg' });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

async function saved(page: Page) {
  await expect(page.getByRole('status')).toHaveText('Saved', { timeout: 10000 });
}

test('shows the three columns, sections and files', async ({ page }) => {
  await openExample(page);
  // The folder is an icon back to the list (mock-up 30); its name is in the label and the tooltip.
  const back = page.getByRole('link', { name: 'Back to Video Scripts' });
  await expect(back).toHaveAttribute('title', 'Back to Video Scripts');
  await expect(back).toHaveText('');
  await expect(page.locator('header .title')).toHaveText('How Photosynthesis Works');
  await expect(page.getByLabel('Section title')).toHaveCount(3);
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect(page.getByRole('button', { name: /^leaf-closeup\.jpg/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Chloroplast zoom animation' })).toHaveAttribute('href', 'https://example.com/chloroplast-zoom.mp4');
});

test('the Write · Review · History · Assets tabs sit in the middle of the bar (#188)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openExample(page);
  const [tabs, bar] = await Promise.all([page.getByRole('navigation', { name: 'Mode' }).boundingBox(), page.locator('header').boundingBox()]);
  expect(Math.abs(tabs!.x + tabs!.width / 2 - (bar!.x + bar!.width / 2))).toBeLessThan(4);
  expect(bar!.height).toBeLessThan(80); // still one line at 1280
});

test('saves on its own after you stop typing, and adds you as an author', async ({ page }) => {
  await openExample(page);
  await page.getByLabel('Dialogue, row 1').fill('Every leaf is a tiny factory.');
  await expect(page.getByRole('status')).toHaveText('Editing…');
  await saved(page);
  const text = await readFile(page, SCRIPT);
  expect(text).toContain('Dialogue:\nEvery leaf is a tiny factory.\n');
  expect(text).toContain('authors: [Kiva, Sam]');
  // Nothing else changed.
  expect(text).toBe(example.replace('Every leaf you have ever seen is running a tiny factory.', 'Every leaf is a tiny factory.'));
});

test('rows can be added, moved and deleted', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Add a row below row 1' }).click();
  await page.getByLabel('Dialogue, row 2').fill('A new line.');
  await page.getByRole('button', { name: 'Move row 2 up' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('A new line.');
  await page.getByRole('button', { name: 'Delete row 6' }).click();
  await expect(page.getByText('Row 6 deleted.')).toBeVisible();
  await saved(page);
  const text = await readFile(page, SCRIPT);
  expect(text).toMatch(/## 1 <!-- id: [a-z0-9]{5} -->\nDialogue:\nA new line\.\n/);
  expect(text).toContain('## 2 <!-- id: k3f9a -->');
  expect(text).not.toContain('z4r5e');
  expect(text.match(/^## /gm)).toHaveLength(5);
});

test('a file picked is copied into assets/ and listed', async ({ page }) => {
  await openExample(page);
  await page.getByLabel('Dialogue, row 2').hover();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).nth(1).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles({ name: 'sun icon.png', mimeType: 'image/png', buffer: Buffer.from('png') });
  await expect(page.getByRole('button', { name: /^sun icon\.png/ })).toBeVisible();
  await saved(page);
  expect(await readFile(page, 'Episode 03/assets/sun icon.png')).toBe('png');
  expect(await readFile(page, SCRIPT)).toContain('- assets/music-bed.mp3\n- assets/sun icon.png\n');
});

test('a link or a note can be added to the files', async ({ page }) => {
  await openExample(page);
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).first().click();
  await page.getByRole('menuitem', { name: 'Describe what to find' }).click();
  await expect(page.getByLabel('Link or description')).toBeFocused(); // KP-83: {@attach focusNow}
  await page.getByLabel('Link or description').fill('Drone shot of a forest (to find)');
  await page.getByLabel('Link or description').press('Enter');
  await saved(page);
  expect(await readFile(page, SCRIPT)).toContain('- assets/leaf-push-in.mp4\n- Drone shot of a forest (to find)\n');
});

test('a link gets a name: it shows the name and its site, and the pencil renames it (AP-23)', async ({ page }) => {
  await openExample(page);
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).first().click();
  await page.getByRole('menuitem', { name: 'Paste a link' }).click();
  await expect(page.getByLabel('Name for the link')).toHaveCount(0); // words get no name box
  await page.getByLabel('Link or description').fill('https://www.vimeo.com/channels/staffpicks/812345678?t=41');
  await page.getByLabel('Name for the link').fill('Chloroplast animation');
  await page.getByLabel('Name for the link').press('Enter');
  await saved(page);
  expect(await readFile(page, SCRIPT)).toContain('- [Chloroplast animation](https://www.vimeo.com/channels/staffpicks/812345678?t=41)\n');
  const link = page.getByRole('link', { name: 'Chloroplast animation' });
  await expect(link).toHaveAttribute('title', 'https://www.vimeo.com/channels/staffpicks/812345678?t=41');
  await expect(page.locator('.chip', { has: link }).locator('.site')).toHaveText('· vimeo.com');

  // AR-7: a click still opens the link, after the wait for a second click; a double-click renames it and opens nothing.
  const [opened] = await Promise.all([page.context().waitForEvent('page'), link.click()]);
  await opened.close();
  let tabs = 0;
  page.context().on('page', () => tabs++);
  await link.dblclick();
  await expect(page.getByLabel('Name for the link')).toHaveValue('Chloroplast animation');
  await page.waitForTimeout(400); // past the wait for a second click: no tab may open
  expect(tabs).toBe(0);
  await page.getByLabel('Name for the link').press('Escape');
  // By keyboard too, pencil or not (CR-12): F2 on the link.
  await link.focus();
  await page.keyboard.press('F2');
  await expect(page.getByLabel('Name for the link')).toHaveValue('Chloroplast animation');
  await page.getByLabel('Name for the link').press('Escape');

  await page.getByRole('button', { name: 'Rename Chloroplast animation' }).click();
  await expect(page.getByLabel('Name for the link')).toHaveValue('Chloroplast animation');
  await page.getByLabel('Name for the link').fill('');
  await page.getByLabel('Name for the link').press('Enter');
  await saved(page);
  expect(await readFile(page, SCRIPT)).toContain('- https://www.vimeo.com/channels/staffpicks/812345678?t=41\n');
  await expect(page.getByRole('link', { name: 'vimeo.com/channels/staffpicks/812345678?t=41', exact: true })).toBeVisible();
});

test("a placeholder's words can be edited: the pencil, a double-click or F2, Enter saves, Escape keeps them", async ({ page }) => {
  await openExample(page);
  const words = page.locator('.words', { hasText: 'Park b-roll of a deep breath (to film)' });
  await words.hover();
  await page.getByRole('button', { name: 'Edit Park b-roll of a deep breath (to film)' }).click();
  const box = page.getByLabel('Placeholder');
  await expect(box).toHaveValue('Park b-roll of a deep breath (to film)');
  await box.fill('Drone shot of a lake (to film)');
  await box.press('Enter');
  await saved(page);
  expect(await readFile(page, SCRIPT)).toContain('- Drone shot of a lake (to film)\n');

  // Dispatched: in this small window a real click scrolls the row under the folded timeline's preview.
  await page.locator('.words', { hasText: 'Drone shot of a lake (to film)' }).dispatchEvent('dblclick');
  await box.fill('Not kept');
  await box.press('Escape');
  await expect(box).toHaveCount(0);
  await page.locator('.words', { hasText: 'Drone shot of a lake (to film)' }).focus();
  await page.keyboard.press('F2');
  await expect(box).toHaveValue('Drone shot of a lake (to film)');
});

test('a row\'s Add is the Add dropdown; its menu and its box close on Escape and on a click outside (AS-19, #263)', async ({ page }) => {
  await openExample(page);
  const add = page.getByRole('button', { name: "Add to row 1's files" });
  const menu = page.getByRole('menu', { name: 'Add' });
  const box = page.getByLabel('Link or description');
  await page.getByLabel('Dialogue, row 1').hover();
  await add.click();
  await expect(menu.getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…', 'Paste a link', 'Describe what to find']);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(add).toBeFocused();
  // Paste a link and Describe what to find open one small box in the cell; Esc takes it away, back to Add.
  await add.click();
  await menu.getByRole('menuitem', { name: 'Describe what to find' }).click();
  await expect(box).toBeFocused();
  await expect(box).toHaveAttribute('placeholder', 'Describe what to find');
  await box.press('Escape');
  await expect(box).toHaveCount(0);
  await expect(add).toBeFocused();
  await add.click();
  await menu.getByRole('menuitem', { name: 'Paste a link' }).click();
  await expect(box).toHaveAttribute('placeholder', 'Paste a link');
  await box.fill('kept while you click in the box');
  await box.click();
  await expect(box).toHaveValue('kept while you click in the box');
  await page.getByLabel('On screen, row 2').click();
  await expect(box).toHaveCount(0);
  await expect(page.getByLabel('On screen, row 2')).toBeFocused();
});

test('with the row-add helper off, a row\'s Add is the plain + Add unfolding its form; the words typed are added (AS-19)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'row-add'));
  await openExample(page);
  await page.getByLabel('Dialogue, row 1').hover();
  await expect(page.getByRole('button', { name: "Add to row 1's files" })).toHaveCount(0);
  await page.getByRole('button', { name: '+ Add' }).first().click();
  await expect(page.getByRole('button', { name: 'Choose a file…' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reuse a file…' })).toBeVisible();
  const box = page.getByLabel('Link or description');
  await expect(box).toHaveAttribute('placeholder', 'or paste a link, or describe it');
  await box.fill('a close-up of a stoma');
  await box.press('Enter');
  await expect(box).toHaveCount(0);
  await expect(page.getByText('a close-up of a stoma')).toBeVisible();
});

test("a missing asset says so instead of failing", async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'icons-ingredients.svg', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText("isn't in the script's folder");
});

test('a change someone else saved shows up on its own', async ({ page }) => {
  await openExample(page);
  await writeFile(page, SCRIPT, example.replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.'));
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.', { timeout: 10000 });
});

// KP-24: folding in someone's change made every row anew, so the box being typed in (or clicked while opening
// folded in the saves since) was replaced and lost its cursor. Rows the change didn't touch are kept as they are.
test("someone's change to another row keeps the box you are in and its cursor (KP-24)", async ({ page }) => {
  await openExample(page);
  const box = page.getByLabel('Dialogue, row 1', { exact: true });
  await box.click();
  await box.evaluate((b: HTMLTextAreaElement) => b.setSelectionRange(5, 9));
  const before = await box.elementHandle();
  await writeChange(page, 'Episode 03', 'Ana', example, example.replace('Sun, water drop', 'Sun and water drop'));
  await expect(page.getByLabel('On screen, row 2')).toHaveValue(/^Sun and water drop/, { timeout: 10000 });
  // Row 1's dialogue box is the same box, still focused, with the same selection.
  expect(await before!.evaluate((b) => b.isConnected && b === document.activeElement)).toBe(true);
  expect(await box.evaluate((b: HTMLTextAreaElement) => [b.selectionStart, b.selectionEnd])).toEqual([5, 9]);
  await page.keyboard.type('X');
  await expect(box).toHaveValue('EveryXf you have ever seen is running a tiny factory.');
});

test('a row clicked while opening folds in earlier saves keeps its cursor (KP-24)', async ({ page }) => {
  const [path, text] = changeFile('Episode 03', 'Ana', example, example.replace('Sun, water drop', 'Sun and water drop'));
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, [path]: text });
  const box = page.getByLabel('Dialogue, row 1', { exact: true });
  await expect(box).toBeVisible();
  const first = await box.elementHandle();
  await box.click();
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
  await expect(page.getByLabel('On screen, row 2')).toHaveValue(/^Sun and water drop/);
  expect(await first!.evaluate((b) => b.isConnected && b === document.activeElement)).toBe(true);
});

test('a link to a script that is not there says so', async ({ page }) => {
  await setUp(page, '#/Episode%2099');
  await expect(page.getByRole('heading', { name: 'No script called "Episode 99"' })).toBeVisible();
});

test('the save status sits beside the title, and the bar stays on one line at 1280 px with Play and a draft (AP-16)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setUp(page, '#/Episode%2003', {
    'Episode 03/script.md': example.replace('status: in review', 'status: draft'), // shows Send for review, the widest
    'Episode 03/voice/row-k3f9a.json': JSON.stringify({ by: 'Alex', at: 1, seconds: 14, text: 'x' }),
  });
  await expect(page.getByRole('button', { name: 'Send for review' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible();
  await expect(page.locator('header .voice')).toHaveText('0:14 of 0:35 recorded');
  await expect(page.locator('header .crumbs').getByRole('status')).toHaveText('Saved');
  // The length follows Saved, as "Saved · 0:14/0:35" (mock-up 30, A), not among the buttons.
  await expect(page.locator('header .crumbs .status + .voice')).toHaveText('0:14 of 0:35 recorded');
  await expect(page.locator('header .right .voice')).toHaveCount(0);
  const middles = await page.locator('header > *, header .right > *').evaluateAll((els) =>
    els.map((el) => { const r = el.getBoundingClientRect(); return r.top + r.height / 2; }));
  expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(2); // everything shares one line
  // The name stays readable: the bar wraps before the title shrinks to a stub.
  expect((await page.locator('header .title').boundingBox())!.width).toBeGreaterThan(100);
});

test('the Write, Review, History, Assets switch keeps its place between tabs (KP-115)', async ({ page, studio }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await studio.openExample();
  const modes = page.getByRole('navigation', { name: 'Mode' });
  const go = async (tab: string) => {
    await modes.getByRole('button', { name: new RegExp(`^${tab}`) }).click({ force: true }); // Write may be closed (RF-1)
    await expect(modes.getByRole('button', { name: new RegExp(`^${tab}`) })).toHaveAttribute('aria-current', 'page');
  };
  await go('Review'); // Send back and Approve: the buttons beside the switch at their widest
  const at = async () => Math.round((await modes.boundingBox())!.x + (await modes.boundingBox())!.width);
  const right = await at();
  for (const tab of ['History', 'Assets', 'Write', 'Review']) {
    await go(tab);
    await expect.poll(at).toBe(right); // it moved about 85 px between Write and Review
  }
  const bar = (await page.locator('header').filter({ has: modes }).boundingBox())!;
  expect(bar.height).toBeLessThan(80); // still one line at 1280
});

test('the column headings stay in view while scrolling, under the top bar (UX-4)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 });
  await openExample(page);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  const bar = (await page.locator('header').filter({ has: page.getByRole('navigation', { name: 'Mode' }) }).boundingBox())!;
  expect(bar.y).toBe(0);
  const box = await page.locator('.head.grid').boundingBox();
  expect(Math.abs(box!.y - bar.height)).toBeLessThan(2);
});

test('a delete can be undone, without any browser dialog', async ({ page }) => {
  page.on('dialog', () => {
    throw new Error('a browser dialog was shown');
  });
  await openExample(page);
  await page.getByRole('button', { name: 'Delete row 1' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue(/It needs three simple ingredients/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Every leaf you have ever seen is running a tiny factory.');
  await saved(page);
  expect(await readFile(page, SCRIPT)).toBe(example);
});

test('every delete in a row of them can be undone from the toast, newest first', async ({ page }) => {
  await openExample(page);
  const firsts: string[] = [];
  for (let i = 0; i < 5; i++) {
    firsts.push(await page.getByLabel('Dialogue, row 1').inputValue());
    await page.getByRole('button', { name: 'Delete row 1' }).click();
    await expect(page.locator('.toasts [data-undo]')).toContainText('Row 1 deleted.');
  }
  for (const first of firsts.reverse()) {
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByLabel('Dialogue, row 1')).toHaveValue(first);
  }
  await expect(page.locator('.toasts [data-undo]')).toHaveCount(0);
  await saved(page);
  expect(await readFile(page, SCRIPT)).toBe(example);
  // Ctrl+Z still goes one step at a time: the first delete again, undone by the keys.
  await page.getByRole('button', { name: 'Delete row 1' }).click();
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('Control+z');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue(firsts.at(-1)!);
});

test('the Undo toast goes after 5 seconds, or at once when you carry on', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('undo-for')); // the real 5 seconds
  await page.clock.install();
  await openExample(page);
  const toast = page.locator('.toasts [data-undo]');
  await page.getByRole('button', { name: 'Delete row 1' }).click();
  await expect(toast).toContainText('Row 1 deleted.');
  await page.keyboard.press('Tab'); // reaching for Undo by keyboard keeps it
  await page.clock.runFor(4000);
  await expect(toast).toBeVisible();
  await page.clock.runFor(1000);
  await expect(toast).toHaveCount(0);
  // Clicking into a row to carry on writing: the toast goes.
  await page.getByRole('button', { name: 'Delete row 1' }).click();
  await expect(toast).toContainText('Row 1 deleted.');
  await page.getByLabel('Dialogue, row 2').click();
  await expect(toast).toHaveCount(0);
});

test('each tab keeps your place: Write, Review and back lands where you were (UX-3)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openExample(page);
  // Until the takes are read each row says "Reading the take…", then that line goes and the rows get shorter: the
  // place was taken before that, and the page moved under it (one run in five slowed 6×; once in a full run under load).
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
  await page.getByLabel('Dialogue, row 5').evaluate((el) => el.scrollIntoView({ block: 'center' })); // row 5: rows are shorter since RM-1
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(400);
  const write = await page.evaluate(() => scrollY);
  // A button in the top bar takes the focus without moving the page (html's scroll padding counted it as hidden).
  await page.getByRole('button', { name: /^Review/ }).focus();
  expect(await page.evaluate(() => scrollY)).toBe(write);
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', 'page');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0); // Review opens at its top the first time
  // The wheel is one go: wait until Review is drawn long enough to scroll (under load it came while the page was still
  // a screen high, and scrolled nothing; one run in 24 at eight workers, on main too).
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(300);
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(200);
  const review = await page.evaluate(() => scrollY);
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(write);
  await page.waitForTimeout(500); // Write's height settles after it shows: the place is held through that
  expect(await page.evaluate(() => scrollY)).toBe(write);
  await expect(page.getByLabel('Dialogue, row 4')).toBeInViewport();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(review);
});

test('a file taken out of a row comes back with Undo (UX-10)', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Remove leaf-closeup.jpg' }).click();
  await expect(page.getByRole('button', { name: 'Remove leaf-closeup.jpg' })).toHaveCount(0);
  await expect(page.locator('.toasts')).toContainText('leaf-closeup.jpg removed from row 1.');
  await page.locator('.toasts').getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Remove leaf-closeup.jpg' })).toBeAttached();
  await saved(page);
  expect(await readFile(page, SCRIPT)).toBe(example);
});

test('a row turns into a section where it is, and a section back into a row, with Undo (AP-30)', async ({ page }) => {
  // Row 2 reads like a heading, with a mark and a line break, and nothing in its other columns.
  const script = example.replace(/It needs three simple ingredients[^]*?music-bed\.mp3\n/, 'Part **two**:\nmaking sugar\n');
  await setUp(page, '#/Episode%2003', { [SCRIPT]: script, 'Episode 03/assets/leaf-closeup.jpg': 'jpg' });
  await page.getByLabel('Dialogue, row 2').hover();
  await page.getByRole('button', { name: 'Turn row 2 into a section' }).click();
  await expect(page.getByText('Row 2 is now a section.')).toBeVisible();
  await expect(page.getByLabel('Section title')).toHaveCount(4);
  await expect(page.getByLabel('Section title').nth(1)).toHaveValue('Part two: making sugar');
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue(/Inside each cell/);
  await saved(page);
  let text = await readFile(page, SCRIPT);
  expect(text).toContain('- assets/leaf-push-in.mp4\n\nTimeline: clip runs\n\n# Part two: making sugar\n\n# Inside the leaf\n');
  expect(text).not.toContain('p8x2m');
  await page.getByRole('button', { name: 'Undo' }).click();
  await saved(page);
  text = await readFile(page, SCRIPT);
  expect(text).toContain('## 2 <!-- id: p8x2m -->\nDialogue:\nPart **two**:\nmaking sugar\n');
  expect(text).not.toContain('# Part two');

  // A row with On screen and files keeps them in a row under the new section.
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: 'Turn row 1 into a section' }).click();
  await expect(page.getByLabel('Section title').nth(1)).toHaveValue('Every leaf you have ever seen is running a tiny factory.');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await page.getByRole('button', { name: 'Undo' }).click();

  // A section turns back into a row, its title the dialogue.
  await page.getByLabel('Section title').nth(2).hover();
  await page.getByRole('button', { name: 'Turn section into a row' }).nth(2).click();
  await expect(page.getByText('Section "Wrap-up" is now a row.')).toBeVisible();
  await expect(page.getByLabel('Section title')).toHaveCount(2);
  await expect(page.getByLabel('Dialogue, row 5')).toHaveValue('Wrap-up');
  await saved(page);
  text = await readFile(page, SCRIPT);
  expect(text).not.toContain('# Wrap-up');
  expect(text).toMatch(/## 5 <!-- id: [a-z0-9]{5} -->\nDialogue:\nWrap-up\n/);
});

test('images show a preview', async ({ page }) => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="40"><rect width="80" height="40" fill="green"/></svg>';
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, 'Episode 03/assets/icons-ingredients.svg': svg });
  const thumb = page.getByRole('button', { name: 'Open icons-ingredients.svg' });
  await expect(thumb).toBeVisible();
  expect(await thumb.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(80);
  // A file that is missing, or not a real image, shows no preview.
  await expect(page.getByRole('button', { name: 'Open glucose-model.png' })).toHaveCount(0);
});

test('Export / Share holds Copy link above the exports; menus close on Esc or a click elsewhere', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openExample(page);
  const exportButton = page.getByRole('button', { name: 'Export / Share' });
  await exportButton.click();
  await expect(exportButton).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.menu > button')).toHaveText(
    ['Print…', 'Storyboard…', 'Fountain (.fountain)', 'Final Draft (.fdx)', 'Voice-over (.mp3, .wav)', 'Resolve / Premiere (.zip)', 'Video (.mp4)', 'Subtitles (.srt, .vtt)', 'Published video', 'Screen with an assistant…']); // the last: WL-2f
  await expect(page.locator('.menu .group')).toHaveText(['Export', 'Pre-screen']);
  await expect(page.locator('.menu .share .label')).toHaveText(['Link', 'Teams message']);
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu')).toHaveCount(0);
  await exportButton.click();
  await page.getByLabel('Dialogue, row 1').click();
  await expect(page.locator('.menu')).toHaveCount(0);
  await exportButton.click();
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/#\/Episode%2003\?review$/);
  await expect(page.locator('.menu')).toHaveCount(0); // closes a moment later
});

test('Export / Share shows the link itself and the Teams message as it will look (#234)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openExample(page);
  await page.getByRole('button', { name: 'Export / Share' }).click();
  const field = page.getByLabel('Link to this script');
  await expect(field).toHaveValue(/#\/Episode%2003\?review$/);
  await expect(field).toHaveAttribute('readonly', '');
  const preview = page.getByLabel('How it looks in Teams');
  await expect(preview.locator('a b')).toHaveText('How Photosynthesis Works');
  await expect(preview).toContainText(/In review · \d+ rows · \d+:\d\d read aloud/);
  await expect(preview.getByText('Open in P2P Script Studio')).toBeVisible();
  // A picture of the message: its links can't be followed or tabbed to from here.
  await expect(preview).toHaveAttribute('inert', '');
  // Long lines (the credits) wrap inside the box: the bar's nowrap once ran them out of it on the live site.
  await expect(preview).toHaveCSS('white-space', 'normal');
  expect(await preview.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // The preview is what Copy for Teams puts on the clipboard.
  const shown = await preview.innerHTML();
  await page.getByRole('button', { name: 'Copy for Teams' }).click();
  await expect(page.getByRole('button', { name: 'Copied, paste it in Teams' })).toBeVisible();
  const html = await page.evaluate(async () => (await (await navigator.clipboard.read())[0].getType('text/html')).text());
  expect(shown.replaceAll(' data-hide=""', '').replace(/<span>(.*?)<\/span>/g, '$1')).toContain(html.replace(/^<meta[^>]*>/, '')); // the preview marks the script's parts for Cover
  // The link's Copy says Copied, and copies what the field shows.
  await expect(page.locator('.menu')).toHaveCount(0);
  await page.getByRole('button', { name: 'Export / Share' }).click();
  const value = await field.inputValue();
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByRole('button', { name: 'Link copied' })).toHaveText('Copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value);
});

test('a shared link opens the script on Review; the mark leaves the address, and a plain link opens Write', async ({ page }) => {
  await setUp(page, '#/Episode%2003?review', { 'Episode 03/script.md': example });
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', 'page');
  expect(new URL(page.url()).hash).toBe('#/Episode%2003');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Write' })).toHaveAttribute('aria-current', 'page');
});

test('the ⋯ menu holds Find and replace, the Teleprompter, Credits, Plugins, Settings and Archive script; only one menu is open at a time', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await expect(page.locator('.menu > button')).toHaveText(['Find and replace', 'Teleprompter', 'Credits', 'Plugins', 'Settings', 'Archive script']);
  await page.keyboard.press('Escape');
  await expect(page.locator('.menu')).toHaveCount(0);
});

test('Copy for Teams puts the title, status and facts on the clipboard, formatted and as plain text', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openExample(page);
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Copy for Teams' }).click();
  await expect(page.getByRole('button', { name: 'Copied, paste it in Teams' })).toBeVisible();
  const [html, text] = await page.evaluate(async () => {
    const [item] = await navigator.clipboard.read();
    return Promise.all(['text/html', 'text/plain'].map(async (type) => (await item.getType(type)).text()));
  });
  expect(html).toMatch(/<a href="[^"]*#\/Episode%2003\?review"><b>How Photosynthesis Works<\/b><\/a>/);
  expect(html).toContain('<b>In review</b>');
  expect(html).toContain('Open in P2P Script Studio</a>');
  const lines = text.split('\n');
  expect(lines[0]).toBe('How Photosynthesis Works');
  expect(lines[1]).toMatch(/^In review · \d+ rows · \d+:\d\d read aloud$/);
  expect(lines.at(-1)).toMatch(/#\/Episode%2003\?review$/);
  await expect(page.locator('.menu')).toHaveCount(0);
});

test('Fountain opens the export screen and saves the script as a .fountain file named after it', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Fountain (.fountain)' }).click();
  await expect(page.getByLabel('Preview').locator('pre')).toContainText('[[Row 1]]');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .fountain' }).click()]);
  expect(file.suggestedFilename()).toBe('How Photosynthesis Works.fountain');
  const text = readFileSync(await file.path(), 'utf8');
  expect(text).toMatch(/^Title: How Photosynthesis Works\n/);
  expect(text).toContain('Draft date: Draft');
  expect(text).toContain('[[Row 1]]');
  expect(text).toContain('\nNARRATOR\n');
  await expect(page.locator('.menu')).toHaveCount(0);
});

test('Final Draft saves the script as an .fdx file that is well-formed XML', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Final Draft (.fdx)' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .fdx' }).click()]);
  expect(file.suggestedFilename()).toBe('How Photosynthesis Works.fdx');
  const text = readFileSync(await file.path(), 'utf8');
  const parsed = await page.evaluate((xml) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    return { error: !!doc.querySelector('parsererror'), types: [...doc.querySelectorAll('Content > Paragraph')].map((p) => p.getAttribute('Type')) };
  }, text);
  expect(parsed.error).toBe(false);
  expect(parsed.types.slice(0, 5)).toEqual(['Scene Heading', 'General', 'Action', 'Character', 'Dialogue']);
  expect(text).toContain('<Text>Draft · In review · ');
});

test('columns fold away and come back, remembered in this browser', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Fold On screen away' }).click();
  await page.getByRole('button', { name: 'Fold Images & files away' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^leaf-closeup\.jpg/ })).toHaveCount(0);
  // A row with something in a folded column shows a dot; the dialogue takes the width.
  await expect(page.getByTitle('On screen has something here').first()).toBeVisible();
  const wide = (await page.getByLabel('Dialogue, row 1').boundingBox())!.width;
  expect(wide).toBeGreaterThan(700);
  // The last column open can't fold.
  await expect(page.getByRole('button', { name: 'Fold Dialogue away' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.getByLabel('On screen, row 1')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show On screen' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect(page.getByRole('button', { name: 'Fold Dialogue away' })).toBeVisible();
});

// Chrome and Edge take back the OK to edit the folder after a while in the background. The test's folder stands in:
// `lose()` makes the browser say "prompt" and refuse writes until Allow editing asks again.
async function fakeAccess(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { noAccess: boolean; asked: number };
    w.noAccess = false;
    w.asked = 0;
    const proto = FileSystemHandle.prototype as unknown as Record<string, (o: unknown) => Promise<string>>;
    proto.queryPermission = async () => (w.noAccess ? 'prompt' : 'granted');
    proto.requestPermission = async () => (w.asked++, (w.noAccess = false), 'granted');
    const write = FileSystemFileHandle.prototype.createWritable;
    FileSystemFileHandle.prototype.createWritable = function (...args) {
      if (w.noAccess) return Promise.reject(new DOMException('No access', 'NotAllowedError'));
      return write.apply(this, args);
    };
  });
}
const lose = (page: Page) => page.evaluate(() => ((window as unknown as { noAccess: boolean }).noAccess = true));

test('when the browser takes back access, a save waits for Allow editing and then saves what was typed', async ({ page }) => {
  await fakeAccess(page);
  await openExample(page);
  await lose(page);
  await page.getByLabel('Dialogue, row 1').fill('Typed after access ran out.');
  const status = page.getByRole('status');
  await expect(status).toHaveText('Not saved: the browser needs your OK to edit the folder', { timeout: 10000 });
  // More typing is kept in the page, and no retries pile up.
  await page.getByLabel('Dialogue, row 2').fill('And more.');
  await expect(status).toHaveText('Not saved: the browser needs your OK to edit the folder');
  expect(await readFile(page, SCRIPT)).toBe(example);
  await page.getByRole('button', { name: 'Allow editing' }).click();
  await saved(page);
  await expect(page.getByRole('button', { name: 'Allow editing' })).toHaveCount(0);
  const text = await readFile(page, SCRIPT);
  expect(text).toContain('Dialogue:\nTyped after access ran out.\n');
  expect(text).toContain('Dialogue:\nAnd more.\n');
});

test('lost access shows before a save fails, with the 5 s check', async ({ page }) => {
  await fakeAccess(page);
  await openExample(page);
  await lose(page);
  await expect(page.getByRole('button', { name: 'Allow editing' })).toBeVisible({ timeout: 10000 });
  await page.getByRole('button', { name: 'Allow editing' }).click();
  await saved(page);
  expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(1);
});

// Fails the next `times` writes of Sam's change files, as a busy shared folder might.
async function failWrites(page: Page, times: number) {
  await page.evaluate((times) => {
    const write = FileSystemFileHandle.prototype.createWritable;
    let fails = times;
    FileSystemFileHandle.prototype.createWritable = function (...args) {
      if (this.name.endsWith('_sam.json') && fails-- > 0) return Promise.reject(new DOMException('Busy', 'NoModificationAllowedError'));
      return write.apply(this, args);
    };
  }, times);
}

test('a write that fails for a moment is tried again quietly', async ({ page }) => {
  await openExample(page);
  await failWrites(page, 2);
  const shown: string[] = [];
  await page.exposeFunction('seen', (text: string) => shown.push(text));
  await page.evaluate(() => {
    const status = document.querySelector('[role=status]')!;
    new MutationObserver(() => (window as unknown as { seen: (t: string) => void }).seen(status.textContent ?? '')).observe(status, { childList: true, characterData: true, subtree: true });
  });
  await page.getByLabel('Dialogue, row 1').fill('Saved on the third try.');
  await saved(page);
  expect(shown.some((text) => text.startsWith("Couldn't save"))).toBe(false);
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Dialogue:\nSaved on the third try.\n');
});

test("a save that keeps failing says Couldn't save with the browser's error, and tries again", async ({ page }) => {
  await openExample(page);
  await failWrites(page, 6); // all the quiet tries of one save, and the first of the next
  await page.getByLabel('Dialogue, row 1').fill('Saved in the end.');
  const status = page.getByRole('status');
  await expect(status).toHaveText("Couldn't save (NoModificationAllowedError), trying again", { timeout: 15000 });
  await expect(status).toHaveAttribute('title', 'Writing your changes: NoModificationAllowedError: Busy');
  await expect(page.locator('header .voice')).toHaveCount(0); // the length steps aside for the red message
  await expect(page.locator('header').getByRole('button', { name: 'Copy details' })).toBeVisible(); // AP-41
  await expect(status).toHaveText('Saved', { timeout: 15000 });
  await expect(page.locator('header').getByRole('button', { name: 'Copy details' })).toHaveCount(0);
  await expect(page.locator('header .voice')).toBeVisible();
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Dialogue:\nSaved in the end.\n');
});

test('typing is saved within 30 s as a change file, or at once with Ctrl+S (FX-2)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('save-every')); // the real 30 s
  await openExample(page);
  await page.getByLabel('Dialogue, row 1').fill('Saved by Ctrl+S.');
  await page.waitForTimeout(2500); // a window: no save before 30 s
  await expect(page.getByRole('status')).toHaveText('Editing…');
  await page.keyboard.press('Control+s');
  await saved(page);
  const changes = await listFiles(page, 'Episode 03/.studio/changes');
  expect(changes.some((name) => /^\d{8}T\d+Z_[a-z0-9]+_sam\.json$/.test(name))).toBe(true);
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Dialogue:\nSaved by Ctrl+S.\n');
});

test('only the keeper writes script.md: with Ana here first, Sam saves only change files (FX-2)', async ({ page, studio }) => {
  const now = new Date().toISOString();
  await setUp(page, '#/Episode%2003', {
    [SCRIPT]: example,
    'Episode 03/.studio/editing/ana_20261113T120000000Z.json': JSON.stringify({ v: 1, who: 'Ana', since: '2026-11-13T12:00:00Z', seen: now, last_written: '' }),
  });
  await page.getByLabel('Dialogue, row 1').fill('Sam’s change.');
  await saved(page);
  const change = (await listFiles(page, 'Episode 03/.studio/changes')).find((name) => name.endsWith('_sam.json'));
  expect(change).toBeTruthy();
  expect(await readFile(page, `Episode 03/.studio/changes/${change}`)).toContain('Sam’s change.');
  await studio.checkRounds(); // a whole check
  expect(await readFile(page, SCRIPT)).toBe(example);
});

test('a new section starts with a stand-in, goes after the box in use, and an emptied one goes only on leaving it (AP-22)', async ({ page }) => {
  await openExample(page);
  const titles = page.getByLabel('Section title');
  // No box in use: at the end, empty with a grey stand-in, and the cursor in it.
  await page.getByRole('button', { name: '+ Add section' }).click();
  await expect(titles).toHaveCount(4);
  await expect(titles.nth(3)).toHaveValue('');
  await expect(titles.nth(3)).toHaveAttribute('placeholder', 'New section');
  await expect(titles.nth(3)).toBeFocused();
  await expect(page.getByLabel('Dialogue, row 6')).toBeVisible();
  // Still in it while empty: it stays, even after a save.
  await saved(page);
  await expect(titles).toHaveCount(4);
  expect(await readFile(page, SCRIPT)).not.toMatch(/^# *$/m);
  // Leaving it removes it.
  await page.getByLabel('Dialogue, row 1').click();
  await expect(titles).toHaveCount(3);
  // In row 1's dialogue: right after row 1, taking the rows that follow (no extra row).
  await page.getByRole('button', { name: '+ Add section' }).click();
  await expect(titles).toHaveCount(4);
  await page.keyboard.type('Why leaves are green');
  await saved(page);
  const text = await readFile(page, SCRIPT);
  expect(text.indexOf('# Why leaves are green')).toBeGreaterThan(text.indexOf('## 1 '));
  expect(text.indexOf('# Why leaves are green')).toBeLessThan(text.indexOf('## 2 '));
  expect(text.match(/^## /gm)).toHaveLength(6);
  // In a section's title: after that section's rows, just before the next section.
  await titles.nth(2).click();
  await page.getByRole('button', { name: '+ Add section' }).click();
  await page.keyboard.type('Recap');
  await expect.poll(() => titles.evaluateAll((all) => all.map((t) => (t as HTMLInputElement).value)))
    .toEqual(['Intro', 'Why leaves are green', 'Inside the leaf', 'Recap', 'Wrap-up']);
  // With a section next instead of rows, it gets an empty row to write in.
  await saved(page);
  expect((await readFile(page, SCRIPT)).match(/^## /gm)).toHaveLength(7);
});

test('pasting several paragraphs into Dialogue makes a row for each; Undo puts it back (AP-13)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openExample(page);
  const paste = async (text: string) => {
    await page.evaluate((t) => navigator.clipboard.writeText(t), text);
    await page.keyboard.press('Control+V');
  };
  const row1 = 'Every leaf you have ever seen is running a tiny factory.';
  // One line pastes as usual.
  const first = page.getByLabel('Dialogue, row 1');
  await first.click();
  await first.press('End');
  await paste(' Really.');
  await expect(first).toHaveValue(`${row1} Really.`);
  // A draft from Word in a new row: it takes the first paragraph, and each other one gets its own row below.
  await page.getByRole('button', { name: 'Add a row below row 1' }).click();
  await page.getByLabel('Dialogue, row 2').click();
  await paste('Sunlight goes in.\r\n\r\n  Water comes up.\r\nSugar comes out.\r\n');
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue('Sunlight goes in.');
  await expect(page.getByLabel('Dialogue, row 3')).toHaveValue('Water comes up.');
  await expect(page.getByLabel('Dialogue, row 4')).toHaveValue('Sugar comes out.');
  await expect(page.getByLabel('Dialogue, row 5')).toHaveValue(/It needs three simple ingredients/);
  await expect(page.getByLabel('Dialogue, row 4')).toBeFocused();
  await expect(page.getByText('Pasted as 3 rows.')).toBeVisible();
  await saved(page);
  const text = await readFile(page, SCRIPT);
  expect(text).toContain('Dialogue:\nSunlight goes in.\n');
  expect(text.match(/^## /gm)).toHaveLength(8);
  // Undo takes the new rows away and leaves the row pasted into as it was.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue('');
  await expect(page.getByLabel('Dialogue, row 3')).toHaveValue(/It needs three simple ingredients/);
});

test('Tab goes from box to box, Ctrl+Enter adds a row below, Alt+Up and Alt+Down move the row (AP-14)', async ({ page }) => {
  await openExample(page);
  const dialogue1 = page.getByLabel('Dialogue, row 1');
  // Tab skips the row's buttons and files: Dialogue, On screen, then the next row's Dialogue; Shift+Tab goes back.
  await dialogue1.click();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('On screen, row 1')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Dialogue, row 2')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(dialogue1).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByLabel('Section title').first()).toBeFocused();

  // Ctrl+Enter: a new row right below, with the cursor in its Dialogue.
  await dialogue1.click();
  await page.keyboard.press('Control+Enter');
  await expect(page.getByLabel('Dialogue, row 2')).toBeFocused();
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue('');
  await page.keyboard.type('A new line.');
  await expect(page.getByLabel('Dialogue, row 3')).toHaveValue(/^It needs three simple ingredients/);

  // Alt+Up moves it above row 1 and the cursor stays in it, where it was.
  await page.keyboard.press('Alt+ArrowUp');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('A new line.');
  await expect(page.getByLabel('Dialogue, row 1')).toBeFocused();
  await page.keyboard.type(' More.');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('A new line. More.');
  await page.keyboard.press('Alt+ArrowDown');
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue('A new line. More.');
  await expect(page.getByLabel('Dialogue, row 2')).toBeFocused();
  await saved(page);
  const text = await readFile(page, SCRIPT);
  expect(text.indexOf('Every leaf you have ever seen')).toBeLessThan(text.indexOf('A new line. More.'));
  expect(text.indexOf('A new line. More.')).toBeLessThan(text.indexOf("It needs three simple ingredients"));
});

test('a named link\'s chip keeps its buttons inside a narrow column, the site giving way first (site crawl, 2026-12-18)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').first().click();
  const remove = page.getByRole('button', { name: 'Remove Chloroplast zoom animation' });
  const chip = page.locator('.chip', { has: remove });
  const c = (await chip.boundingBox())!;
  const r = (await remove.boundingBox())!;
  expect(r.x + r.width).toBeLessThanOrEqual(c.x + c.width + 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1024);
  // The site is gone whole, not left as a lone "·".
  expect((await chip.locator('.site').boundingBox())!.width).toBeLessThan(1);
  // With room, the site shows beside the name (as 'a link gets a name' checks at 1280).
});
