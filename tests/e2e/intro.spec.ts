import { expect, test, type Page } from './base';
import { INTROS } from '../../src/lib/intros';

// HP-8: a helper's first-time intro (screens/Intro.md). Other tests start with every helper met (playwright.config.ts);
// here only the ones a test names are still to be met.
const others = (...ids: string[]) => INTROS.map((i) => i.id).filter((id) => !ids.includes(id)).join(' ');
const start = (page: Page, ...ids: string[]) => page.addInitScript((met) => {
  if (sessionStorage.getItem('seeded')) return;
  sessionStorage.setItem('seeded', '1');
  localStorage.setItem('helpers-met', met);
}, others(...ids));
const card = (page: Page, name: string) => page.getByRole('region', { name });
const met = (page: Page) => page.evaluate(() => (localStorage.getItem('helpers-met') ?? '').split(' '));
const unfold = async (page: Page) => {
  if (await page.getByRole('button', { name: 'Unfold' }).count()) await page.getByRole('button', { name: 'Unfold' }).click();
};

test('the wheel words introduce themselves once: ringed, a card that blocks nothing, gone on Got it and never again', async ({ page, studio }) => {
  await start(page, 'wheel-zoom');
  await studio.openExample();
  await studio.settled();
  await unfold(page);
  const intro = card(page, 'The wheel zooms here');
  await expect(intro).toContainText('Helper · shown once');
  await expect(intro).toContainText('turn the wheel to zoom; hold Shift to scroll along');
  await expect(intro.getByRole('button')).toHaveText(['Turn this helper off…', 'Got it']);
  // The ring is round the words, and the card just under or over them.
  const [ring, words] = [(await page.locator('.ring[aria-hidden]').boundingBox())!, (await page.locator('.wheel-words').boundingBox())!];
  expect(Math.round(words.x - ring.x)).toBe(4);
  expect(Math.round(ring.width - words.width)).toBe(8);
  expect(await met(page)).toContain('wheel-zoom');
  // The page under it works: a row can be typed in with the card up.
  await page.getByLabel('Dialogue, row 1').fill('Typed with the card up.');
  await expect(intro).toBeVisible();
  await intro.getByRole('button', { name: 'Got it' }).click();
  await expect(intro).toHaveCount(0);
  await expect(page.locator('.ring[aria-hidden]')).toHaveCount(0);
  await expect(page.locator('.wheel-words')).toBeVisible(); // only the sign stays
  await page.reload();
  await studio.settled();
  await unfold(page);
  await expect(page.locator('.wheel-words')).toBeVisible();
  await page.getByLabel('Dialogue, row 1').click(); // time passes: no card comes
  await expect(card(page, 'The wheel zooms here')).toHaveCount(0);
});

test('doing the gesture ends the intro; one at a time, and the next waits for another opening', async ({ page, studio }) => {
  await start(page, 'row-keys', 'wheel-zoom');
  await studio.openExample();
  await studio.settled();
  // The row's keys show once a row has the cursor; the wheel's words come on screen after, with the card up.
  await page.getByLabel('Dialogue, row 2').click();
  const keys = card(page, 'Keys for this row');
  await expect(keys).toBeVisible();
  await unfold(page);
  await expect(page.locator('.wheel-words')).toBeVisible();
  await page.getByLabel('Dialogue, row 2').click();
  await expect(card(page, 'The wheel zooms here')).toHaveCount(0);
  await page.getByLabel('Dialogue, row 2').press('Control+ArrowDown');
  await expect(page.getByLabel('Dialogue, row 3')).toBeFocused();
  await expect(keys).toHaveCount(0);
  // The wheel's words are on screen and still to be met, but this opening has had its intro.
  expect(await met(page)).not.toContain('wheel-zoom');
  await page.getByLabel('Dialogue, row 1').click();
  await page.getByLabel('Dialogue, row 2').click();
  await expect(card(page, 'The wheel zooms here')).toHaveCount(0);
  // The next opening: the wheel's turn.
  await page.reload();
  await studio.settled();
  await expect(card(page, 'The wheel zooms here')).toBeVisible();
});

test('the ⋯ introduces itself under the pointer; its card stays while the pointer is on it, then leaves with the ⋯ (KP-113)', async ({ page, studio }) => {
  await start(page, 'dots');
  await studio.openExample();
  await studio.settled();
  await page.getByLabel('Dialogue, row 2').hover();
  const intro = card(page, 'This has a menu');
  await expect(intro).toBeVisible();
  await intro.getByText('Helper · shown once').hover(); // on the way to Got it: the ⋯ goes, the card stays
  await expect(page.locator('.act-dots')).toHaveCount(0);
  await page.waitForTimeout(2000); // longer than the card waits for a sign that went
  await expect(intro).toBeVisible();
  await page.mouse.move(2, 300); // off every thing: it follows its sign
  await expect(intro).toHaveCount(0);
});

test('the ⋯ intro waits for a still pointer, and opening the menu ends it (KP-114)', async ({ page, studio }) => {
  await start(page, 'dots');
  await studio.openExample();
  await studio.settled();
  const intro = card(page, 'This has a menu');
  // Moving about over the row: the ⋯ shows, but no card comes until the pointer rests.
  const box = (await page.getByLabel('Dialogue, row 2').boundingBox())!;
  for (let i = 0; i < 8; i++) {
    await page.mouse.move(box.x + 20 + (i % 2) * 40, box.y + 10);
    await page.waitForTimeout(250); // moves closer together than the card waits for stillness
  }
  await expect(page.locator('.act-dots')).toHaveCount(1);
  await expect(intro).toHaveCount(0);
  await expect(intro).toBeVisible();
  await page.locator('[data-row]').nth(2).locator('.num').click({ button: 'right' });
  await expect(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
  await expect(intro).toHaveCount(0);
});

test('Turn this helper off… opens Settings at that helper, lit with Learning mode; switching it off offers Undo', async ({ page, studio }) => {
  await start(page, 'wheel-zoom');
  await studio.openExample();
  await studio.settled();
  await unfold(page);
  await card(page, 'The wheel zooms here').getByRole('button', { name: 'Turn this helper off…' }).click();
  await expect(card(page, 'The wheel zooms here')).toHaveCount(0);
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Helpers' })).toHaveAttribute('aria-current', 'true');
  const tick = settings.getByRole('checkbox', { name: /Wheel zooms · Shift\+wheel scrolls/ });
  await expect(tick).toBeInViewport();
  await expect(settings.locator('.check.lit')).toHaveCount(2);
  await expect(settings.locator('.check.lit').first()).toContainText('While this is on, the helpers you leave on still come and go by themselves');
  await expect(settings.locator('.check.lit').nth(1)).toContainText('Wheel zooms');
  await expect(settings.locator('.check.lit').nth(1)).toContainText('Learning mode is on (the first switch here): left on, this sign fades by itself');
  await tick.uncheck();
  await expect(page.locator('.wheel-words')).toHaveCount(0);
  const undo = settings.getByRole('status').filter({ hasText: 'Switched off.' });
  await undo.getByRole('button', { name: 'Undo' }).click();
  await expect(tick).toBeChecked();
  await expect(undo).toHaveCount(0);
  await expect(page.locator('.wheel-words')).toBeVisible();
  // Opened again from ⋯, Settings is as ever: at the top, nothing lit.
  await settings.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(settings.locator('.check.lit')).toHaveCount(0);
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'You' })).toHaveAttribute('aria-current', 'true'); // the first section (ME-1)
});

test('a helper switched off, or all of them, never introduces itself; nor does one beside the welcome', async ({ page, studio }) => {
  await start(page, 'wheel-zoom', 'row-hold');
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'wheel-zoom'));
  await page.addInitScript(() => sessionStorage.getItem('later') || localStorage.setItem('helpers-all-off', 'yes'));
  await studio.openExample();
  await studio.settled();
  await page.getByLabel('Dialogue, row 1').click();
  await page.getByLabel('Dialogue, row 2').click();
  await expect(page.locator('section.intro')).toHaveCount(0);
  // All on again: the row's grip (on) introduces itself, the wheel's words (off) never.
  await page.evaluate(() => (sessionStorage.setItem('later', '1'), localStorage.setItem('helpers-all-off', '')));
  await page.reload();
  await studio.settled();
  await expect(card(page, 'Rows can be moved')).toBeVisible();
  expect(await met(page)).not.toContain('wheel-zoom');
});

test("Review's how-to-comment line is a helper shown once on the script's words; selecting words ends it (RM-2)", async ({ page, studio }) => {
  await start(page, 'review-select');
  await studio.openExample();
  await studio.settled();
  await expect(card(page, 'Select words to comment')).toHaveCount(0); // Write has no sign for it
  await page.getByRole('button', { name: /^Review/ }).click();
  const intro = card(page, 'Select words to comment');
  await expect(intro).toContainText('Select any text in the script to comment or suggest a change.');
  expect(await met(page)).toContain('review-select');
  // The ring is round row 1's dialogue, the first of the script's words.
  const [ring, cell] = [(await page.locator('.ring[aria-hidden]').boundingBox())!, (await page.getByLabel('Dialogue, row 1').boundingBox())!];
  expect(Math.round(cell.y - ring.y)).toBe(4);
  // Selecting words, as it says, opens the comment box and ends the card.
  await page.getByLabel('Dialogue, row 1').getByText(/tiny factory/).dblclick();
  await expect(page.getByRole('form', { name: 'New comment' })).toBeVisible();
  await expect(intro).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.waitForTimeout(1000); // longer than the 700 ms between looks: no card comes again
  await expect(card(page, 'Select words to comment')).toHaveCount(0);
});
