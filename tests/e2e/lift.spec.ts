import { expect, test } from './base';
import { readFile } from './folder';
import { SCRIPT, open as openLong } from './long';

// AR-7c: a grip or a held press lifts a row or a file and carries it somewhere (screens/Lift.md).
type Page = import('@playwright/test').Page;
type Locator = import('@playwright/test').Locator;
const order = (page: Page) =>
  page.locator('[data-row]:not([data-dnd-placeholder]) textarea[aria-label^="Dialogue"]').evaluateAll((all) => all.map((t) => (t as HTMLTextAreaElement).value.slice(0, 12)));
const middle = async (of: Locator) => {
  const box = (await of.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};
const ring = (page: Page) => page.locator('.ring');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="40" height="30" fill="green"/></svg>';
const TWO = `---\ntitle: Trailer\n---\n\n## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n- assets/leaf.svg\n- Rain sound\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nBye.\n\nOn screen:\n\nFiles:\n`;
const FILES = { 'Trailer/script.md': TWO, 'Trailer/assets/leaf.svg': SVG };

test('the grip drags a row to another place at once, and the rows make room', async ({ page, studio }) => {
  await page.setViewportSize({ width: 1280, height: 1400 }); // tall, so nothing is carried near an edge, where the page scrolls
  await studio.openExample();
  await studio.settled();
  const before = await order(page);
  const rows = page.locator('[data-row]');
  await rows.nth(0).hover();
  const grip = await middle(rows.nth(0).locator('.num .grip'));
  const third = await middle(rows.nth(2));
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  await page.mouse.move(grip.x, grip.y + 20, { steps: 4 });
  await expect(ring(page)).toHaveCount(0); // a grip needs no hold
  await page.mouse.move(grip.x, third.y, { steps: 12 });
  // The others have made room before it is put down.
  await expect.poll(() => order(page)).toEqual([before[1], before[2], before[0], ...before.slice(3)]);
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual([before[1], before[2], before[0], ...before.slice(3)]);
  await expect.poll(async () => {
    const file = await readFile(page, 'Episode 03/script.md');
    return file.indexOf(before[1]) < file.indexOf(before[0]);
  }).toBe(true);
});

test('a held press outside the text boxes fills a ring and lifts the row; Esc puts it back', async ({ page, studio }) => {
  await studio.open(FILES, 'Trailer');
  const row = page.locator('[data-row="aaaaa"]:not([data-dnd-placeholder])'); // the library keeps its place with a hidden copy
  const num = await row.locator('.num').boundingBox();
  const at = { x: num!.x + num!.width - 4, y: num!.y + num!.height - 4 };
  // Moving off before the ring is full is not a hold: nothing lifts.
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(ring(page)).toHaveCount(1);
  // HP-4: the ring says what the hold is for, just to its right.
  const words = page.locator('.hold-words');
  await expect(words).toHaveText('Hold to move');
  await expect(words).toHaveCSS('opacity', '1');
  const [w, r] = [(await words.boundingBox())!, (await ring(page).boundingBox())!];
  expect(w.x).toBeGreaterThanOrEqual(r.x + r.width);
  expect(Math.abs(w.y + w.height / 2 - (r.y + r.height / 2))).toBeLessThan(4);
  await page.mouse.move(at.x, at.y + 40, { steps: 4 });
  await expect(ring(page)).toHaveCount(0);
  await expect(words).toHaveCount(0);
  await page.mouse.up();
  await expect(row).not.toHaveClass(/carried/);
  await expect(row).not.toHaveAttribute('role'); // a row is not made a "draggable button" (Lift.md)
  // Held until the ring is full, the row lifts and follows.
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(row).toHaveClass(/carried/);
  await expect(ring(page)).toHaveCount(0);
  await page.mouse.move(at.x, (await middle(page.locator('[data-row="bbbbb"]'))).y + 30, { steps: 10 });
  await expect.poll(() => order(page)).toEqual(['Bye.', 'Hello.']);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual(['Hello.', 'Bye.']);
  await expect(page.locator('.carried')).toHaveCount(0); // it has glided home
  // Put down, it stays, and the script has it.
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(row).toHaveClass(/carried/);
  await page.mouse.move(at.x, (await middle(page.locator('[data-row="bbbbb"]'))).y + 30, { steps: 10 });
  await expect.poll(() => order(page)).toEqual(['Bye.', 'Hello.']);
  await page.mouse.up();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toMatch(/Bye\.[\s\S]*Hello\./);
});

test('a held press in a text box lifts nothing: it is for the words', async ({ page, studio }) => {
  await studio.open(FILES, 'Trailer');
  const box = page.getByLabel('Dialogue, row 1');
  const at = await middle(box);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await expect(ring(page)).toHaveCount(0);
  await page.waitForTimeout(700); // longer than the hold (450 ms): nothing may lift after it
  await expect(page.locator('.carried')).toHaveCount(0);
  await page.mouse.up();
  await expect(box).toBeFocused();
});

test('a file carried to another row is used there too; carried out of the rows it comes off its row, with Undo', async ({ page, studio }) => {
  await studio.open(FILES, 'Trailer');
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  const leaf = first.getByRole('button', { name: 'Open leaf.svg', exact: true });
  await expect(leaf.locator('img')).toBeVisible();
  // By its grip, the `grip` helper's sign: the other row lights up, and says so under the file.
  await leaf.hover();
  const grip = await middle(first.locator('.shot .file-grip'));
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  await page.mouse.move(grip.x + 8, grip.y + 8, { steps: 3 });
  await expect(second).toHaveClass(/target/);
  await expect(first).not.toHaveClass(/target/);
  const to = await middle(second);
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await expect(second.getByText('Drop to use it here too')).toBeVisible();
  await expect(page.locator('.bin')).toHaveCount(0);
  await page.mouse.up();
  await expect(second.getByRole('button', { name: 'Open leaf.svg', exact: true })).toBeVisible();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toMatch(/## 2[\s\S]*Files:\n- assets\/leaf\.svg\n/);
  await expect(leaf).toBeVisible(); // row 1 keeps it

  // A held press on the words chip lifts it; outside the rows a red bin shows, and letting go removes it.
  const words = first.locator('.chip', { hasText: 'Rain sound' });
  const from = await middle(words.locator('.words'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await expect(ring(page)).toHaveCount(1);
  await expect(page.locator('html')).toHaveClass(/carrying/);
  const head = await middle(page.locator('.table .head'));
  await page.mouse.move(head.x, head.y - 30, { steps: 8 });
  await expect(page.locator('.bin')).toHaveAttribute('aria-label', 'Take off row 1'); // the red bin, and what it means
  await page.mouse.up();
  await expect(words).toHaveCount(0);
  await expect.poll(() => readFile(page, 'Trailer/script.md')).not.toContain('Rain sound');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(first.locator('.chip', { hasText: 'Rain sound' })).toBeVisible();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('Rain sound');
});

test('with the grip helper off a file still carries, with no grip and no lit rows', async ({ page, studio }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'grip'));
  await studio.open(FILES, 'Trailer');
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  const leaf = first.getByRole('button', { name: 'Open leaf.svg', exact: true });
  await expect(leaf.locator('img')).toBeVisible();
  await leaf.hover();
  await expect(first.locator('.shot .file-grip')).toBeHidden();
  const from = await middle(leaf);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 10, from.y + 10, { steps: 3 });
  const to = await middle(second);
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await expect(second).not.toHaveClass(/target/);
  await page.mouse.up();
  await expect(second.getByRole('button', { name: 'Open leaf.svg', exact: true })).toBeVisible();
});

test('in a long script, where far rows are empty boxes, a row is carried past its neighbours and saved there', async ({ page }) => {
  await openLong(page);
  const row = page.locator('[data-row="r0002"]:not([data-dnd-placeholder])');
  await row.hover();
  const grip = await middle(row.locator('.num .grip'));
  const fourth = await page.locator('[data-row="r0004"]').boundingBox();
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  await page.mouse.move(grip.x, grip.y + 12, { steps: 3 });
  await page.mouse.move(grip.x, fourth!.y + 20, { steps: 12 });
  await expect.poll(() => page.locator('[data-row]:not([data-dnd-placeholder])').evaluateAll((all) => all.slice(0, 4).map((r) => (r as HTMLElement).dataset.row))).toEqual(['r0001', 'r0003', 'r0004', 'r0002']);
  await page.mouse.up();
  await expect.poll(async () => {
    const file = await readFile(page, SCRIPT);
    return file.indexOf('id: r0004') < file.indexOf('id: r0002') && file.indexOf('id: r0002') < file.indexOf('id: r0005');
  }).toBe(true);
  await expect(page.locator('.far-row[data-row="r0200"]')).toHaveCount(1); // the far rows are still boxes
});

test('a section is carried by a held press on its line, and a tool on a file is still pressed, not carried', async ({ page, studio }) => {
  await studio.open({ 'Trailer/script.md': TWO.replace('## 2 ', '# Part two\n\n## 2 ') }, 'Trailer');
  const section = page.locator('.section:not([data-dnd-placeholder])');
  const box = (await section.boundingBox())!;
  const first = (await page.locator('[data-row="aaaaa"]').boundingBox())!;
  await page.mouse.move(box.x + 6, box.y + 8);
  await page.mouse.down();
  await expect(section).toHaveClass(/carried/);
  await page.mouse.move(box.x + 6, first.y + 20, { steps: 10 });
  await expect.poll(() => page.locator('.table > :is(.section, [data-row]):not([data-dnd-placeholder])').evaluateAll((all) => all.map((el) => el.className.split(' ')[0]))).toEqual(['section', 'row', 'row']);
  await page.mouse.up();
  await expect.poll(async () => {
    const file = await readFile(page, 'Trailer/script.md');
    return file.indexOf('# Part two') < file.indexOf('## 1 ');
  }).toBe(true);
  await expect(page.locator('.carried')).toHaveCount(0);
  // A slow press that slips on a chip's × removes the line: the × is a button, never a handle.
  const chip = page.getByRole('group', { name: 'Images and files, row 1' }).locator('.chip', { hasText: 'Rain sound' });
  await chip.hover();
  const x = await middle(chip.getByRole('button', { name: /^Remove/ }));
  await page.mouse.move(x.x, x.y);
  await page.mouse.down();
  await expect(ring(page)).toHaveCount(0);
  await page.mouse.move(x.x + 3, x.y + 2, { steps: 2 });
  await page.mouse.up();
  await expect(chip).toHaveCount(0);
});

test('a published script carries nothing: no grips, and a held press or a drag lifts neither a row nor a file', async ({ page, studio }) => {
  await studio.open({ 'Trailer/script.md': TWO.replace('title: Trailer', 'title: Trailer\nstatus: published'), 'Trailer/assets/leaf.svg': SVG }, 'Trailer');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveAttribute('readonly', '');
  await expect(page.locator('.grip')).toHaveCount(0);
  const num = (await page.locator('[data-row="aaaaa"] .num').boundingBox())!;
  await page.mouse.move(num.x + num.width - 4, num.y + num.height - 4);
  await page.mouse.down();
  await page.waitForTimeout(700); // longer than the hold (450 ms): nothing may lift after it
  await expect(page.locator('.carried')).toHaveCount(0);
  await page.mouse.up();
  const leaf = page.getByRole('group', { name: 'Images and files, row 1' }).getByRole('button', { name: 'Open leaf.svg', exact: true });
  await expect(leaf.locator('img')).toBeVisible();
  const from = await middle(leaf);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y - 200, { steps: 6 });
  await expect(page.locator('html')).not.toHaveClass(/carrying/);
  await expect(page.locator('.bin')).toHaveCount(0);
  await page.mouse.up();
  expect(await readFile(page, 'Trailer/script.md')).toContain('- assets/leaf.svg');
});

// HP-4: the `row-hold` helper is the faint grip on every row and the words beside the ring. Off, the hold and the grip work as before.
test('the grip is faint on every row and full under the pointer; with the helper off it shows only there, and the ring says nothing', async ({ page, studio }) => {
  await studio.open(FILES, 'Trailer');
  const grips = page.locator('[data-row] .num .grip');
  await page.mouse.move(0, 0);
  await expect(grips.nth(0)).toHaveCSS('opacity', '0.3');
  await expect(grips.nth(1)).toHaveCSS('opacity', '0.3');
  await page.locator('[data-row="aaaaa"]').hover();
  await expect(grips.nth(0)).toHaveCSS('opacity', '1');
  await expect(grips.nth(1)).toHaveCSS('opacity', '0.3');
  // A held file has its ring, but the words are a row's.
  const tile = await middle(page.getByRole('button', { name: 'Open leaf.svg', exact: true }));
  await page.mouse.move(tile.x, tile.y);
  await page.mouse.down();
  await expect(ring(page)).toHaveCount(1);
  await expect(page.locator('.hold-words')).toHaveCount(0);
  await page.mouse.up();
  await page.keyboard.press('Escape');

  await page.evaluate(() => localStorage.setItem('helpers-off', 'row-hold'));
  await page.reload();
  const row = page.locator('[data-row="aaaaa"]:not([data-dnd-placeholder])');
  await expect(row).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(grips.nth(0)).toHaveCSS('opacity', '0');
  await row.hover();
  await expect(grips.nth(0)).toHaveCSS('opacity', '1');
  await expect(grips.nth(1)).toHaveCSS('opacity', '0');
  const num = (await row.locator('.num').boundingBox())!;
  await page.mouse.move(num.x + num.width - 4, num.y + num.height - 4);
  await page.mouse.down();
  await expect(ring(page)).toHaveCount(1);
  await expect(page.locator('.hold-words')).toHaveCount(0);
  await expect(row).toHaveClass(/carried/); // the hold still lifts
  await page.keyboard.press('Escape');
  await page.mouse.up();
});

test('a file carried up or down in its own row changes the order there, with a blue line where it will land', async ({ page, studio }) => {
  await studio.open(FILES, 'Trailer');
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const words = first.locator('.chip', { hasText: 'Rain sound' });
  await expect(first.getByRole('button', { name: 'Open leaf.svg', exact: true }).locator('img')).toBeVisible();
  const top = (await first.locator('.shot').boundingBox())!;
  await words.hover();
  const grip = await middle(words.locator('.file-grip'));
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  await page.mouse.move(grip.x + 4, grip.y - 4, { steps: 3 });
  await page.mouse.move(top.x + 20, top.y + 4, { steps: 8 });
  await expect(first.locator('.slot')).toHaveCount(1);
  await expect(page.locator('.bin')).toHaveCount(0);
  await page.mouse.up();
  await expect(first.locator('.slot')).toHaveCount(0);
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('Files:\n- Rain sound\n- assets/leaf.svg\n');
  // Put down where it already is: nothing changes, and no line shows.
  const back = await middle(first.locator('.chip', { hasText: 'Rain sound' }).locator('.words'));
  await first.locator('.chip', { hasText: 'Rain sound' }).hover();
  const grip2 = await middle(first.locator('.chip .file-grip'));
  await page.mouse.move(grip2.x, grip2.y);
  await page.mouse.down();
  await page.mouse.move(back.x + 6, back.y + 2, { steps: 4 });
  await expect(first.locator('.slot')).toHaveCount(0);
  await page.mouse.up();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('Files:\n- Rain sound\n- assets/leaf.svg\n');
});

// AR-7e: the carrying library is not part of the website's start; it is fetched a moment later. A tab left open
// across a deploy can't fetch it (the old file is gone): the page works and nothing lifts. (Whether a move fetches it
// again depends on the browser: CI's Chromium keeps the failure. KP-11a offers such a tab a reload.)
test('the carrying library comes after the start, and a failed fetch leaves the page working with nothing lifted', async ({ page, studio }) => {
  const LIB = /carrylib/;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(LIB, (r) => r.fulfill({ status: 404, body: '' }));
  let fetched = 0;
  page.on('request', (r) => void (LIB.test(r.url()) && fetched++));
  await studio.open(FILES, 'Trailer');
  await expect.poll(() => fetched).toBeGreaterThan(0); // asked for on its own, in a quiet moment
  // Nothing in the start's own scripts is the library: it is a file of its own.
  expect(await page.evaluate(() => [...document.scripts].some((s) => /carrylib/.test(s.src)))).toBe(false);
  const rows = page.locator('[data-row]:not([data-dnd-placeholder])');
  await expect(rows).toHaveCount(2);
  const second = await middle(rows.nth(1));
  await rows.nth(0).hover();
  const grip = await middle(rows.nth(0).locator('.num .grip'));
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  await page.mouse.move(grip.x, second.y, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('.carried')).toHaveCount(0);
  expect(await order(page)).toEqual(['Hello.', 'Bye.']); // nothing lifted, and the page is as it was
  const first = page.locator('textarea[aria-label^="Dialogue"]').first();
  await first.fill('Hello again.');
  await expect(first).toHaveValue('Hello again.');
  expect(errors).toEqual([]);
});

test('a press made before the carrying library arrives, still held when it comes, carries the row', async ({ page, studio }) => {
  const LIB = /carrylib/;
  let arrive!: () => void;
  const gate = new Promise<void>((done) => (arrive = done));
  let fetched = 0;
  await page.route(LIB, async (r) => (fetched++, await gate, r.continue()));
  await studio.open(FILES, 'Trailer');
  await expect.poll(() => fetched).toBeGreaterThan(0); // asked for, and held back
  const rows = page.locator('[data-row]:not([data-dnd-placeholder])');
  const second = await middle(rows.nth(1));
  await rows.nth(0).hover();
  const grip = await middle(rows.nth(0).locator('.num .grip'));
  await page.mouse.move(grip.x, grip.y);
  await page.mouse.down();
  arrive();
  await page.mouse.move(grip.x, grip.y + 20, { steps: 4 });
  await expect(rows.nth(0)).toHaveClass(/carried/);
  await page.mouse.move(grip.x, second.y, { steps: 10 });
  await expect.poll(() => order(page)).toEqual(['Bye.', 'Hello.']);
  await page.mouse.up();
  await expect.poll(async () => {
    const file = await readFile(page, 'Trailer/script.md');
    return file.indexOf('Bye.') < file.indexOf('Hello.');
  }).toBe(true);
});
