import { expect, test, type Page, toFull } from './base';
import { readFile, setUp } from './folder';

// Several files added at once (Kiva 2026-12-16): they join what the row is (an empty row or one picture: a collage, a
// sequence: in turn), "Add as" in Reuse a file says otherwise, and clips on top take several, each in its own corner.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const row = (files: string[]) => `## 1 <!-- id: aaaaa -->\nDialogue:\nHello there.\n\nOn screen:\n\nFiles:\n${files.map((f) => `- ${f}\n`).join('')}`;
const FILES = {
  'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(['assets/sun.svg'])}`,
  'Trailer/assets/sun.svg': svg('#b5651d'),
  'Other/script.md': `---\ntitle: Other\n---\n\n${row(['assets/rock.svg', 'assets/tree.svg', 'assets/sky.svg'])}`,
  'Other/assets/rock.svg': svg('#777777'), 'Other/assets/tree.svg': svg('#228822'), 'Other/assets/sky.svg': svg('#87ceeb'),
};
const script = (page: Page) => expect.poll(() => readFile(page, 'Trailer/script.md'), { timeout: 15000 });

async function reuse(page: Page) {
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: /^Add to row 1's files$/ }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog', { name: 'Reuse a file' });
  const other = box.getByRole('region', { name: 'Other' });
  // Plain clicks tick separate files, no Shift.
  await other.getByRole('button', { name: /rock\.svg/ }).click();
  await other.getByRole('button', { name: /sky\.svg/ }).click();
  return box;
}

test('two files reused into a row of one picture make a collage, one place each', async ({ page }) => {
  await setUp(page, '#/Trailer', FILES);
  const box = await reuse(page);
  await expect(box.getByRole('button', { name: /^Add as: Collage/ })).toBeVisible();
  await box.getByRole('button', { name: 'Add 2 to row 1' }).click();
  await script(page).toMatch(/- assets\/sun\.svg\n- assets\/rock\.svg\n- assets\/sky\.svg\n\nTimeline: place shares: assets\/sun\.svg, place shares: assets\/rock\.svg, place shares: assets\/sky\.svg\n/);
});

test('Add as On top puts the reused files on top, each in its own corner', async ({ page }) => {
  await setUp(page, '#/Trailer', FILES);
  const box = await reuse(page);
  await box.getByRole('button', { name: /^Add as: Collage/ }).click();
  await page.getByRole('menuitem', { name: 'On top' }).click();
  await expect(box.getByRole('button', { name: /^Add as: On top/ })).toBeVisible();
  await box.getByRole('button', { name: 'Add 2 to row 1' }).click();
  await script(page).toMatch(/- assets\/rock\.svg \(timeline\)\n- assets\/sky\.svg \(timeline\)[\s\S]*Timeline: .*place on top right small: assets\/rock\.svg.*place on top left small: assets\/sky\.svg/);
});

test('a sequence takes files chosen from the computer in turn', async ({ page }) => {
  await setUp(page, '#/Trailer', { ...FILES, 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(['assets/sun.svg', 'assets/sun2.svg'])}`, 'Trailer/assets/sun2.svg': svg('#aa0000') });
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: /^Add to row 1's files$/ }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: /^Choose/ }).first().click();
  await (await chooser).setFiles([
    { name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#111111')) },
    { name: 'b.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#222222')) },
  ]);
  await script(page).toMatch(/- assets\/sun2\.svg\n- assets\/a\.svg\n- assets\/b\.svg/);
  expect(await readFile(page, 'Trailer/script.md')).not.toMatch(/Timeline:.*collage|place/);
});

test('clips on top take several files at once, each in its own corner (Choose a file…)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  // #845: Add for clips on top is the open stack's (the slim Inset line is gone), so the row starts with one on top.
  await setUp(page, '#/Trailer', { ...FILES, 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(['assets/sun.svg', 'assets/sun.svg (timeline)'])}\nTimeline: inset assets/sun.svg from 0 s for 1 s bottom right small\n` });
  const t = page.getByRole('region', { name: 'Timeline' });
  await t.getByRole('button', { name: /^Inset sun\.svg/ }).click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(t.locator('[data-open]')).toHaveAttribute('data-open', 'true');
  await t.getByRole('button', { name: 'Add a clip on top' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles([
    { name: 'a.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#111111')) },
    { name: 'b.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#222222')) },
  ]);
  await script(page).toMatch(/Timeline: .*place on top right small: assets\/a\.svg.*place on top left small: assets\/b\.svg/);
});
