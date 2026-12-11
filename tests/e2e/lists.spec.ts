import { expect, test, type Locator } from './base';
import { readFile } from './folder';
import { caretAfter as caretIn, lines } from './livebox';

// Numbered lists renumber themselves (AP-29), in the planning panel and in the script's cells.

// Puts the caret just after `text` in a box, as a click there would.
async function caretAfter(box: Locator, text: string) {
  await box.evaluate((el: HTMLTextAreaElement, text) => {
    const at = el.value.indexOf(text) + text.length;
    el.setSelectionRange(at, at);
  }, text);
}

test('the planning panel renumbers on Enter, Delete, paste and Backspace, and Ctrl+Z goes back (AP-29, LM-2)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await notes.fill('Outline\n1. Hook\n2. Ingredients\n3. Inside the leaf\n4. Payoff');

  // Enter between lines: the lines below move down.
  await caretIn(notes, 'Ingredients');
  await notes.press('Enter');
  await notes.pressSequentially('Water');
  await expect.poll(() => lines(notes)).toBe('Outline\n1. Hook\n2. Ingredients\n3. Water\n4. Inside the leaf\n5. Payoff');

  // Enter mid-line splits it into two steps.
  await caretIn(notes, 'Inside');
  await notes.press('Enter');
  await expect.poll(() => lines(notes)).toBe('Outline\n1. Hook\n2. Ingredients\n3. Water\n4. Inside\n5. the leaf\n6. Payoff');

  // Deleting a line closes the gap; one Ctrl+Z puts back the line and its numbers.
  await caretIn(notes, '2. Ingredients');
  await notes.press('Shift+Home');
  await notes.press('Backspace');
  await notes.press('Backspace');
  await expect.poll(() => lines(notes)).toBe('Outline\n1. Hook\n2. Water\n3. Inside\n4. the leaf\n5. Payoff');
  await notes.press('Control+z');
  await expect.poll(() => lines(notes)).toBe('Outline\n1. Hook\n2. Ingredients\n3. Water\n4. Inside\n5. the leaf\n6. Payoff');

  // Lines put in (as a paste does) count the list again.
  await caretIn(notes, 'Outline');
  await notes.press('End');
  await page.keyboard.insertText('\n9. Title card');
  await expect.poll(() => lines(notes)).toBe('Outline\n9. Title card\n10. Hook\n11. Ingredients\n12. Water\n13. Inside\n14. the leaf\n15. Payoff');

  // Backspace just after a number takes it off; the list after it keeps counting from its own first line.
  await caretIn(notes, '11. ');
  await notes.press('Backspace');
  await expect.poll(() => readFile(page, 'Episode 03/plan.md').catch(() => ''), { timeout: 10000 }).toContain('10. Hook\nIngredients\n12. Water');
});

test('a list typed by hand in a cell carries on with Enter and renumbers, with no list buttons', async ({ page, studio }) => {
  await studio.openExample();
  const cell = page.getByLabel('Dialogue, row 1');
  await cell.fill('Every plant needs:\n1. sunlight,\n2. water,\n3. and carbon dioxide.');
  await expect(page.getByRole('button', { name: 'Numbered list' })).toHaveCount(0);
  await caretAfter(cell, 'sunlight,');
  await cell.press('Enter');
  await cell.pressSequentially('warmth,');
  await expect(cell).toHaveValue('Every plant needs:\n1. sunlight,\n2. warmth,\n3. water,\n4. and carbon dioxide.');
  // Enter on the empty step ends the list.
  await caretAfter(cell, 'carbon dioxide.');
  await cell.press('Enter');
  await cell.press('Enter');
  await expect(cell).toHaveValue('Every plant needs:\n1. sunlight,\n2. warmth,\n3. water,\n4. and carbon dioxide.\n');
  await expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 10000 }).toContain('2. warmth,\n3. water,');
});
