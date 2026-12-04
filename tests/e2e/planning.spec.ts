import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readFile, setUp, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const PLAN = 'Episode 03/plan.md';

async function openExample(page: Page, files: Record<string, string> = {}) {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, ...files });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

test('the Planning tab opens notes that save to plan.md, and stays open', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toHaveAttribute('placeholder', /Learning goals, an outline, notes/);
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
  // Shown with real tick boxes once you click away (AP-71).
  await page.getByLabel('Dialogue, row 1').click();
  await expect(notes).toHaveCount(0);
  await expect(page.getByRole('checkbox', { name: 'Name the three ingredients' })).toBeVisible();

  // Open in Review too (shown there, #233), and still open after a reload.
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toBeVisible();
  await page.getByRole('button', { name: 'Close planning' }).click();
  await expect(page.getByRole('button', { name: 'Open planning' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Say what chloroplasts do' })).toHaveCount(0);
});

test('someone else\'s plan shows quietly, and saves at the same time are combined', async ({ page }) => {
  await openExample(page, { [PLAN]: 'Outline\n1. Hook\n' });
  await page.getByRole('button', { name: 'Open planning' }).click();
  const plan = page.getByRole('group', { name: /^The plan/ });
  await expect(plan).toHaveText('Outline1. Hook');
  await writeFile(page, PLAN, 'Outline\n1. Hook\n2. Ingredients\n');
  await expect(plan).toContainText('2. Ingredients', { timeout: 10000 });

  // You type while they save: both are kept.
  await plan.getByText('Outline').dblclick();
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toHaveValue('Outline\n1. Hook\n2. Ingredients\n');
  await notes.fill('Outline\n1. Hook\n2. Ingredients\nNotes: keep it short\n');
  await writeFile(page, PLAN, 'Outline\n1. Hook\n2. Ingredients\n3. Payoff\n');
  await expect(notes).toHaveValue('Outline\n1. Hook\n2. Ingredients\nNotes: keep it short\n\n3. Payoff\n', { timeout: 10000 });
  expect(await readFile(page, PLAN)).toBe('Outline\n1. Hook\n2. Ingredients\nNotes: keep it short\n\n3. Payoff\n');
});

test('not on History', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: 'Open planning' }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByLabel('Planning notes')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open planning' })).toHaveCount(0);
});

test('in Review the plan is shown: tick boxes tick with a click and save, and a double-click opens the text box (#233)', async ({ page }) => {
  await openExample(page, { [PLAN]: 'Before filming\n- [x] Check the river shot with **Ana**\n- [ ] Book the drone\n- A bullet\n' });
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const panel = page.getByRole('complementary', { name: 'Planning' });
  await expect(page.getByLabel('Planning notes')).toHaveCount(0);
  await expect(panel.getByText('Before filming')).toBeVisible();
  await expect(panel.getByText('• A bullet')).toBeVisible();
  await expect(panel.locator('strong')).toHaveText('Ana');
  const river = panel.getByRole('checkbox', { name: 'Check the river shot with Ana' });
  const drone = panel.getByRole('checkbox', { name: 'Book the drone' });
  await expect(river).toBeChecked();
  await expect(drone).not.toBeChecked();

  // A click ticks it, and it saves as typing does.
  await drone.click();
  await river.click();
  await expect(drone).toBeChecked();
  await expect(river).not.toBeChecked();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 })
    .toBe('Before filming\n- [ ] Check the river shot with **Ana**\n- [x] Book the drone\n- A bullet\n');

  // A double-click opens the same text box as Write (AP-71); Esc shows the plan again.
  await expect(panel.getByText('Double-click to edit')).toBeVisible();
  await expect(panel.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  await panel.getByText('A bullet').dblclick();
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toBeFocused();
  await notes.press('Control+End');
  await notes.pressSequentially('Notes');
  await notes.press('Escape');
  await expect(notes).toHaveCount(0);
  await expect(panel.getByText('Notes', { exact: true })).toBeVisible();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 }).toMatch(/- A bullet\nNotes$/);
});

test('an empty plan is the text box straight away, and stays it while you type', async ({ page }) => {
  await openExample(page);
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toBeVisible();
  await expect(page.getByText('Double-click to edit')).toHaveCount(0);
  await notes.click();
  await notes.pressSequentially('Goals');
  await expect(notes).toBeFocused();
  await expect(notes).toHaveValue('Goals');
});

test('in Write the plan is shown too: only the box ticks, a double-click edits right there, Esc or a click outside ends it (AP-71)', async ({ page }) => {
  await openExample(page, { [PLAN]: 'Before filming\n- [ ] Book the drone for **Tuesday**\n- A bullet\n' });
  await page.getByRole('button', { name: 'Open planning' }).click();
  const panel = page.getByRole('complementary', { name: 'Planning' });
  const drone = panel.getByRole('checkbox', { name: 'Book the drone for Tuesday' });
  await expect(panel.getByText('Double-click to edit')).toBeVisible();

  // The box ticks with one click; its words don't.
  await drone.click();
  await expect(drone).toBeChecked();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 }).toBe('Before filming\n- [x] Book the drone for **Tuesday**\n- A bullet\n');
  await panel.getByText('Book the drone').click();
  await expect(drone).toBeChecked();

  // A double-click on "drone" puts the caret in that word, past the marks that aren't shown.
  const word = panel.locator('.words', { hasText: 'Book the drone' });
  const box = (await word.boundingBox())!;
  const at = await word.evaluate((el) => {
    const range = document.createRange();
    const text = el.firstChild!;
    range.setStart(text, 10);
    range.setEnd(text, 11);
    const r = range.getBoundingClientRect();
    return { x: r.left + 1, y: r.top + r.height / 2 };
  });
  expect(at.x).toBeGreaterThan(box.x);
  await page.mouse.dblclick(at.x, at.y);
  const notes = page.getByLabel('Planning notes');
  await expect(notes).toBeFocused();
  const caret = await notes.evaluate((el: HTMLTextAreaElement) => el.value.slice(0, el.selectionStart));
  expect(caret).toBe('Before filming\n- [x] Book the d');
  await notes.press('End');
  await notes.pressSequentially(' and the car');

  // A click outside the box shows the plan again.
  await page.getByLabel('Dialogue, row 1').click();
  await expect(notes).toHaveCount(0);
  await expect(panel.getByRole('checkbox', { name: 'Book the drone for Tuesday and the car' })).toBeChecked();

  // From the keyboard: Enter on the shown plan opens the box at the end, Esc goes back with the plan focused.
  const plan = panel.getByRole('group', { name: /^The plan/ });
  await plan.focus();
  await plan.press('Enter');
  await expect(notes).toBeFocused();
  expect(await notes.evaluate((el: HTMLTextAreaElement) => el.selectionStart === el.value.length)).toBe(true);
  await notes.press('Escape');
  await expect(plan).toBeFocused();
  await expect.poll(() => readFile(page, PLAN), { timeout: 10000 }).toBe('Before filming\n- [x] Book the drone for **Tuesday** and the car\n- A bullet\n');
});
