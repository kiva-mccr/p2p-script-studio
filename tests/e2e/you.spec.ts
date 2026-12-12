import { expect, test, type Page } from './base';
import { EXAMPLE, readFile, readJsonFiles } from './folder';

// ME-1: Settings › You. Your name and colour are kept in the folder's people; what you wrote under an earlier name
// shows the new one and stays yours, and no old file is changed.
const PEOPLE = '.studio/people';
const COMMENTS = 'Episode 03/.studio/comments';
const rowId = EXAMPLE.match(/## 1 <!-- id: (\w+) -->/)![1];
const note = (id: string, who: string, more: object = {}) =>
  JSON.stringify({ v: 1, id, kind: 'comment', who, when: '2026-11-09T10:00:00Z', row: rowId, field: 'dialogue', text: 'A made-up remark.', ...more });
const person = (id: string, name: string, more: object = {}) =>
  JSON.stringify({ v: 1, id, name, role: '', email: '', linkedin: '', who: name, when: '2026-11-09T09:00:00.000Z', ...more });
const mine = { [`${COMMENTS}/20261109T100000Z_sam00000.json`]: note('sam00000', 'Sam') };

async function openYou(page: Page) {
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button').first()).toHaveAttribute('aria-current', 'true');
  await expect(settings.getByRole('navigation', { name: 'Sections' }).getByRole('button').first()).toHaveText('You');
  return settings;
}
const review = async (page: Page) => {
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByLabel('Mode').getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', 'page');
};
const fill = (card: ReturnType<Page['locator']>) => card.locator('.person-dot').first().evaluate((el) => (el as HTMLElement).style.getPropertyValue('--fill'));

test('a new name: what you wrote under the old one shows it and stays yours, and no old file changes', async ({ page, studio }) => {
  await studio.openExample({ ...mine, [`${PEOPLE}/20261109T090000Z_ana00000_aaaaaaaa.json`]: person('ana00000', 'Ana', { was: ['Annie'] }) });
  await review(page);
  await expect(page.getByRole('article', { name: 'Comment by Sam' })).toBeVisible();
  const before = await readFile(page, `${COMMENTS}/20261109T100000Z_sam00000.json`);

  const settings = await openYou(page);
  const name = settings.getByLabel('Name', { exact: true });
  await expect(name).toHaveValue('Sam');
  await expect(settings.getByRole('button', { name: 'Change name' })).toBeDisabled();
  // Someone else's name, today's or an earlier one, can't be taken.
  await name.fill('ana');
  await settings.getByRole('button', { name: 'Change name' }).click();
  await expect(settings.getByRole('alert')).toHaveText('Ana is already someone in this folder. Pick another name.');
  await name.fill('Annie');
  await settings.getByRole('button', { name: 'Change name' }).click();
  await expect(settings.getByRole('alert')).toContainText('Annie was their name before');
  expect((await readJsonFiles(page, PEOPLE)).length).toBe(1);

  await name.fill('  Sam   K ');
  await settings.getByRole('button', { name: 'Change name' }).click();
  // The page loads again as Sam K, in the same script.
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('studio.name'))).toBe('Sam K');
  const kept = (await readJsonFiles(page, PEOPLE)).find((p) => p.name === 'Sam K');
  expect(kept).toMatchObject({ name: 'Sam K', was: ['Sam'], who: 'Sam K' });

  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam K' });
  await expect(card).toContainText('Sam K commented · row 1');
  await expect(card.locator('.person-dot').first()).toHaveText('S');
  await expect(card.getByRole('button', { name: 'Edit' })).toBeVisible(); // still Sam K's own
  expect(await readFile(page, `${COMMENTS}/20261109T100000Z_sam00000.json`)).toBe(before);
  await expect(page.getByRole('dialog', { name: 'Is that you?' })).toHaveCount(0);
});

test('a colour: one of the eight, or any colour from the picker, kept for everyone and drawn on your dot', async ({ page, studio }) => {
  await studio.openExample(mine);
  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam' });
  const settings = await openYou(page);
  const set = settings.getByRole('radiogroup', { name: 'Your colour' });
  await expect(set.getByRole('radio')).toHaveCount(8);

  await set.getByRole('radio', { name: 'Plum' }).click();
  await expect(set.getByRole('radio', { name: 'Plum' })).toBeChecked();
  await expect.poll(async () => (await readJsonFiles(page, PEOPLE)).map((p) => [p.name, p.colour])).toEqual([['Sam', '3']]);
  expect(await fill(card)).toBe('var(--person-3)');

  // Any colour: the picker comes on its own (the page's policy would fail this test on a refusal).
  await set.getByRole('button', { name: 'Any colour' }).click();
  const hex = settings.locator('.picker .text-input input');
  await hex.fill('#ffee00');
  await hex.press('Enter');
  // Two files about Sam in one second sort by their random part: the newest is found by `when`, as the app does.
  const newest = async () => (await readJsonFiles(page, PEOPLE)).sort((a, b) => a.when.localeCompare(b.when)).at(-1);
  await expect.poll(async () => (await newest())?.colour).toBe('#ffee00');
  await expect.poll(() => fill(card)).toBe('#ffee00');
  // A pale colour gets a dark letter.
  expect(await card.locator('.person-dot').first().evaluate((el) => (el as HTMLElement).style.getPropertyValue('--letter'))).toBe('var(--ink)');
  await expect(set.getByRole('radio', { checked: true })).toHaveCount(0);
  // The person's other details are kept beside the colour.
  expect(await newest()).toMatchObject({ name: 'Sam', role: '', email: '' });
});

test('“Is that you?”: this browser has the earlier name of someone in the folder', async ({ page, studio }) => {
  const samK = { [`${PEOPLE}/20261109T090000Z_samk0000_aaaaaaaa.json`]: person('samk0000', 'Sam K', { was: ['Sam'] }) };
  await studio.openExample({ ...mine, ...samK });
  const ask = page.getByRole('dialog', { name: 'Is that you?' });
  await expect(ask).toContainText('Sam is now called Sam K in this folder.');
  // Feedback's Cover hides both names (AP-65): none of the window's shown words is a person's.
  const plan = await page.evaluate(() => (window as unknown as { studioCoverPlan: () => { shown: { text: string; file: string }[] } }).studioCoverPlan());
  expect(plan.shown.filter((w) => /WhoAreYou|PersonDot/.test(w.file)).map((w) => w.text).join(' ')).not.toMatch(/Sam|\bS\b/);
  // A second Sam: the earlier name can't be kept, a name of their own can.
  await ask.getByRole('button', { name: /^I.m someone else$/ }).click();
  await ask.getByLabel('Your name').fill('sam');
  await ask.getByRole('button', { name: 'Use this name' }).click();
  await expect(ask.getByRole('alert')).toContainText('Type a different one.');
  await ask.getByLabel('Your name').fill('Sam K');
  await ask.getByRole('button', { name: 'Use this name' }).click();
  await expect(ask.getByRole('alert')).toContainText('Sam K is already someone in this folder');
  await ask.getByLabel('Your name').fill('Sami');
  await ask.getByRole('button', { name: 'Use this name' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('studio.name'))).toBe('Sami');
  await expect(page.getByRole('dialog', { name: 'Is that you?' })).toHaveCount(0);
  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam K' }); // the first Sam's, never Sami's
  await expect(card.getByRole('button', { name: 'Reply' })).toBeVisible();
  await expect(card.getByRole('button', { name: 'Edit' })).toHaveCount(0);
  expect((await readJsonFiles(page, PEOPLE)).length).toBe(1); // nothing was written
});

test('“Is that you?”: the same person on another computer takes the new name with one press', async ({ page, studio }) => {
  await studio.openExample({ ...mine, [`${PEOPLE}/20261109T090000Z_samk0000_aaaaaaaa.json`]: person('samk0000', 'Sam K', { was: ['Sam'], colour: '5' }) });
  const ask = page.getByRole('dialog', { name: 'Is that you?' });
  await ask.getByRole('button', { name: /^I.m Sam K$/ }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('studio.name'))).toBe('Sam K');
  await review(page);
  const card = page.getByRole('article', { name: 'Comment by Sam K' });
  await expect(card.getByRole('button', { name: 'Edit' })).toBeVisible();
  expect(await fill(card)).toBe('var(--person-5)');
});
