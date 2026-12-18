import { expect, test } from './base';
import { EXAMPLE as example, readFile, writeFile } from './folder';
import { caretAfter, lines } from './livebox';

const PLAN = 'Episode 03/plan.md';

test('the Planning tab opens notes that save to plan.md, and stays open', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await expect(page.getByText(/Learning goals, an outline, notes/)).toBeVisible();
  await notes.fill('Learning goals');
  await notes.press('End');
  await notes.press('Enter');
  await page.getByRole('button', { name: 'Tick box (again to tick it)' }).click();
  await notes.pressSequentially('Name the three ingredients');
  await notes.press('Enter');
  await notes.pressSequentially('Say what chloroplasts do');
  await expect(page.getByText('Kept with the script, in plan.md', { exact: true })).toBeVisible({ timeout: 10000 });
  expect(await readFile(page, PLAN)).toBe('Learning goals\n- [ ] Name the three ingredients\n- [ ] Say what chloroplasts do');
  // The script itself is untouched.
  expect(await readFile(page, 'Episode 03/script.md')).toBe(example);
  // Real tick boxes on every line but the caret's (LM-2), and all of them once you click away.
  await expect(page.getByRole('checkbox', { name: 'Name the three ingredients' })).toBeVisible();
  await page.getByLabel('Dialogue, row 1').click();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toBeVisible();

  // Open in Review too, and still open after a reload.
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toBeVisible();
  await page.getByRole('button', { name: 'Close planning' }).click();
  await expect(page.getByRole('button', { name: 'Open planning' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toHaveCount(0);
});

test('someone else\'s plan shows quietly, and saves at the same time are combined', async ({ page, studio }) => {
  await studio.openExample({ [PLAN]: 'Outline\n1. Hook\n' });
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await expect.poll(() => lines(notes)).toBe('Outline\n1. Hook\n');
  await writeFile(page, PLAN, 'Outline\n1. Hook\n2. Ingredients\n');
  await expect.poll(() => lines(notes), { timeout: 10000 }).toBe('Outline\n1. Hook\n2. Ingredients\n');

  // You type while they save: both are kept.
  await caretAfter(notes, '2. Ingredients');
  await notes.press('Enter');
  await notes.press('Backspace'); // the new item's number off: a plain line
  await notes.pressSequentially('Notes: keep it short');
  await writeFile(page, PLAN, 'Outline\n1. Hook\n2. Ingredients\n3. Payoff\n');
  await expect.poll(() => lines(notes), { timeout: 10000 }).toBe('Outline\n1. Hook\n2. Ingredients\nNotes: keep it short\n\n3. Payoff\n');
  expect(await readFile(page, PLAN)).toBe('Outline\n1. Hook\n2. Ingredients\nNotes: keep it short\n\n3. Payoff\n');
});

test('not on History', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByLabel('Planning notes')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open planning' })).toHaveCount(0);
});

test('in Review the plan is live Markdown: tick boxes tick with a click and save, a click on the words types there (LM-2)', async ({ page, studio }) => {
  await studio.openExample({ [PLAN]: 'Before filming\n- [x] Check the river shot with **Ana**\n- [ ] Book the drone\n- A bullet\n' });
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const panel = page.getByRole('complementary', { name: 'Planning' });
  await expect(panel.getByText('Before filming')).toBeVisible();
  await expect(panel.getByText('• A bullet')).toBeVisible();
  await expect(panel.locator('strong')).toHaveText('Ana');
  await expect(panel.getByText('**Ana**')).toHaveCount(0);
  const river = panel.getByRole('checkbox', { name: 'Check the river shot with Ana' });
  const drone = panel.getByRole('checkbox', { name: 'Book the drone' });
  await expect(river).toBeChecked();
  await expect(drone).not.toBeChecked();

  // A click ticks it, and it saves as typing does.
  await drone.click();
  await river.click();
  await expect(panel.getByRole('checkbox', { name: 'Book the drone' })).toBeChecked();
  await expect(panel.getByRole('checkbox', { name: 'Check the river shot with Ana' })).not.toBeChecked();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 })
    .toBe('Before filming\n- [ ] Check the river shot with **Ana**\n- [x] Book the drone\n- A bullet\n');

  // A click on the words puts the caret there: that line shows its marks, and typing goes in where it landed.
  await panel.getByText('A bullet').click();
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toBeFocused();
  await expect(panel.getByText('- A bullet')).toBeVisible();
  await notes.press('End');
  await notes.press('Enter');
  await notes.press('Backspace');
  await notes.pressSequentially('Notes');
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 }).toMatch(/- A bullet\nNotes\n$/);
});

test('an empty plan is the text box straight away, and stays it while you type', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toBeVisible();
  await notes.click();
  await notes.pressSequentially('Goals');
  await expect(notes).toBeFocused();
  await expect.poll(() => lines(notes)).toBe('Goals');
});

test('in Write the plan is live Markdown too: a click on "drone" types right there (LM-2)', async ({ page, studio }) => {
  await studio.openExample({ [PLAN]: 'Before filming\n- [ ] Book the drone for **Tuesday**\n- A bullet\n' });
  await page.getByRole('button', { name: 'Open planning' }).click();
  const panel = page.getByRole('complementary', { name: 'Planning' });
  const notes = page.getByLabel('Planning notes');

  // The box ticks with one click.
  await panel.getByRole('checkbox', { name: 'Book the drone for Tuesday' }).click();
  await expect(panel.getByRole('checkbox', { name: 'Book the drone for Tuesday' })).toBeChecked();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 }).toBe('Before filming\n- [x] Book the drone for **Tuesday**\n- A bullet\n');

  // A caret after "drone" (as a click there): that line shows its marks, and the words go in there.
  await caretAfter(notes, 'Book the drone');
  await expect(panel.getByText('- [x] Book the drone for **Tuesday**')).toBeVisible();
  await notes.pressSequentially(' and the car');
  await page.getByLabel('Dialogue, row 1').click();
  await expect(panel.getByRole('checkbox', { name: 'Book the drone and the car for Tuesday' })).toBeChecked();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 }).toBe('Before filming\n- [x] Book the drone and the car for **Tuesday**\n- A bullet\n');
});

// KP-79 (site crawl, Kiva's pick B): the list buttons are a strip joined to the box's top, its own toolbar: drawn
// as buttons (a band, icons, a hover) and walked with ← → (Bits UI's Toolbar).
test('the list buttons are a toolbar joined to the top of the planning box', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const strip = page.getByRole('toolbar', { name: 'Lists' });
  await expect(strip.getByRole('button')).toHaveCount(3);
  await expect(strip.locator('svg')).toHaveCount(3);
  const box = page.locator('.plan .md');
  await expect(box).toBeVisible();
  const [s, b] = [(await strip.boundingBox())!, (await box.boundingBox())!];
  expect(Math.abs(s.y + s.height - b.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(s.x - b.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(s.width - b.width)).toBeLessThanOrEqual(1);
  expect(await strip.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await strip.getByRole('button', { name: 'Bulleted list' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(strip.getByRole('button', { name: 'Numbered list' })).toBeFocused();
});
