import { expect, test } from './base';
import { readFile, setUp } from './folder';

// A speaker per row (#221, board 88): a short name in Credits makes someone a speaker; Write then shows a Speaker
// column whose button opens the cast as a list (AR-7d); the row's Speaker: line is saved, and the exports put rows
// under their speaker.
const rows = '## 1 <!-- id: aaaaa -->\nDialogue:\nWhere does rain come from?\n\nOn screen:\n\nFiles:\n\n'
  + '## 2 <!-- id: bbbbb -->\nDialogue:\nFrom the sea, mostly.\n\nOn screen:\n\nFiles:\n';
const FILES = {
  'Rain/script.md': `---\ntitle: Rain\ncredits: [{"id":"jo000001","name":"Jo Park","role":"Host"}]\n---\n\n${rows}`,
};

test('a short name in Credits adds a Speaker column; a row is said by them, saved, renamed with them, and exported under them', async ({ page }) => {
  await setUp(page, '#/Rain', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  // An older script with no speakers: no column, every row the narrator's.
  await expect(page.getByRole('button', { name: /^Speaker, row/ })).toHaveCount(0);

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Credits' }).click();
  const box = page.getByRole('dialog', { name: 'Credits' });
  const short = box.getByLabel('Short name Jo Park speaks rows under');
  await short.fill('Narrator');
  await short.press('Enter');
  await expect(box.getByRole('alert')).toContainText('"Narrator" is taken by the narrator');
  await expect(short).toHaveValue('');
  await short.fill('Jo');
  await short.press('Enter');
  await box.locator('.foot').getByRole('button', { name: 'Done' }).click();

  const first = page.getByRole('button', { name: /^Speaker, row 1:/ });
  await expect(first).toHaveAccessibleName('Speaker, row 1: Narrator. Click to change');
  await first.click();
  const list = page.getByRole('menu', { name: 'Who says this row' });
  await expect(list.getByRole('menuitemradio')).toHaveText(['NNarrator✓', 'JJo']); // each with its dot's initial
  await expect(list.getByRole('menuitemradio', { name: 'Narrator' })).toHaveAttribute('aria-checked', 'true');
  await list.getByRole('menuitemradio', { name: 'Jo' }).click();
  await expect(list).toBeHidden();
  await expect(first).toBeFocused();
  await expect(first).toHaveAccessibleName('Speaker, row 1: Jo. Click to change');
  await expect(page.getByRole('button', { name: 'Record row 1' })).toHaveAttribute('title', 'Jo reads this row');
  await expect.poll(() => readFile(page, 'Rain/script.md')).toContain('## 1 <!-- id: aaaaa -->\nSpeaker: Jo\n\nDialogue:\nWhere does rain');
  // Ctrl+Z puts the narrator back, Ctrl+Y Jo again.
  await page.keyboard.press('Control+z');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Narrator. Click to change');
  await page.keyboard.press('Control+y');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Jo. Click to change');

  // A new short name follows onto the rows.
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Credits' }).click();
  await short.fill('Jojo');
  await short.press('Enter');
  await box.locator('.foot').getByRole('button', { name: 'Done' }).click();
  await expect(first).toHaveAccessibleName('Speaker, row 1: Jojo. Click to change');
  await expect.poll(() => readFile(page, 'Rain/script.md')).toContain('Speaker: Jojo\n');

  // Folded (#361, board 95 B), a row keeps only its speaker's dot, no outline and no name; the name shows on hover and
  // a click still opens the list. A narrator row is empty.
  await page.getByRole('button', { name: 'Fold Speaker away' }).click();
  await expect(first).toHaveAttribute('title', 'Jojo');
  await expect(first).toHaveText('J');
  await expect(first.locator('[data-hide]')).toHaveText('J'); // Feedback's Cover hides the initial
  await expect(first).toHaveCSS('border-top-width', '0px');
  expect((await first.boundingBox())!.width).toBeLessThanOrEqual(28);
  await expect(page.getByRole('button', { name: /^Speaker, row 2:/ })).toHaveCount(0);
  await first.click();
  await list.getByRole('menuitemradio', { name: 'Narrator' }).click();
  await expect(page.getByRole('button', { name: /^Speaker, row 1:/ })).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Jojo. Click to change');
  await page.getByRole('button', { name: 'Show Speaker' }).click();
  await expect(first).toContainText('Jojo');

  // Fountain: each row under its speaker, the rest under the narrator; the card counts each one's rows and time.
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Fountain (.fountain)' }).click();
  const preview = page.getByRole('region', { name: 'Preview' });
  await expect(preview.locator('pre')).toContainText('JOJO\nWhere does rain come from?');
  await expect(preview.locator('pre')).toContainText('NARRATOR\nFrom the sea, mostly.');
  await expect(page.getByLabel("Narrator's name")).toHaveValue('NARRATOR');
  await expect(page.getByRole('list', { name: 'Speakers' }).getByRole('listitem')).toHaveText(['Narrator (NARRATOR) 1 row, 0:02', 'Jojo 1 row, 0:02']);
});

// AR-7d (the user's pick 5C): the list works by keyboard (the library's arrows, Enter and Esc), and with the speaker
// focused a first letter picks without opening it; the same letter again goes round the speakers that share it.
const CAST = `---\ntitle: Rain\ncredits: [{"id":"jo000001","name":"Jo Park","role":"Host","as":"Jo"},`
  + `{"id":"ma000001","name":"Maya Ruiz","role":"Guest","as":"Maya"},{"id":"mi000001","name":"Milo Chen","role":"Guest","as":"Milo"}]\n---\n\n${rows}`;

test('the speaker list by keyboard, and a first letter picks without opening it', async ({ page }) => {
  await setUp(page, '#/Rain', { 'Rain/script.md': CAST });
  const first = page.getByRole('button', { name: /^Speaker, row 1:/ });
  await expect(first).toHaveAccessibleName('Speaker, row 1: Narrator. Click to change');
  const list = page.getByRole('menu', { name: 'Who says this row' });

  await first.focus();
  await page.keyboard.press('j');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Jo. Click to change');
  await expect(list).toBeHidden();
  await page.keyboard.press('m');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Maya. Click to change');
  await page.keyboard.press('M');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Milo. Click to change');
  await page.keyboard.press('n');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Narrator. Click to change');
  await page.keyboard.press('z'); // nobody: nothing changes
  await expect(first).toHaveAccessibleName('Speaker, row 1: Narrator. Click to change');
  await expect.poll(() => readFile(page, 'Rain/script.md')).not.toContain('Speaker:');

  // Enter opens the list; the arrows move, Enter picks; Esc closes it and changes nothing.
  await page.keyboard.press('Enter');
  await expect(list.getByRole('menuitemradio')).toHaveText(['NNarrator✓', 'JJo', 'MMaya', 'MMilo']);
  await expect(list.getByRole('menuitemradio', { name: 'Narrator' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(list).toBeHidden();
  await expect(first).toHaveAccessibleName('Speaker, row 1: Maya. Click to change');
  await expect(first).toBeFocused();
  await expect.poll(() => readFile(page, 'Rain/script.md')).toContain('## 1 <!-- id: aaaaa -->\nSpeaker: Maya\n');
  await page.keyboard.press('Enter');
  await expect(list).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(first).toHaveAccessibleName('Speaker, row 1: Maya. Click to change');
  // A click outside closes it too (Bits UI holds the page's pointer while it is open, so the mouse, not a locator).
  await first.click();
  await expect(list).toBeVisible();
  const box = (await page.getByLabel('Dialogue, row 2').boundingBox())!;
  await page.mouse.click(box.x + 20, box.y + box.height / 2);
  await expect(list).toBeHidden();
});

// HP-5: the `speaker-list` helper starts off. On, the speaker has a ▾ and the list starts with "Type a letter to pick";
// the click and the letter work the same either way.
test('the speaker helper starts off; on, a ▾ on the speaker and "Type a letter to pick" atop its list', async ({ page }) => {
  const withJo = { 'Rain/script.md': FILES['Rain/script.md'].replace('"role":"Host"', '"role":"Host","as":"Jo"') };
  await setUp(page, '#/Rain', withJo);
  const first = page.getByRole('button', { name: /^Speaker, row 1:/ });
  const list = page.getByRole('menu', { name: 'Who says this row' });
  await expect(first).toHaveText('NNarrator');
  await first.click();
  await expect(list.getByRole('menuitemradio')).toHaveCount(2);
  await expect(list).not.toContainText('Type a letter to pick');
  await page.keyboard.press('Escape');

  await page.evaluate(() => localStorage.setItem('helpers-on', 'speaker-list'));
  await page.reload();
  await expect(first).toHaveText('NNarrator▾');
  await expect(first).toHaveAccessibleName('Speaker, row 1: Narrator. Click to change');
  await first.click();
  await expect(list.locator('.act-head')).toHaveText('Type a letter to pick');
  await expect(list.getByRole('menuitemradio')).toHaveText(['NNarrator✓', 'JJo']);
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
  await page.keyboard.press('j');
  await expect(first).toHaveText('JJo▾');
});
